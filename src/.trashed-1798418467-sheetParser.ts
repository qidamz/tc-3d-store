import type {
  AutoAnalysisSummary,
  CmhBreakdownRow,
  CmhTier,
  CommodityCode,
  CommodityMetric,
  DataSourceMode,
  MonthlyYtdRow,
  ProductPerformance,
  SalesDashboardData,
  SmtMember,
  SmtSummary,
} from '../types/sales';

export const DEFAULT_SPREADSHEET_ID = '1Uhpucx5jSOOe9yW0VAqm4lGCWXLb3w9xxMFPk0qOY28';

const COMMODITY_NAMES: Record<CommodityCode, string> = {
  BB01: 'TV & Media Storage',
  BB02: 'Occasional Tables',
  BB03: 'Dining & Accent Tables',
  BB04: 'Open Shelving',
  BB05: 'Storage Cabinet',
};

const ALL_BB_CODES: CommodityCode[] = ['BB01', 'BB02', 'BB03', 'BB04', 'BB05'];
const ALL_CMH_TIERS: CmhTier[] = ['CORE', 'MEDIUM', 'HIGH'];

export function parseNumber(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (raw === null || raw === undefined) return 0;
  let str = String(raw).trim();
  if (!str || str === '#N/A' || str === '#DIV/0!' || str === '-') return 0;

  // Handle accounting parentheses: (92,590,886) -> -92590886
  let negative = false;
  if (str.startsWith('(') && str.endsWith(')')) {
    negative = true;
    str = str.slice(1, -1);
  }
  if (str.startsWith('-')) {
    negative = true;
    str = str.slice(1);
  }

  const isPercent = str.includes('%');
  str = str.replace(/%/g, '').replace(/\s+/g, '');

  // Determine thousand vs decimal separator
  if (str.includes(',') && str.includes('.')) {
    // e.g. 1,234,567.89
    str = str.replace(/,/g, '');
  } else if (str.includes(',')) {
    // Could be 138,609,114 (US thousands) or 29,98 (ID decimal)
    const parts = str.split(',');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      str = str.replace(/,/g, '');
    } else {
      str = str.replace(',', '.');
    }
  }

  const num = Number.parseFloat(str);
  if (!Number.isFinite(num)) return 0;
  const signed = negative ? -num : num;
  // Note: if Google Sheets raw numeric value is 0.2998 for 29.98%, caller handles scaling
  return isPercent ? signed : signed;
}

export function parsePercent(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    // Google Sheets API / gviz returns 0.2998 for 29.98%
    if (Math.abs(raw) <= 5) return raw * 100;
    return raw;
  }
  if (raw === null || raw === undefined) return 0;
  const str = String(raw).trim();
  if (!str || str === '#N/A' || str === '#DIV/0!') return 0;
  const num = parseNumber(str);
  if (!str.includes('%') && Math.abs(num) <= 5 && num !== 0) {
    return num * 100;
  }
  return num;
}

const MONTH_LABELS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function cleanText(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  const str = String(raw).trim();
  const dateMatch = str.match(/^Date\((\d+),(\d+),(\d+)\)$/);
  if (dateMatch) {
    const year = Number(dateMatch[1]);
    const monthIdx = Number(dateMatch[2]);
    const monthName = MONTH_LABELS_ID[monthIdx] || '';
    return monthName ? `${monthName} ${year}` : str;
  }
  return str;
}

function normalizeCommodityCode(raw: unknown): CommodityCode | null {
  const code = cleanText(raw).toUpperCase();
  if (code === 'BB01' || code === 'BB02' || code === 'BB03' || code === 'BB04' || code === 'BB05') {
    return code;
  }
  return null;
}

function normalizeCmhTier(raw: unknown): CmhTier | null {
  const tier = cleanText(raw).toUpperCase();
  if (tier === 'CORE' || tier === 'MEDIUM' || tier === 'HIGH') return tier;
  return null;
}

export function formatIDR(value: number, compact = false): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (compact) {
    if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)} M`;
    if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)} Jt`;
    if (abs >= 1_000) return `${sign}Rp ${(abs / 1_000).toFixed(0)} Rb`;
  }
  return `${sign}Rp ${Math.round(abs).toLocaleString('id-ID')}`;
}

export function formatPlainNumber(value: number): string {
  const abs = Math.abs(Math.round(value));
  const formatted = abs.toLocaleString('id-ID');
  return value < 0 ? `-${formatted}` : formatted;
}

