import { Request, Response } from 'express';
import { z } from 'zod';
import { analyzeSchema, requestsQuerySchema } from '../schemas/analyze.schema.js';
import { ExtractionService } from '../services/extraction.service.js';
import { EChartsService } from '../services/echarts.service.js';
import { config } from '../config/index.js';

import { RequestRepository } from '../repositories/request.repository.js';
import { ChartType, AnalyzeResponse, RequestFilters } from '../types/index.js';

export class AnalyzeController {
  private extractionService: ExtractionService;
  private echartsService: EChartsService;
  private requestRepository: RequestRepository;

  constructor(
    extractionService: ExtractionService,
    echartsService: EChartsService,
    requestRepository: RequestRepository,
  ) {
    this.extractionService = extractionService;
    this.echartsService = echartsService;
    this.requestRepository = requestRepository;
  }

  public analyze = async (req: Request, res: Response): Promise<void> => {
    const startTime = Date.now();
    const parsed = analyzeSchema.safeParse(req.body);

    if (!parsed.success) {
      const errorMap = parsed.error.flatten().fieldErrors;
      res.status(400).json({
        success: false,
        error: 'Помилка валідації',
        details: errorMap.text?.[0] || 'Невідома помилка валідації',
      });
      return;
    }

    const { text } = parsed.data;

    const request = await this.requestRepository.create({
      inputText: text,
      textLength: text.length,
    });

    try {
      const { data, steps } = await this.extractionService.extractAll(text);

      const chartTypeStep = steps.find((s) => s.type === 'chart_detection');
      const chartType = (chartTypeStep?.output as ChartType) || 'bar';
      const echartsConfig = this.echartsService.generateConfig(chartType, data);

      await this.requestRepository.addSteps(request.id, steps);

      const processingTimeMs = Date.now() - startTime;
      await this.requestRepository.update(request.id, {
        chartType,
        chartTitle: data.title,
        success: true,
        echartsConfig,
        processingTimeMs,
      });

      res.json({
        success: true,
        echartsConfig,
      } satisfies AnalyzeResponse);
    } catch (error) {
      const processingTimeMs = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);

      await this.requestRepository.update(request.id, {
        success: false,
        errorMessage,
        processingTimeMs,
      });

      res.status(500).json({
        success: false,
        error: 'Помилка обробки тексту',
        details: errorMessage,
      } satisfies AnalyzeResponse);
    }
  };

  public getRequests = async (req: Request, res: Response): Promise<void> => {
    const parsed = requestsQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      const errorMap = parsed.error.flatten().fieldErrors;
      res.status(400).json({
        success: false,
        error: 'Помилка валідації параметрів запиту',
        details: JSON.stringify(errorMap),
      });
      return;
    }

    const filters: RequestFilters = {
      page: parsed.data.page,
      limit: parsed.data.limit,
      chartType: parsed.data.chartType as ChartType | undefined,
      success: parsed.data.success,
      fromDate: parsed.data.fromDate,
      toDate: parsed.data.toDate,
    };

    const result = await this.requestRepository.findMany(filters);

    const serialized = {
      ...result,
      data: result.data.map((r) => ({
        ...r,
        id: r.id.toString(),
        steps: r.steps.map((s) => ({
          ...s,
          id: s.id.toString(),
          requestId: s.requestId.toString(),
        })),
      })),
    };

    res.json(serialized);
  };
}
