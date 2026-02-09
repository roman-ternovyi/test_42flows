export type ChartType = 'line' | 'bar' | 'bar-grouped' | 'pie' | 'funnel';

export const CHART_TYPES: readonly ChartType[] = [
  'line',
  'bar-grouped',
  'pie',
  'funnel',
  'bar',
] as const;

export interface ExtractedData {
  labels: string[];
  values: number[];
  series?: SeriesData[];
  title: string;
  chartType: ChartType;
}

export interface SeriesData {
  name: string;
  values: number[];
}

export type StepType =
  | 'analysis'
  | 'label_extraction'
  | 'value_extraction'
  | 'chart_detection'
  | 'title_extraction';

export interface ProcessingStepData {
  type: StepType;
  startedAt: Date;
  completedAt: Date;
  durationMs: number;
  success: boolean;
  output?: unknown;
  error?: string;
}

export interface EChartsConfig {
  title?: {
    text: string;
    left?: string;
  };
  tooltip?: {
    trigger?: 'item' | 'axis';
    formatter?: string;
  };
  legend?: {
    data?: string[];
  };
  xAxis?: {
    type: 'category' | 'value';
    data?: string[];
  };
  yAxis?: {
    type: 'category' | 'value';
  };
  series: EChartsSeries[];
}

export interface EChartsSeries {
  type: string;
  name?: string;
  data: (number | { value: number; name: string })[];
  radius?: string | string[];
  label?: {
    show?: boolean;
    formatter?: string;
  };
}

export interface AnalyzeRequest {
  text: string;
}

export interface AnalyzeResponse {
  success: boolean;
  echartsConfig?: EChartsConfig;
  error?: string;
  details?: string;
}

export interface RequestFilters {
  page?: number;
  limit?: number;
  chartType?: ChartType;
  success?: boolean;
  fromDate?: Date;
  toDate?: Date;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
