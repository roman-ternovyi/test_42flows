import { LLMService } from './llm.service.js';
import { JsonUtils } from '../utils/json.utils.js';
import { Logger } from '../utils/logger.js';

export interface ExtractedValues {
  values: number[];
  series?: { name: string; values: number[] }[];
}

export class ValueExtractor {
  constructor(private llmService: LLMService) {}

  async extract(text: string, labels: string[], analysis?: string): Promise<ExtractedValues> {
    Logger.debug('Starting SINGLE value extraction (JSON Strategy)', { labels });

    const prompt = `### INSTRUCTION
Extract numeric values from the text for the provided X-Axis labels.
RETURN VALID JSON ONLY.

### CONTEXT
Input Text: "${text}"
Labels: ${JSON.stringify(labels)}
${analysis ? `Analysis: "${analysis}"\n` : ''}

### RULES
1. Output MUST be valid JSON.
2. Structure: {"values": [number, number, ...]}
3. If values are missing for a label, put 0.
4. NO COMMENTS. NO MARKDOWN. NO CODE.

### OUTPUT FORMAT
{
  "values": [10, 20, 30]
}

### RESPONSE
`;

    const response = await this.llmService.generateWithRetry(prompt, 512);
    const responseClean = response.trim();
    Logger.debug('LLM response for values', { response: responseClean });

    return this.parseJson(responseClean, labels.length);
  }

  private parseJson(text: string, expectedCount: number): ExtractedValues {
    try {
      const data = JsonUtils.extract<{ values?: any[]; series?: any[] }>(text);

      if (data.series) {
        data.series.forEach((s: any) => {
          if (Array.isArray(s.values)) {
            s.values = s.values.map((v: any) => Number(v) || 0);
            this.validateCount(s.values, expectedCount);
          }
        });
        return { values: data.series[0].values, series: data.series };
      } else if (data.values) {
        data.values = data.values.map((v: any) => Number(v) || 0);
        this.validateCount(data.values, expectedCount);
        return { values: data.values };
      }

      throw new Error('Invalid JSON structure: missing "values" or "series"');
    } catch (error) {
      Logger.error('JSON Parse Error', error, { originalText: text });
      throw new Error('LLM failed to generate valid JSON data');
    }
  }

  private validateCount(values: number[], expected: number) {
    if (values.length !== expected) {
      Logger.warn(`Expected ${expected} values, got ${values.length}`);
    }
  }
}