export function formatSignedPct(value: number, decimals = 2): string {
  const fixed = Math.abs(value).toFixed(decimals);
  if (value > 0) return `+${fixed}%`;
  if (value < 0) return `-${fixed}%`;
  return `0.00%`;
}

export interface RawSheetGrids {
  ytd: unknown[][];
  master: unknown[][];
  smt: unknown[][];
  spreadsheetId?: string;
  sourceMode?: DataSourceMode;
}

export function parseSpreadsheetGrids(grids: RawSheetGrids): SalesDashboardData {
  const ytd = grids.ytd || [];
  const master = grids.master || [];
  const smtGrid = grids.smt || [];

  const cell = (grid: unknown[][], r: number, c: number) =>
    grid[r] && grid[r][c] !== undefined ? grid[r][c] : null;

  // 1. Parse Monthly YTD rows (rows 5..16 in 0-indexed, i.e., R6..R17)
  const monthlyYtd: MonthlyYtdRow[] = [];
  for (let r = 5; r <= 16; r++) {
    const monthName = cleanText(cell(ytd, r, 0));
    if (!monthName || monthName.toLowerCase() === 'total') continue;
    monthlyYtd.push({
      month: monthName,
      monthIndex: r - 5,
      target2026: parseNumber(cell(ytd, r, 1)),
      actual2026: parseNumber(cell(ytd, r, 2)),
      ach2026Pct: parsePercent(cell(ytd, r, 3)),
      target2025: parseNumber(cell(ytd, r, 4)),
      actual2025: parseNumber(cell(ytd, r, 5)),
      ach2025Pct: parsePercent(cell(ytd, r, 6)),
      target2024: parseNumber(cell(ytd, r, 8)),
      actual2024: parseNumber(cell(ytd, r, 9)),
      ach2024Pct: parsePercent(cell(ytd, r, 10)),
      squareMeter: parseNumber(cell(ytd, r, 11)) || 239,
      productivity: parseNumber(cell(ytd, r, 12)),
    });
  }

  // 2. Parse RESUME DATA panel (Cols O..R in YTD)
  const periodLabel = cleanText(cell(ytd, 1, 19)) || 'November 2026';
  const activeMonthWord = periodLabel.split(' ')[0] || 'November';
  const matchedMonthRow =
    monthlyYtd.find((m) => m.month.toLowerCase() === activeMonthWord.toLowerCase()) ||
    monthlyYtd.find((m) => m.actual2026 > 0 && m.monthIndex === 10) ||
    monthlyYtd[monthlyYtd.length - 1];

  const standardPacePct = parsePercent(cell(ytd, 0, 17)) || 50;
  const shouldBeMtd = parseNumber(cell(ytd, 1, 15));
  const pctMtd = parsePercent(cell(ytd, 2, 15));
  const mtd = parseNumber(cell(ytd, 3, 15)) || matchedMonthRow?.actual2026 || 0;
  const gapPct = parsePercent(cell(ytd, 4, 15));
  const gapValue = parseNumber(cell(ytd, 5, 15));
  const productivity = parseNumber(cell(ytd, 6, 15));
  const productivityShouldBe = parseNumber(cell(ytd, 7, 15));
  const growthLyPctFromSheet = parsePercent(cell(ytd, 8, 15));
  const growthLmPctFromSheet = parsePercent(cell(ytd, 9, 15));

  const target = matchedMonthRow?.target2026 || 0;
  const squareMeter = matchedMonthRow?.squareMeter || 239;

  // 3. Parse Period Labels from MASTER DATA ALL COM Row 1
  const curLabelMaster = cleanText(cell(master, 0, 8)) || periodLabel;
  const lyLabelMaster = cleanText(cell(master, 0, 9)) || 'November 2025';
  const lmLabelMaster = cleanText(cell(master, 0, 18)) || 'Oktober 2026';

  // 4. Parse YTD Commodity Pivot Tables (Cols T..AB) for exact totals, and MASTER DATA ALL COM for SKU + BB01..BB05 + CMH
  const skuMap = new Map<string, ProductPerformance>();
  const commodityTotals: Record<
    CommodityCode,
    { curVal: number; curQty: number; lyVal: number; lyQty: number; lmVal: number; lmQty: number; desc: string }
  > = {
    BB01: { curVal: 0, curQty: 0, lyVal: 0, lyQty: 0, lmVal: 0, lmQty: 0, desc: COMMODITY_NAMES.BB01 },
    BB02: { curVal: 0, curQty: 0, lyVal: 0, lyQty: 0, lmVal: 0, lmQty: 0, desc: COMMODITY_NAMES.BB02 },
    BB03: { curVal: 0, curQty: 0, lyVal: 0, lyQty: 0, lmVal: 0, lmQty: 0, desc: COMMODITY_NAMES.BB03 },
    BB04: { curVal: 0, curQty: 0, lyVal: 0, lyQty: 0, lmVal: 0, lmQty: 0, desc: COMMODITY_NAMES.BB04 },
    BB05: { curVal: 0, curQty: 0, lyVal: 0, lyQty: 0, lmVal: 0, lmQty: 0, desc: COMMODITY_NAMES.BB05 },
  };

  const cmhTotals: Record<
    CmhTier,
    {
      curVal: number;
      curQty: number;
      lyVal: number;
      lyQty: number;
      lmVal: number;
      lmQty: number;
      byCom: Record<CommodityCode, { value: number; qty: number }>;
    }
  > = {
    CORE: {
      curVal: 0,
      curQty: 0,
      lyVal: 0,
      lyQty: 0,
      lmVal: 0,
      lmQty: 0,
      byCom: {
        BB01: { value: 0, qty: 0 },
        BB02: { value: 0, qty: 0 },
        BB03: { value: 0, qty: 0 },
        BB04: { value: 0, qty: 0 },
        BB05: { value: 0, qty: 0 },
      },
    },
    MEDIUM: {
      curVal: 0,
      curQty: 0,
      lyVal: 0,
      lyQty: 0,
      lmVal: 0,
      lmQty: 0,
      byCom: {
        BB01: { value: 0, qty: 0 },
        BB02: { value: 0, qty: 0 },
        BB03: { value: 0, qty: 0 },
        BB04: { value: 0, qty: 0 },
        BB05: { value: 0, qty: 0 },
      },
    },
    HIGH: {
      curVal: 0,
      curQty: 0,
      lyVal: 0,
      lyQty: 0,
      lmVal: 0,
      lmQty: 0,
      byCom: {
        BB01: { value: 0, qty: 0 },
        BB02: { value: 0, qty: 0 },
        BB03: { value: 0, qty: 0 },
        BB04: { value: 0, qty: 0 },
        BB05: { value: 0, qty: 0 },
      },
    },
  };

  const upsertSku = (
    sku: string,
    name: string,
    code: CommodityCode,
    desc: string,
    cmhRaw: string,
    period: 'cur' | 'ly' | 'lm',
    qty: number,
    val: number
  ) => {
    const key = sku || name;
    if (!key) return;
    let item = skuMap.get(key);
    if (!item) {
      item = {
        sku: sku || '-',
        name: name || sku,
        commodity: code,
        commodityName: desc || COMMODITY_NAMES[code],
        cmh: normalizeCmhTier(cmhRaw) || cleanText(cmhRaw) || 'CORE',
        currentQty: 0,
        currentValue: 0,
        lyQty: 0,
        lyValue: 0,
        lmQty: 0,
        lmValue: 0,
        deltaLyValue: 0,
        deltaLyQty: 0,
        deltaLmValue: 0,
        deltaLmQty: 0,
      };
      skuMap.set(key, item);
    }
    if (period === 'cur') {
      item.currentQty += qty;
      item.currentValue += val;
      if (cmhRaw && cmhRaw !== '#N/A') item.cmh = normalizeCmhTier(cmhRaw) || cmhRaw;
    } else if (period === 'ly') {
      item.lyQty += qty;
      item.lyValue += val;
    } else {
      item.lmQty += qty;
      item.lmValue += val;
    }
  };

  // Scan MASTER DATA ALL COM rows
  for (let r = 1; r < master.length; r++) {
    const row = master[r];
    if (!row) continue;

    // Current block: A(0) SKU, B(1) Name, C(2) Qty, D(3) Value, E(4) Dept, F(5) Desc, G(6) CMH
    const curCode = normalizeCommodityCode(row[4]);
    if (curCode) {
      const qty = parseNumber(row[2]);
      const val = parseNumber(row[3]);
      const desc = cleanText(row[5]) || COMMODITY_NAMES[curCode];
      const cmh = normalizeCmhTier(row[6]);
      commodityTotals[curCode].curVal += val;
      commodityTotals[curCode].curQty += qty;
      commodityTotals[curCode].desc = desc;
      if (cmh) {
        cmhTotals[cmh].curVal += val;
        cmhTotals[cmh].curQty += qty;
        cmhTotals[cmh].byCom[curCode].value += val;
        cmhTotals[cmh].byCom[curCode].qty += qty;
      }
      upsertSku(cleanText(row[0]), cleanText(row[1]), curCode, desc, cleanText(row[6]), 'cur', qty, val);
    }

    // LY block: K(10) SKU, L(11) Name, M(12) Qty, N(13) Value, O(14) Dept, P(15) Desc, Q(16) CMH
    const lyCode = normalizeCommodityCode(row[14]);
    if (lyCode) {
      const qty = parseNumber(row[12]);
      const val = parseNumber(row[13]);
      const desc = cleanText(row[15]) || COMMODITY_NAMES[lyCode];
      const cmh = normalizeCmhTier(row[16]);
      commodityTotals[lyCode].lyVal += val;
      commodityTotals[lyCode].lyQty += qty;
      if (cmh) {
        cmhTotals[cmh].lyVal += val;
        cmhTotals[cmh].lyQty += qty;
      }
      upsertSku(cleanText(row[10]), cleanText(row[11]), lyCode, desc, cleanText(row[16]), 'ly', qty, val);
    }

    // LM block: T(19) SKU, U(20) Name, V(21) Qty, W(22) Value, X(23) Dept, Y(24) Desc, Z(25) CMH
    const lmCode = normalizeCommodityCode(row[23]);
    if (lmCode) {
      const qty = parseNumber(row[21]);
      const val = parseNumber(row[22]);
      const desc = cleanText(row[24]) || COMMODITY_NAMES[lmCode];
      const cmh = normalizeCmhTier(row[25]);
      commodityTotals[lmCode].lmVal += val;
      commodityTotals[lmCode].lmQty += qty;
      if (cmh) {
        cmhTotals[cmh].lmVal += val;
        cmhTotals[cmh].lmQty += qty;
      }
      upsertSku(cleanText(row[19]), cleanText(row[20]), lmCode, desc, cleanText(row[25]), 'lm', qty, val);
    }
  }

  // Fallback/Reconciliation with YTD pivot tables if MASTER DATA didn't populate LY/LM totals
  const ytdPivotTotalCur = ALL_BB_CODES.reduce((s, c) => s + commodityTotals[c].curVal, 0);
  if (ytdPivotTotalCur === 0) {
    // Parse YTD T4:W11
    for (let r = 3; r <= 11; r++) {
      const code = normalizeCommodityCode(cell(ytd, r, 19));
      if (code) {
        commodityTotals[code].curVal = parseNumber(cell(ytd, r, 21));
        commodityTotals[code].curQty = parseNumber(cell(ytd, r, 22));
      }
    }
  }

  // Also check YTD O13:P16 for official LY commodity growth % if present
  const officialLyGrowthByCode: Partial<Record<CommodityCode, number>> = {};
  for (let r = 12; r <= 16; r++) {
    const code = normalizeCommodityCode(cell(ytd, r, 14));
    if (code) {
      officialLyGrowthByCode[code] = parsePercent(cell(ytd, r, 15));
    }
  }

  // Check YTD T30:W37 (LY pivot) & Y30:AA37 (LM pivot) to reconcile LY/LM if needed
  const masterLyTotal = ALL_BB_CODES.reduce((s, c) => s + commodityTotals[c].lyVal, 0);
  const masterLmTotal = ALL_BB_CODES.reduce((s, c) => s + commodityTotals[c].lmVal, 0);

  let ytdLyPivotSum = 0;
  const ytdLyMap: Partial<Record<CommodityCode, { val: number; qty: number }>> = {};
  for (let r = 29; r <= 37; r++) {
    const code = normalizeCommodityCode(cell(ytd, r, 19));
    if (code) {
      const val = parseNumber(cell(ytd, r, 21));
      const qty = parseNumber(cell(ytd, r, 22));
      ytdLyMap[code] = { val, qty };
      ytdLyPivotSum += val;
    }
  }

  let ytdLmPivotSum = 0;
  const ytdLmMap: Partial<Record<CommodityCode, number>> = {};
  for (let r = 29; r <= 37; r++) {
    const code = normalizeCommodityCode(cell(ytd, r, 24));
    if (code) {
      const val = parseNumber(cell(ytd, r, 26));
      ytdLmMap[code] = val;
      ytdLmPivotSum += val;
    }
  }

  // Use YTD pivot LY/LM if MASTER didn't match YTD's official LY/LM table (e.g., if YTD pivot has September/October snapshot)
  if (masterLyTotal === 0 && ytdLyPivotSum > 0) {
    ALL_BB_CODES.forEach((c) => {
      if (ytdLyMap[c]) {
        commodityTotals[c].lyVal = ytdLyMap[c]!.val;
        commodityTotals[c].lyQty = ytdLyMap[c]!.qty;
      }
    });
  }
  if (masterLmTotal === 0 && ytdLmPivotSum > 0) {
    ALL_BB_CODES.forEach((c) => {
      if (ytdLmMap[c] !== undefined) {
        commodityTotals[c].lmVal = ytdLmMap[c]!;
      }
    });
  }

  const totalCurrentComVal = ALL_BB_CODES.reduce((sum, c) => sum + commodityTotals[c].curVal, 0);
  const totalLyComVal = ALL_BB_CODES.reduce((sum, c) => sum + commodityTotals[c].lyVal, 0);
  const totalLmComVal = ALL_BB_CODES.reduce((sum, c) => sum + commodityTotals[c].lmVal, 0);

  const commodities: CommodityMetric[] = ALL_BB_CODES.map((code) => {
    const d = commodityTotals[code];
    const calcLyPct = d.lyVal > 0 ? ((d.curVal - d.lyVal) / d.lyVal) * 100 : d.curVal > 0 ? 100 : 0;
    const calcLmPct = d.lmVal > 0 ? ((d.curVal - d.lmVal) / d.lmVal) * 100 : d.curVal > 0 ? 100 : 0;
    return {
      code,
      name: d.desc,
      currentValue: d.curVal,
      currentQty: d.curQty,
      lyValue: d.lyVal,
      lyQty: d.lyQty,
      lmValue: d.lmVal,
      lmQty: d.lmQty,
      growthLyPct: calcLyPct,
      growthLyValue: d.curVal - d.lyVal,
      growthLmPct: calcLmPct,
      growthLmValue: d.curVal - d.lmVal,
      sharePct: totalCurrentComVal > 0 ? (d.curVal / totalCurrentComVal) * 100 : 0,
    };
  });

  const cmh: CmhBreakdownRow[] = ALL_CMH_TIERS.map((tier) => {
    const d = cmhTotals[tier];
    return {
      tier,
      currentValue: d.curVal,
      currentQty: d.curQty,
      lyValue: d.lyVal,
      lyQty: d.lyQty,
      lmValue: d.lmVal,
      lmQty: d.lmQty,
      growthLyPct: d.lyVal > 0 ? ((d.curVal - d.lyVal) / d.lyVal) * 100 : 0,
      growthLmPct: d.lmVal > 0 ? ((d.curVal - d.lmVal) / d.lmVal) * 100 : 0,
      sharePct: totalCurrentComVal > 0 ? (d.curVal / totalCurrentComVal) * 100 : 0,
      byCommodity: d.byCom,
    };
  });

  // 5. Finalize SKU list & rankings
  const products: ProductPerformance[] = Array.from(skuMap.values()).map((p) => ({
    ...p,
    deltaLyValue: p.currentValue - p.lyValue,
    deltaLyQty: p.currentQty - p.lyQty,
    deltaLmValue: p.currentValue - p.lmValue,
    deltaLmQty: p.currentQty - p.lmQty,
  }));

  const topByValue = [...products]
    .filter((p) => p.currentValue > 0)
    .sort((a, b) => b.currentValue - a.currentValue)
    .slice(0, 25);

  const topByQty = [...products]
    .filter((p) => p.currentQty > 0)
    .sort((a, b) => b.currentQty - a.currentQty || b.currentValue - a.currentValue)
    .slice(0, 25);

  // 6. Parse SMT (from SMT sheet + fallback YTD Y17:AA20)
  const smtMembers: SmtMember[] = [];
  for (let r = 1; r < smtGrid.length; r++) {
    const id = cleanText(cell(smtGrid, r, 0));
    const name = cleanText(cell(smtGrid, r, 1));
    const catRaw = cleanText(cell(smtGrid, r, 6)).toUpperCase();
    if (!id || !name) continue;
    if (catRaw !== 'STAR' && catRaw !== 'AVERAGE' && catRaw !== 'POOR') continue;
    smtMembers.push({
      id,
      name,
      target: parseNumber(cell(smtGrid, r, 2)),
      sales: parseNumber(cell(smtGrid, r, 3)),
      gap: parseNumber(cell(smtGrid, r, 4)),
      achPct: parsePercent(cell(smtGrid, r, 5)),
      category: catRaw as 'STAR' | 'AVERAGE' | 'POOR',
    });
  }

  let star = smtMembers.filter((m) => m.category === 'STAR').length;
  let average = smtMembers.filter((m) => m.category === 'AVERAGE').length;
  let poor = smtMembers.filter((m) => m.category === 'POOR').length;
  let smtTotal = smtMembers.length;

  if (smtTotal === 0) {
    // Fallback to YTD Y17:AA20
    average = parseNumber(cell(ytd, 16, 25));
    poor = parseNumber(cell(ytd, 17, 25));
    star = parseNumber(cell(ytd, 18, 25));
    smtTotal = parseNumber(cell(ytd, 19, 25)) || average + poor + star;
  }

  const smt: SmtSummary = {
    total: smtTotal,
    star,
    starPct: smtTotal > 0 ? (star / smtTotal) * 100 : 0,
    average,
    averagePct: smtTotal > 0 ? (average / smtTotal) * 100 : 0,
    poor,
    poorPct: smtTotal > 0 ? (poor / smtTotal) * 100 : 0,
    members: smtMembers.sort((a, b) => b.sales - a.sales),
  };

  // 7. Compute Total Growth Values
  const growthLyValue = totalLyComVal > 0 ? mtd - totalLyComVal : 0;
  const growthLmValue = totalLmComVal > 0 ? mtd - totalLmComVal : 0;

  // 8. Generate Auto Product & Commodity Summary + Data-Driven Action Plan
  const autoSummary = generateAutoSummary(commodities, products, {
    gapValue,
    shouldBeMtd,
    mtd,
    poorSmt: smt.poor,
    averageSmt: smt.average,
  });

  return {
    spreadsheetId: grids.spreadsheetId || DEFAULT_SPREADSHEET_ID,
    sourceMode: grids.sourceMode || 'live-sheet',
    fetchedAt: new Date().toISOString(),
    periodLabel: curLabelMaster || periodLabel,
    lyPeriodLabel: lyLabelMaster,
    lmPeriodLabel: lmLabelMaster,
    activeMonthName: activeMonthWord,
    standardPacePct,
    squareMeter,
    kpi: {
      target,
      shouldBeMtd,
      pctMtd,
      mtd,
      gapPct,
      gapValue,
      productivity,
      productivityShouldBe,
      growthLyPct: growthLyPctFromSheet,
      growthLyValue,
      growthLmPct: growthLmPctFromSheet,
      growthLmValue,
    },
    monthlyYtd,
    commodities,
    cmh,
    products,
    topByValue,
    topByQty,
    smt,
    autoSummary,
  };
}

