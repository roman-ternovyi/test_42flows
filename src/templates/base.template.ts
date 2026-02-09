import type { ExtractedData, EChartsConfig } from '../types/index.js';

export abstract class BaseTemplate {
  public abstract readonly type: string;

  public abstract generate(data: ExtractedData): EChartsConfig;

  protected createTitle(text: string): EChartsConfig['title'] {
    return {
      text,
      left: 'center',
    };
  }

  protected createTooltip(trigger: 'item' | 'axis' = 'axis'): EChartsConfig['tooltip'] {
    return {
      trigger,
    };
  }

  protected createLegend(data: string[]): EChartsConfig['legend'] {
    return {
      data,
    };
  }

  protected createCategoryXAxis(data: string[]): EChartsConfig['xAxis'] {
    return {
      type: 'category',
      data,
    };
  }

  protected createValueYAxis(): EChartsConfig['yAxis'] {
    return {
      type: 'value',
    };
  }
}
