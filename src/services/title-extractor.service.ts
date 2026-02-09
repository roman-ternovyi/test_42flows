import { LLMService } from './llm.service.js';
import { Logger } from '../utils/logger.js';

export class TitleExtractor {
  constructor(private llmService: LLMService) {}

  async extract(text: string): Promise<string> {
    Logger.debug('Starting title extraction');

    const colonMatch = text.match(/^([^:\n]{3,60}):/);
    if (colonMatch) {
      const title = colonMatch[1].trim();
      Logger.debug(`Extracted via regex: "${title}"`);
      return title;
    }

    Logger.debug('No colon pattern found, using LLM');

    const prompt = `### INSTRUCTION
Extract a short descriptive chart title from the text.
Return ONLY the title string.

### CONTEXT
Input text is in Ukrainian.

### RULES
1. No "Title:" prefix.
2. Max 5-6 words.
3. NO TRANSLATION. Copy exactly if possible.
4. If no title found, return empty string.

### INPUT
"${text}"

### OUTPUT
`;
    const response = await this.llmService.generate(prompt, 30);
    Logger.debug('LLM response for title', { response: response.trim() });

    const title = response
      .trim()
      .replace(/^["'«]|["'»]$/g, '')
      .replace(/^Title:\s*/i, '')
      .slice(0, 100);

    const inputHasCyrillic = /[а-яА-ЯіїєґІЇЄҐ]/.test(text);
    const titleHasCyrillic = /[а-яА-ЯіїєґІЇЄҐ]/.test(title);

    if (inputHasCyrillic && !titleHasCyrillic) {
      Logger.warn(
        'Detected potential translation (Input Cyrillic -> Title Latin). Fallback to source text.',
      );
      const sourceWords = text
        .match(/([а-яА-ЯіїєґІЇЄҐa-zA-Z0-9]+)/g)
        ?.slice(0, 5)
        .join(' ');
      return sourceWords ? sourceWords.trim() : 'Графік даних';
    }

    const finalTitle = title.length >= 3 ? title : 'Data Chart';
    Logger.debug(`Final title: "${finalTitle}"`);

    return finalTitle;
  }
}
