import { LLMService } from './llm.service.js';
import { JsonUtils } from '../utils/json.utils.js';
import { Logger } from '../utils/logger.js';

export class LabelExtractor {
  constructor(private llmService: LLMService) {}

  async extract(text: string, analysis?: string): Promise<string[]> {
    Logger.debug('Starting label extraction', {
      textLength: text.length,
      sample: text.slice(0, 100),
    });

    const prompt = `### TASK
Extract X-axis labels from the data. Labels are items that have numeric values.

### WHAT ARE X-AXIS LABELS?
- Labels are data points paired with numbers
- NOT the title or description before ":"
- Example: "Sales: Kyiv 100, Lviv 200" → Labels are: Kyiv, Lviv

### RULES
1. One label per line.
2. COPY labels EXACTLY from the text.
3. DO NOT TRANSLATE to another language.
4. Ignore the title/header (text before first ":").
5. EXTRACT EVERY SINGLE LABEL found in the text. Do not stop early.
6. Include "Other", "Misc", "Інше" ONLY IF they appear in text. DO NOT invent them.
7. NO code. NO explanations.
8. DO NOT complete sequences or patterns. If text has "Jan, Feb", output ONLY "Jan, Feb". Do NOT add "Mar".
9. EXTRACT ONLY WHAT IS IN THE TEXT.
${analysis ? `\n### ANALYSIS HINT\n${analysis}\n` : ''}
### INPUT TEXT
---
${text}
---

### OUTPUT (labels only, one per line)
`;

    const response = await this.llmService.generateWithRetry(prompt, 256);
    const responseClean = response.trim();
    Logger.debug('LLM response for labels', { response: responseClean });

    const extractedLabels = responseClean
      .split('\n')
      .map((l) => l.trim())
      .filter(
        (l) => l && !l.startsWith('[') && !l.startsWith('{') && !l.startsWith('#') && l.length < 50,
      );

    if (extractedLabels.length === 0) {
      const jsonLabels = JsonUtils.tryExtract<string[]>(response);
      if (jsonLabels && Array.isArray(jsonLabels)) {
        return jsonLabels;
      }
    }

    return extractedLabels;
  }
}
