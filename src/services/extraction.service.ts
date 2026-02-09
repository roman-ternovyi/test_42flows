import { LLMService } from './llm.service.js';
import { LabelExtractor } from './label-extractor.service.js';
import { ValueExtractor } from './value-extractor.service.js';
import { GroupedValueExtractor } from './grouped-value-extractor.service.js';
import { ChartTypeDetector } from './chart-type-detector.service.js';
import { TitleExtractor } from './title-extractor.service.js';
import { AnalyzerService } from './analyzer.service.js';
import { DataHintService, DataHints } from './data-hint.service.js';
import { Logger } from '../utils/logger.js';
import type { ExtractedData, ChartType, StepType, ProcessingStepData } from '../types/index.js';

export class ExtractionService {
  private labelExtractor: LabelExtractor;
  private valueExtractor: ValueExtractor;
  private groupedValueExtractor: GroupedValueExtractor;
  private chartTypeDetector: ChartTypeDetector;
  private titleExtractor: TitleExtractor;
  private analyzerService: AnalyzerService;
  private dataHintService: DataHintService;

  constructor(llmService: LLMService) {
    this.labelExtractor = new LabelExtractor(llmService);
    this.valueExtractor = new ValueExtractor(llmService);
    this.groupedValueExtractor = new GroupedValueExtractor(llmService);
    this.chartTypeDetector = new ChartTypeDetector(llmService);
    this.titleExtractor = new TitleExtractor(llmService);
    this.analyzerService = new AnalyzerService(llmService);
    this.dataHintService = new DataHintService(llmService);
  }

  public async extractAll(text: string): Promise<{
    data: ExtractedData;
    steps: ProcessingStepData[];
  }> {
    Logger.debug('Starting extraction pipeline');
    const pipelineStart = Date.now();

    const steps: ProcessingStepData[] = [];

    Logger.debug('Step 0: Preliminary Analysis & Title Extraction');
    const [analysisStep, titleStep, hintsStep] = await Promise.all([
      this.runStep('analysis', async () => this.analyzerService.analyze(text)),
      this.runStep('title_extraction', async () => this.titleExtractor.extract(text)),
      this.runStep('data_hints' as StepType, async () => this.dataHintService.analyze(text)),
    ]);

    steps.push(analysisStep.step);
    steps.push(titleStep.step);
    steps.push(hintsStep.step);

    const analysis = analysisStep.step.success ? (analysisStep.result as string) : undefined;
    const title = titleStep.step.success ? (titleStep.result as string) : 'Chart';
    const dataHints = hintsStep.step.success ? (hintsStep.result as DataHints) : undefined;

    Logger.debug('Step 1: Label Extraction');
    const labelsStep = await this.runStep('label_extraction', async () => {
      return this.labelExtractor.extract(text, analysis);
    });
    steps.push(labelsStep.step);

    if (!labelsStep.step.success || !labelsStep.result) {
      Logger.error('Label extraction failed', labelsStep.step.error);
      throw new Error(`Label extraction failed: ${labelsStep.step.error}`);
    }
    const labels = labelsStep.result;

    Logger.debug('Step 2: Value Extraction');
    const valuesStep = await this.runStep('value_extraction', async () => {
      const isMultiSeries =
        analysis &&
        (analysis.toLowerCase().includes('multi-series') ||
          analysis.toLowerCase().includes('multiple series') ||
          analysis.toLowerCase().includes('structure: multi'));

      if (isMultiSeries) {
        Logger.debug('Multi-Series detected. Switching to GroupedValueExtractor.');
        try {
          return await this.groupedValueExtractor.extract(text, labels, analysis);
        } catch (e) {
          Logger.warn('Grouped Extraction failed. Falling back to Single.', { error: e });
        }
      }

      return this.valueExtractor.extract(text, labels, analysis);
    });
    steps.push(valuesStep.step);

    if (!valuesStep.step.success || !valuesStep.result) {
      Logger.error('Value extraction failed', valuesStep.step.error);
      throw new Error(`Value extraction failed: ${valuesStep.step.error}`);
    }
    const { values, series } = valuesStep.result;

    Logger.debug('Step 3: Chart Type Detection');
    const chartTypeStep = await this.runStep('chart_detection', async () => {
      return this.chartTypeDetector.detect(text, labels, values, series, analysis, dataHints);
    });
    steps.push(chartTypeStep.step);

    if (!chartTypeStep.step.success) {
      Logger.error('Chart type detection failed', chartTypeStep.step.error);
      throw new Error(`Chart detection failed: ${chartTypeStep.step.error}`);
    }
    const chartType = chartTypeStep.result as ChartType;

    const pipelineTime = Date.now() - pipelineStart;
    Logger.debug(`Pipeline completed in ${pipelineTime}ms`, {
      labels,
      valuesCount: values.length,
      seriesCount: series?.length || 0,
      chartType,
      title,
    });

    return {
      data: {
        labels,
        values,
        series,
        title,
        chartType,
      },
      steps,
    };
  }

  private async runStep<T>(
    type: StepType,
    fn: () => Promise<T>,
  ): Promise<{ result: T | null; step: ProcessingStepData }> {
    const startedAt = new Date();

    try {
      const result = await fn();
      const completedAt = new Date();
      const duration = completedAt.getTime() - startedAt.getTime();
      Logger.debug(`Step ${type} completed`, { duration });

      return {
        result,
        step: {
          type,
          startedAt,
          completedAt,
          durationMs: duration,
          success: true,
          output: result as unknown,
        },
      };
    } catch (error) {
      const completedAt = new Date();
      const duration = completedAt.getTime() - startedAt.getTime();
      const errorMessage = error instanceof Error ? error.message : String(error);
      Logger.error(`Step ${type} failed`, error, { duration });

      return {
        result: null,
        step: {
          type,
          startedAt,
          completedAt,
          durationMs: duration,
          success: false,
          error: errorMessage,
        },
      };
    }
  }
}