export interface AutoSummaryContext {
  gapValue?: number;
  shouldBeMtd?: number;
  mtd?: number;
  poorSmt?: number;
  averageSmt?: number;
}

export function generateAutoSummary(
  commodities: CommodityMetric[],
  products: ProductPerformance[],
  ctx: AutoSummaryContext = {}
): AutoAnalysisSummary {
  const activeComs = commodities.filter(
    (c) => c.currentValue > 0 || c.lyValue > 0 || c.lmValue > 0
  );

  // Steepest minus growth commodity by LY (or by value drop)
  const negativeComs = activeComs
    .filter((c) => c.growthLyPct < 0 || c.growthLmPct < 0)
    .sort((a, b) => a.growthLyPct - b.growthLyPct);

  const worst = negativeComs[0] || null;
  const secondWorst = negativeComs[1] || null;

  // Products in worst commodity (or overall) with steepest drops from LY & LM
  const decliningPool = worst
    ? products.filter((p) => p.commodity === worst.code && (p.deltaLyValue < 0 || p.deltaLmValue < 0))
    : products.filter((p) => p.deltaLyValue < 0 || p.deltaLmValue < 0);

  const topDecliningProducts = [...decliningPool]
    .sort((a, b) => Math.min(a.deltaLyValue, a.deltaLmValue) - Math.min(b.deltaLyValue, b.deltaLmValue))
    .slice(0, 4);

  // Also grab steepest overall LM/LY SKU drop if worst commodity only had 1-2 items
  const overallDrops = [...products]
    .filter((p) => p.deltaLyValue < 0 || p.deltaLmValue < 0)
    .sort((a, b) => a.deltaLyValue - b.deltaLyValue)
    .slice(0, 4);

  const finalDeclines = topDecliningProducts.length >= 2 ? topDecliningProducts : overallDrops;

  const positiveCommodities = activeComs
    .filter((c) => c.growthLyPct > 0 || c.growthLmPct > 0)
    .sort((a, b) => Math.max(b.growthLyPct, b.growthLmPct) - Math.max(a.growthLyPct, a.growthLmPct));

  const topPositiveProducts = [...products]
    .filter((p) => p.currentValue > 0 && (p.deltaLyQty > 0 || p.deltaLmQty > 0 || p.currentQty >= 2))
    .sort((a, b) => b.currentValue - a.currentValue)
    .slice(0, 4);

  // Build concise, executive Bahasa Indonesia narrative
  const lines: string[] = [];
  if (worst) {
    lines.push(
      `• Penurunan minus growth tertinggi ada di komoditas ${worst.code} (${worst.name}): LY ${formatSignedPct(worst.growthLyPct)} (${formatIDR(worst.growthLyValue, true)} / ${worst.currentQty - worst.lyQty} pcs) dan LM ${formatSignedPct(worst.growthLmPct)} (${formatIDR(worst.growthLmValue, true)} / ${worst.currentQty - worst.lmQty} pcs).`
    );
  }
  if (finalDeclines.length > 0) {
    const dropDesc = finalDeclines
      .slice(0, 3)
      .map(
        (p) =>
          `${p.name} (${p.commodity}: skrg ${p.currentQty} pcs vs LY ${p.lyQty} pcs / LM ${p.lmQty} pcs, selisih ${formatIDR(p.deltaLyValue !== 0 ? p.deltaLyValue : p.deltaLmValue, true)})`
      )
      .join('; ');
    lines.push(`• Produk terdampak penurunan terbesar: ${dropDesc}.`);
  }
  if (positiveCommodities.length > 0) {
    const posDesc = positiveCommodities
      .map((c) => {
        const lyNote = c.growthLyPct > 0 ? `LY ${formatSignedPct(c.growthLyPct)}` : '';
        const lmNote = c.growthLmPct > 0 ? `LM ${formatSignedPct(c.growthLmPct)}` : '';
        const joined = [lyNote, lmNote].filter(Boolean).join(' · ');
        return `${c.code} ${c.name} (${joined}, ${c.currentQty} pcs / ${formatIDR(c.currentValue, true)})`;
      })
      .join('; ');
    lines.push(`• Highlight positif komoditas: ${posDesc}.`);
  }
  if (topPositiveProducts.length > 0) {
    const topPos = topPositiveProducts
      .slice(0, 3)
      .map((p) => `${p.name} (${p.currentQty} pcs · ${formatIDR(p.currentValue, true)})`)
      .join('; ');
    lines.push(`• Kontributor produk tertinggi berjalan: ${topPos}.`);
  }

  // Generate data-driven Action Plan #2
  const gapAbs = Math.abs(ctx.gapValue || 0);
  const gapPhrase =
    (ctx.gapValue || 0) < 0 && gapAbs > 0
      ? `kejar defisit pace ${formatIDR(gapAbs, true)}`
      : `pertahankan surplus pace penjualan`;

  const recoveryTargets = [worst, secondWorst]
    .filter((c): c is CommodityMetric => Boolean(c))
    .map((c) => `${c.code} ${c.name} (${formatSignedPct(c.growthLyPct, 1)} LY)`)
    .join(' & ');

  const smtNeeds =
    (ctx.poorSmt || 0) + (ctx.averageSmt || 0) > 0
      ? `coaching harian ${ctx.poorSmt || 0} SMT Poor & ${ctx.averageSmt || 0} SMT Average agar minimal closing 1 transaksi/hari`
      : `pendampingan harian seluruh SMT`;

  const positiveMomentum = positiveCommodities
    .slice(0, 2)
    .map((c) => `${c.code} (+${Math.max(c.growthLyPct, c.growthLmPct).toFixed(1)}%)`)
    .join(' & ');

  const recommendedActionPlan = [
    `Dibantu generate trafik & follow-up closing untuk ${gapPhrase}`,
    recoveryTargets ? `fokus recovery ${recoveryTargets} via bundling Sofa + CT/TV Stand` : '',
    smtNeeds,
    positiveMomentum ? `serta dorong momentum positif ${positiveMomentum} dengan promo Cabinet & Last Stock 15%.` : '',
  ]
    .filter(Boolean)
    .join(', ');

  return {
    worstCommodity: worst
      ? {
          code: worst.code,
          name: worst.name,
          growthLyPct: worst.growthLyPct,
          growthLmPct: worst.growthLmPct,
          deltaLyValue: worst.growthLyValue,
          deltaLyQty: worst.currentQty - worst.lyQty,
          deltaLmValue: worst.growthLmValue,
          deltaLmQty: worst.currentQty - worst.lmQty,
        }
      : null,
    topDecliningProducts: finalDeclines,
    positiveCommodities,
    topPositiveProducts,
    narrativeText: lines.join('\n'),
    recommendedActionPlan,
  };
}

