import { jsonrepair } from 'jsonrepair';

export class JsonUtils {
  static extract<T>(text: string): T {
    try {
      let clean = text
        .replace(/```json/g, '')
        .replace(/```/g, '')
        .trim();

      const firstCurly = clean.indexOf('{');
      const firstSquare = clean.indexOf('[');

      let startIdx = -1;
      let endIdx = -1;

      if (firstCurly !== -1 && (firstSquare === -1 || firstCurly < firstSquare)) {
        startIdx = firstCurly;
        endIdx = clean.lastIndexOf('}');
      } else if (firstSquare !== -1) {
        startIdx = firstSquare;
        endIdx = clean.lastIndexOf(']');
      }

      if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
        try {
          return JSON.parse(clean);
        } catch {
          try {
            return JSON.parse(jsonrepair(clean));
          } catch {
            throw new Error('No JSON object or array found in text');
          }
        }
      }

      const jsonStr = clean.substring(startIdx, endIdx + 1);

      try {
        return JSON.parse(jsonStr);
      } catch {
        return JSON.parse(jsonrepair(jsonStr));
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to extract JSON: ${msg}`);
    }
  }

  static tryExtract<T>(text: string): T | null {
    try {
      return this.extract<T>(text);
    } catch {
      return null;
    }
  }
}
