export type CommodityCode = 'BB01' | 'BB02' | 'BB03' | 'BB04' | 'BB05';
export type CmhTier = 'CORE' | 'MEDIUM' | 'HIGH';
export type DataSourceMode = 'live-sheet' | 'google-oauth' | 'gas-webapp';

export interface MonthlyYtdRow {
  month: string;
  monthIndex: number;
  target2026: number;
  actual2026: number;
  ach2026Pct: number;
  target2025: number;
  actual2025: number;
  ach2025Pct: number;
  target2024: number;
  actual2024: number;
  ach2024Pct: number;
  squareMeter: number;
  productivity: number;
}

export interface CommodityMetric {
  code: CommodityCode;
  name: string;
  currentValue: number;
  currentQty: number;
  lyValue: number;
  lyQty: number;
  lmValue: number;
  lmQty: number;
  growthLyPct: number;
  growthLyValue: number;
  growthLmPct: number;
  growthLmValue: number;
  sharePct: number;
}

export interface CmhBreakdownRow {
  tier: CmhTier;
  currentValue: number;
  currentQty: number;
  lyValue: number;
  lyQty: number;
  lmValue: number;
  lmQty: number;
  growthLyPct: number;
  growthLmPct: number;
  sharePct: number;
  byCommodity: Record<CommodityCode, { value: number; qty: number }>;
}

export interface ProductPerformance {
  sku: string;
  name: string;
  commodity: CommodityCode;
  commodityName: string;
  cmh: CmhTier | string;
  currentQty: number;
  currentValue: number;
  lyQty: number;
  lyValue: number;
  lmQty: number;
  lmValue: number;
  deltaLyValue: number;
  deltaLyQty: number;
  deltaLmValue: number;
  deltaLmQty: number;
}

export interface SmtMember {
  id: string;
  name: string;
  target: number;
  sales: number;
  gap: number;
  achPct: number;
  category: 'STAR' | 'AVERAGE' | 'POOR';
}

export interface SmtSummary {
  total: number;
  star: number;
  starPct: number;
  average: number;
  averagePct: number;
  poor: number;
  poorPct: number;
  members: SmtMember[];
}

export interface AutoAnalysisSummary {
  worstCommodity: {
    code: CommodityCode;
    name: string;
    growthLyPct: number;
    growthLmPct: number;
    deltaLyValue: number;
    deltaLyQty: number;
    deltaLmValue: number;
    deltaLmQty: number;
  } | null;
  topDecliningProducts: ProductPerformance[];
  positiveCommodities: CommodityMetric[];
  topPositiveProducts: ProductPerformance[];
  narrativeText: string;
  recommendedActionPlan: string;
}

export interface SalesDashboardData {
  spreadsheetId: string;
  sourceMode: DataSourceMode;
  fetchedAt: string;
  periodLabel: string;
  lyPeriodLabel: string;
  lmPeriodLabel: string;
  activeMonthName: string;
  standardPacePct: number; // e.g., 50% from R1
  squareMeter: number; // e.g., 239 from L
  kpi: {
    target: number; // Kolom B active month
    shouldBeMtd: number; // P2
    pctMtd: number; // P3
    mtd: number; // P4
    gapPct: number; // P5
    gapValue: number; // P6
    productivity: number; // P7
    productivityShouldBe: number; // P8
    growthLyPct: number; // P9
    growthLyValue: number;
    growthLmPct: number; // P10
    growthLmValue: number;
  };
  monthlyYtd: MonthlyYtdRow[];
  commodities: CommodityMetric[];
  cmh: CmhBreakdownRow[];
  products: ProductPerformance[];
  topByValue: ProductPerformance[];
  topByQty: ProductPerformance[];
  smt: SmtSummary;
  autoSummary: AutoAnalysisSummary;
}