export interface WhatsAppReportOverrides {
  recipients: string;
  monthLabel: string;
  smtTotalLabel: string;
  promos: string[];
  activities: string[];
  actionPlan2: string;
  closingNote: string;
}

export function buildWhatsAppMessage(
  data: SalesDashboardData,
  overrides: WhatsAppReportOverrides
): string {
  const getCom = (code: CommodityCode) =>
    data.commodities.find((c) => c.code === code) || {
      code,
      name: COMMODITY_NAMES[code],
      currentValue: 0,
      currentQty: 0,
      lyValue: 0,
      lyQty: 0,
      lmValue: 0,
      lmQty: 0,
      growthLyPct: 0,
      growthLyValue: 0,
      growthLmPct: 0,
      growthLmValue: 0,
      sharePct: 0,
    };

  const bb01 = getCom('BB01');
  const bb02 = getCom('BB02');
  const bb03 = getCom('BB03');
  const bb04 = getCom('BB04');
  const bb05 = getCom('BB05');

  const formatComLine = (c: CommodityMetric, mode: 'cur' | 'ly' | 'lm') => {
    const val = mode === 'cur' ? c.currentValue : mode === 'ly' ? c.lyValue : c.lmValue;
    const qty = mode === 'cur' ? c.currentQty : mode === 'ly' ? c.lyQty : c.lmQty;
    return `• ${c.code} ${c.name} : Rp ${formatPlainNumber(val)} (${qty} pcs)`;
  };

  const comCodesToShow: CommodityMetric[] =
    bb03.currentValue > 0 || bb03.lyValue > 0 || bb03.lmValue > 0
      ? [bb01, bb02, bb03, bb04, bb05]
      : [bb01, bb02, bb04, bb05];

  const achRatio = data.kpi.pctMtd.toFixed(2);
  const gapStr = formatSignedPct(data.kpi.gapPct);

  const lines = [
    `Assalamualaikum ${overrides.recipients}`,
    `Berikut pencapaian Dept Table & Cabinet ${overrides.monthLabel} mohon maaf belum capai Std🙏`,
    ``,
    `*TABLE & CABINET*`,
    `BB (TABEL & CABINET)`,
    `Target : Rp ${formatPlainNumber(data.kpi.target)}`,
    `Mtd dept : Rp ${formatPlainNumber(data.kpi.mtd)} (${achRatio}% · GAP ${gapStr} / Rp ${formatPlainNumber(data.kpi.gapValue)})`,
    `Growth LY : ${formatSignedPct(data.kpi.growthLyPct)}`,
    `Growth LM : ${formatSignedPct(data.kpi.growthLmPct)}`,
    ``,
    `*ANALISA*`,
    `*Commodity*`,
    `*Bulan Berjalan ${overrides.monthLabel}*`,
    ...comCodesToShow.map((c) => formatComLine(c, 'cur')),
    ``,
    `*Bulan LY ${data.lyPeriodLabel}*`,
    ...comCodesToShow.map((c) => formatComLine(c, 'ly')),
    ``,
    `*Bulan LM ${data.lmPeriodLabel}*`,
    ...comCodesToShow.map((c) => formatComLine(c, 'lm')),
    ``,
    `*Summary Product (Auto):*`,
    data.autoSummary.narrativeText || '• Data ringkasan produk sedang dimuat.',
    ``,
    `====`,
    `*PEOPLE*`,
    `Pencapaian ${overrides.smtTotalLabel} SMT :`,
    `• Poor : ${data.smt.poor} (${data.smt.poorPct.toFixed(1)}%)`,
    `• Average : ${data.smt.average} (${data.smt.averagePct.toFixed(1)}%)`,
    `• Star : ${data.smt.star} (${data.smt.starPct.toFixed(1)}%)`,
    ``,
    `*PROMO*`,
    ...overrides.promos.filter(Boolean).map((p) => `• ${p}`),
    ``,
    `*PLACE*`,
    `- Nilai Produktivity hanya Rp ${formatPlainNumber(data.kpi.productivity)} yang belum mencapai angka seharusnya standart perhari ini Rp ${formatPlainNumber(data.kpi.productivityShouldBe)} dari produktivity square (${data.squareMeter} m²) yang ada untuk mencapai std.`,
    ``,
    `*Activity yg sudah dilakukan*`,
    ...overrides.activities.filter(Boolean).map((a) => `- ${a}`),
    ``,
    `*Action plan*`,
    `1) Focus Selling 1 day 1 produk medium-high Value Produk.`,
    `2) ${overrides.actionPlan2}`,
    ``,
    `Bismillah ${data.activeMonthName} capai ke 100%. 🔥🔥`,
  ];

  return lines.join('\n');
}
