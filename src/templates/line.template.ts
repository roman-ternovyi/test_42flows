import type { ExtractedData, EChartsConfig } from '../types/index.js';
import { BaseTemplate } from './base.template.js';

export class LineTemplate extends BaseTemplate {
  public readonly type = 'line';

  public generate(data: ExtractedData): EChartsConfig {
    const config: EChartsConfig = {
      title: this.createTitle(data.title),
      tooltip: this.createTooltip('axis'),
      xAxis: this.createCategoryXAxis(data.labels),
      yAxis: this.createValueYAxis(),
      series: [
        {
          type: 'line',
          data: data.values,
        },
      ],
    };

    return config;
  }
}
