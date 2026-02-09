import { LLMService } from './llm.service.js';
import { Logger } from '../utils/logger.js';

export interface DataHints {
  hasPercentages: boolean;
  isDecreasing: boolean;
  sumApprox100: boolean;
  isTimeBased: boolean;
  isFunnel: boolean;
  isDistribution: boolean;
  suggestedChartType: string | null;
  rawAnalysis: string;
}

export class DataHintService {
  constructor(private llmService: LLMService) {}

  async analyze(text: string): Promise<DataHints> {
    Logger.debug('Analyzing raw data for hints');

    const hasPercentages = text.includes('%');
    const { numbers, sum } = this.extractNumbers(text);
    const isDecreasing = this.checkStrictlyDecreasing(numbers);
    const sumApprox100 = this.checkSumApprox100(sum);

    Logger.debug('Mathematical checks', {
      hasPercentages,
      sumApprox100,
      sum,
      isDecreasing,
    });

    const prompt = `Analyze this data. Answer each question with YES or NO only.

"${text}"

Q1: Is the primary goal to show a CONTINUOUS TREND over time (Line Chart)?
YES = "temperature throughout week", "growth dynamics", "quarters (Q1, Q2...)", "timeline", "change over"
NO = "sales by month", "revenue by year", "discrete comparison", "category breakdown"

Q2: Is this a FUNNEL/PIPELINE?
YES = Sequential stages dropping off
NO = anything else

Q3: Is this a BUDGET SPLIT or RESOURCE BREAKDOWN (Pie Chart)?
YES = Budget, Allocation, Market Share
NO = Performance, Ratings, Comparison

OUTPUT FORMAT STRICTLY:
Q1: YES or NO
Q2: YES or NO
Q3: YES or NO`;

    const response = await this.llmService.generate(prompt, 50);
    const responseClean = response.trim();
    Logger.debug('LLM data analysis', { response: responseClean });

    const lines = responseClean.toUpperCase().split('\n');
    const isTimeBased = lines.some((l) => l.includes('Q1') && l.includes('YES'));
    const isFunnel = lines.some((l) => l.includes('Q2') && l.includes('YES'));
    const isDistribution = lines.some((l) => l.includes('Q3') && l.includes('YES'));

    Logger.debug('Parsed analysis', {
      isTimeBased,
      isFunnel,
      isDistribution,
    });

    let suggestedChartType: string | null = null;

    if (isDecreasing && isFunnel) {
      suggestedChartType = 'funnel';
    } else if (isTimeBased) {
      suggestedChartType = 'line';
    } else if (isDistribution) {
      if (hasPercentages && sumApprox100)
        suggestedChartType = 'pie'; // Perfect pie
      else if (hasPercentages && sum > 120) suggestedChartType = null;
      else suggestedChartType = 'pie'; // Default to pie for distribution (e.g. Budget)
    }

    const hints: DataHints = {
      hasPercentages,
      isDecreasing,
      sumApprox100,
      isTimeBased,
      isFunnel,
      isDistribution,
      suggestedChartType,
      rawAnalysis: responseClean,
    };

    Logger.debug(`Final suggestion: ${suggestedChartType || 'none (use LLM)'}`);
    return hints;
  }

  private extractNumbers(text: string): { numbers: number[]; sum: number } {
    const matches = text.match(/\d+(?:\.\d+)?/g);
    if (!matches || matches.length < 2) {
      return { numbers: [], sum: 0 };
    }
    const numbers = matches.map((n) => parseFloat(n));
    const sum = numbers.reduce((a, b) => a + b, 0);
    return { numbers, sum };
  }

  private checkSumApprox100(sum: number): boolean {
    return sum >= 90 && sum <= 110;
  }

  private checkStrictlyDecreasing(numbers: number[]): boolean {
    if (numbers.length < 2) return false;
    for (let i = 1; i < numbers.length; i++) {
      if (numbers[i] >= numbers[i - 1]) {
        return false;
      }
    }
    return true;
  }
}
