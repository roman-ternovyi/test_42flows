import type { ExtractedData, EChartsConfig } from '../types/index.js';
import { BaseTemplate } from './base.template.js';

export class PieTemplate extends BaseTemplate {
  public readonly type = 'pie';

  public generate(data: ExtractedData): EChartsConfig {
    const pieData = data.labels.map((label, index) => ({
      name: label,
      value: data.values[index] || 0,
    }));

    return {
      title: this.createTitle(data.title),
      tooltip: {
        trigger: 'item',
        formatter: '{a} <br/>{b}: {c} ({d}%)',
      },
      legend: this.createLegend(data.labels),
      series: [
        {
          type: 'pie',
          radius: '50%',
          data: pieData,
          label: {
            show: true,
            formatter: '{b}: {d}%',
          },
        },
      ],
    };
  }
}
