import { LLMService } from './llm.service.js';
import { Logger } from '../utils/logger.js';
import type { ChartType } from '../types/index.js';
import { CHART_TYPES } from '../types/index.js';
import type { DataHints } from './data-hint.service.js';

export class ChartTypeDetector {
  constructor(private llmService: LLMService) {}

  async detect(
    text: string,
    labels: string[],
    values: number[],
    series?: { name: string; values: number[] }[],
    analysis?: string,
    dataHints?: DataHints,
  ): Promise<ChartType> {
    Logger.debug('Starting chart type detection', {
      labels,
      valuesCount: values.length,
    });

    if (dataHints) {
      Logger.debug('Data hints', {
        percentages: dataHints.hasPercentages,
        decreasing: dataHints.isDecreasing,
        sum100: dataHints.sumApprox100,
        timeBased: dataHints.isTimeBased,
      });
    }

    if (dataHints?.suggestedChartType) {
      Logger.debug(`Using suggested chart type from hints: ${dataHints.suggestedChartType}`);
      return dataHints.suggestedChartType as ChartType;
    }

    if (series && series.length > 1) {
      Logger.debug(`Detected ${series.length} data series. Defaulting to bar-grouped.`, {
        seriesNames: series.map((s) => s.name),
      });
      return 'bar-grouped';
    }

    const sum = values.reduce((a, b) => a + b, 0);

    const prompt = `Choose chart type. Answer with ONE WORD only.

TEXT: "${text}"
LABELS: [${labels.join(', ')}]
VALUES: [${values.join(', ')}]
Sum: ${sum}

RULES:
1. BAR = default for comparing ANY categories (including months, days, cities, departments)
2. LINE = ONLY when explicitly tracking how ONE metric changes over time (e.g., "temperature during week", "expenses over quarters")
3. PIE = parts of a whole with percentages summing to ~100%
4. FUNNEL = conversion stages with decreasing values

DEFAULT TO BAR unless there is clear evidence for another type.

Answer:`;

    const response = await this.llmService.generate(prompt, 20);
    const responseClean = response.trim();
    Logger.debug('LLM response for chart type', { response: responseClean });

    const chartType = this.extractChartType(responseClean);

    return chartType;
  }

  private extractChartType(response: string): ChartType {
    const lowerResponse = response.toLowerCase().trim();

    for (const type of CHART_TYPES) {
      if (lowerResponse === type || lowerResponse.startsWith(type)) {
        return type;
      }
    }

    const boldMatch = response.match(/\*\*([a-z-]+)\*\*/i);
    if (boldMatch && CHART_TYPES.includes(boldMatch[1].toLowerCase() as ChartType)) {
      return boldMatch[1].toLowerCase() as ChartType;
    }
    for (const type of CHART_TYPES) {
      if (lowerResponse.includes(type)) {
        return type;
      }
    }

    return 'bar';
  }
}
