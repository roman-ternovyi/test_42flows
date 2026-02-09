import type { ExtractedData, EChartsConfig } from '../types/index.js';
import { BaseTemplate } from './base.template.js';

export class FunnelTemplate extends BaseTemplate {
  public readonly type = 'funnel';

  public generate(data: ExtractedData): EChartsConfig {
    const combined = data.labels.map((label, index) => ({
      name: label,
      value: data.values[index] || 0,
    }));
    combined.sort((a, b) => b.value - a.value);

    return {
      title: this.createTitle(data.title),
      tooltip: {
        trigger: 'item',
        formatter: '{a} <br/>{b}: {c}',
      },
      legend: this.createLegend(combined.map((d) => d.name)),
      series: [
        {
          type: 'funnel',
          data: combined,
          label: {
            show: true,
            formatter: '{b}',
          },
        },
      ],
    };
  }
}
