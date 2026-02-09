import type { ExtractedData, EChartsConfig } from '../types/index.js';
import { BaseTemplate } from './base.template.js';

export class BarGroupedTemplate extends BaseTemplate {
  public readonly type = 'bar-grouped';

  public generate(data: ExtractedData): EChartsConfig {
    const config: EChartsConfig = {
      title: this.createTitle(data.title),
      tooltip: this.createTooltip('axis'),
      xAxis: this.createCategoryXAxis(data.labels),
      yAxis: this.createValueYAxis(),
      series: [],
    };

    if (data.series && data.series.length > 0) {
      config.legend = this.createLegend(data.series.map((s) => s.name));
      config.series = data.series.map((s) => ({
        type: 'bar',
        name: s.name,
        data: s.values,
      }));
    } else {
      // Fallback to single bar series
      config.series = [
        {
          type: 'bar',
          data: data.values,
        },
      ];
    }

    return config;
  }
}
