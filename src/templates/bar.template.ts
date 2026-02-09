import type { ExtractedData, EChartsConfig } from '../types/index.js';
import { BaseTemplate } from './base.template.js';

export class BarTemplate extends BaseTemplate {
  public readonly type = 'bar';

  public generate(data: ExtractedData): EChartsConfig {
    return {
      title: this.createTitle(data.title),
      tooltip: this.createTooltip('axis'),
      xAxis: this.createCategoryXAxis(data.labels),
      yAxis: this.createValueYAxis(),
      series: [
        {
          type: 'bar',
          data: data.values,
        },
      ],
    };
  }
}
