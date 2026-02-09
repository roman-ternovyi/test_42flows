import { LLMService } from './llm.service.js';
import { ExtractedValues } from './value-extractor.service.js';
import { JsonUtils } from '../utils/json.utils.js';
import { Logger } from '../utils/logger.js';

export class GroupedValueExtractor {
  constructor(private llmService: LLMService) {}

  async extract(text: string, labels: string[], analysis?: string): Promise<ExtractedValues> {
    Logger.debug('Starting MULTI-SERIES extraction', { labels });

    const prompt = `Extract grouped data into series. Output JSON ONLY.

### LABELS (X-Axis categories)
${JSON.stringify(labels)}

### INPUT TEXT
---
${text}
---

${analysis ? `### ANALYSIS HINT\n${analysis}\n` : ''}
### TASK
Find the SUB-CATEGORIES that appear for EACH label (e.g., "Men"/"Women" or "2023"/"2024").
Create ONE series per sub-category, with one value per label.

### CORRECT STRUCTURE EXAMPLE
Labels: [Kyiv, Lviv, Odesa]
If data is "Kyiv - Men: 150, Women: 180. Lviv - Men: 120, Women: 140..."
Then output:
{
  "series": [
    { "name": "Men", "values": [150, 120, 100] },
    { "name": "Women", "values": [180, 140, 110] }
  ]
}
Note: Each series has VALUES FOR ALL LABELS, not just one.

### OUTPUT (JSON ONLY, NO CODE, NO EXPLANATION)
{
  "series": [
    { "name": "SubCategory1", "values": [val_for_label1, val_for_label2, ...] },
    { "name": "SubCategory2", "values": [val_for_label1, val_for_label2, ...] }
  ]
}
`;

    const response = await this.llmService.generateWithRetry(prompt, 512);
    const responseClean = response.trim();
    Logger.debug('LLM response for grouped values', { response: responseClean });

    return this.parseJson(responseClean, labels.length);
  }

  private parseJson(text: string, expectedCount: number): ExtractedValues {
    try {
      const data = JsonUtils.extract<{ series: any[] }>(text);

      if (data.series && Array.isArray(data.series)) {
        data.series.forEach((s: any) => {
          if (Array.isArray(s.values)) {
            s.values = s.values.map((v: any) => Number(v) || 0);
            if (s.values.length !== expectedCount) {
              Logger.warn(
                `Series "${s.name}" has ${s.values.length} values, expected ${expectedCount}`,
              );
            }
          }
        });
        return { values: data.series[0].values, series: data.series };
      }

      throw new Error('JSON does not contain "series" array');
    } catch (e) {
      Logger.error('Parsing failed', e);
      throw new Error('Failed to extract grouped data');
    }
  }
}
