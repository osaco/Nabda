export interface CalcField {
  key: string;
  labelAr: string;
  unit: string;
  defaultValue: number;
  min?: number;
  step?: number;
}

export interface CalcPlotPoint {
  x: number;
  y: number;
}

export interface CalcOutput {
  primaryLabelAr: string;
  primaryValue: string;
  secondary?: Array<{ labelAr: string; value: string }>;
  formulaLtr: string;
  stepsAr: string[];
  noteAr: string;
  plot?: {
    titleAr: string;
    xLabel: string;
    yLabel: string;
    points: CalcPlotPoint[];
  };
}

export interface EngineeringCalculator {
  id: string;
  titleAr: string;
  titleEn: string;
  categoryAr: string;
  needsReview?: boolean;
  fields: CalcField[];
  compute: (values: Record<string, number>) => CalcOutput;
}

export function fmt(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return '0';
  return Number(n.toFixed(digits)).toString();
}
