export interface ChartDataItem {
  label: string;
  value: number;
  highlight: boolean;
}

export interface HistoryItem {
  id: string;
  name: string;
  price: number;
  currency: string;
  date: string;
  color: string;
  serviceKey: string;
  status: string;
  billing: string;
}

export interface InsightData {
  totalMonthlySpend: number;
  chartData: ChartDataItem[];
  history: HistoryItem[];
}

export class InsightView {
  static format(data: InsightData) {
    return {
      totalMonthlySpend: data.totalMonthlySpend,
      chartData: data.chartData,
      history: data.history,
    };
  }
}
