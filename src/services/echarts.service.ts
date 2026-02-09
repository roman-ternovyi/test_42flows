import type { ExtractedData, EChartsConfig, ChartType } from '../types/index.js';
import { BaseTemplate } from '../templates/base.template.js';
import { LineTemplate } from '../templates/line.template.js';
import { BarTemplate } from '../templates/bar.template.js';
import { BarGroupedTemplate } from '../templates/bar-grouped.template.js';
import { PieTemplate } from '../templates/pie.template.js';
import { FunnelTemplate } from '../templates/funnel.template.js';

export class EChartsService {
  private templates: Map<ChartType, BaseTemplate>;

  constructor() {
    this.templates = new Map<ChartType, BaseTemplate>([
      ['line', new LineTemplate()],
      ['bar', new BarTemplate()],
      ['bar-grouped', new BarGroupedTemplate()],
      ['pie', new PieTemplate()],
      ['funnel', new FunnelTemplate()],
    ]);
  }

  public generateConfig(chartType: ChartType, data: ExtractedData): EChartsConfig {
    const template = this.templates.get(chartType);

    if (!template) {
      throw new Error(`Unknown chart type: ${chartType}`);
    }

    return template.generate(data);
  }

  public getSupportedTypes(): ChartType[] {
    return Array.from(this.templates.keys());
  }
}
