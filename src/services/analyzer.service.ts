import { LLMService } from './llm.service.js';
import { Logger } from '../utils/logger.js';

export class AnalyzerService {
  constructor(private llmService: LLMService) {}

  async analyze(text: string): Promise<string> {
    Logger.debug('Starting preliminary analysis', { textLength: text.length });

    const prompt = `Analyze data structure.

TASK:
1. Ignore the main chart title/header.
2. Find the FIRST data row that contains a label AND at least one number.
3. Identify the label for that row.
4. List ALL numbers found in that row.
5. Count them.
6. Return JSON with the following structure:
{
  "row": "extracted row text",
  "label": "extracted label",
  "numbers": [1, 2],
  "count": 2,
  "structure": "Single-Series" | "Multi-Series"
}

Example 1:
Input: "Title: Sales\nJan: 10, Feb: 20"
Output: { "row": "Jan: 10", "label": "Jan", "numbers": [10], "count": 1, "structure": "Single-Series" }

Example 2:
Input: "Kyiv - Men: 10, Women: 20"
Output: { "row": "Kyiv - Men...", "label": "Kyiv", "numbers": [10, 20], "count": 2, "structure": "Multi-Series" }

Example 3:
Input: "Profits: 100, 200, 300"
Output: { "row": "Profits...", "label": "Profits", "numbers": [100, 200, 300], "count": 3, "structure": "Single-Series" }

Output details:
- Do NOT use markdown.
- Do NOT write Python code (NO imports, NO scripts).
- Analyze MENTALLY.
- Output ONLY the JSON object.

DATA TO ANALYZE:
---
${text}
---

JSON:`;

    const response = await this.llmService.generate(prompt, 150);
    const responseClean = response.trim();
    Logger.debug('Raw analysis response', { response: responseClean });

    try {
      const jsonMatch = responseClean.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[0] : responseClean;

      const result = JSON.parse(jsonStr);
      const isMulti = result.structure === 'Multi-Series';
      const structure = isMulti ? 'Multi-Series' : 'Single-Series';
      Logger.debug('Analysis complete', { structure, count: result.count });
      return `Structure: ${structure}`;
    } catch (e) {
      Logger.warn('JSON parse failed, falling back to text check', { error: e });
      const isMulti =
        responseClean.toLowerCase().includes('multi-series') &&
        !responseClean.toLowerCase().includes('single-series');
      return `Structure: ${isMulti ? 'Multi-Series' : 'Single-Series'}`;
    }
  }
}
