import { DEFAULT_SPREADSHEET_ID } from './sheetParser';

export function generateGasScript(spreadsheetId: string = DEFAULT_SPREADSHEET_ID): string {
  return `/**
 * ============================================================================
 * GOOGLE APPS SCRIPT (GAS) - CODE.GS
 * TABLE & CABINET SALES PULSE (WEB APP LANGSUNG DI GAS + JSON API)
 * ============================================================================
 * Spreadsheet ID : ${spreadsheetId}
 * Sheet Wajib    : "YTD ", "MASTER DATA ALL COM", "SMT"
 *
 * CARA DEPLOY LANGSUNG DI GOOGLE APPS SCRIPT:
 * 1. Buka Google Spreadsheet Anda -> Ekstensi -> Apps Script
 * 2. Di file Code.gs, hapus isi lama lalu tempel script ini & Simpan (Ctrl+S)
 * 3. Klik ikon "+" di sebelah Files -> pilih HTML -> beri nama persis: Index
 * 4. Hapus isi default Index.html, tempel script Index.html dari aplikasi ini, lalu Simpan
 * 5. Klik "Deploy" -> "New deployment" -> Jenis: "Web app"
 * 6. Execute as: "Me" | Who has access: "Anyone" (atau "Anyone with Google account")
 * 7. Klik Deploy, salin URL Web App (/exec), lalu buka langsung di browser/HP Anda!
 * ============================================================================
 */

const SPREADSHEET_ID = "${spreadsheetId}";

function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};

  // Mode API JSON (jika dipanggil dengan ?mode=api atau ?action=raw)
  if (params.mode === "api" || params.action === "raw") {
    try {
      if (params.action === "raw") {
        var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
        return jsonResponse_({
          status: "ok",
          spreadsheetId: SPREADSHEET_ID,
          grids: {
            ytd: readSafeGrid_(ss, ["YTD ", "YTD"]),
            master: readSafeGrid_(ss, ["MASTER DATA ALL COM"]),
            smt: readSafeGrid_(ss, ["SMT"])
          }
        });
      }
      return jsonResponse_(getDashboardData());
    } catch (err) {
      return jsonResponse_({
        status: "error",
        message: err && err.message ? err.message : String(err)
      });
    }
  }

  // Mode Aplikasi Web Mobile-First (Langsung di GAS)
  return HtmlService.createHtmlOutputFromFile("Index")
    .setTitle("Table & Cabinet Sales Pulse")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag("viewport", "width=device-width, initial-scale=1, viewport-fit=cover");
}

/**
 * Dipanggil langsung oleh Index.html via google.script.run.getDashboardData()
 * PENTING: Semua objek Date dikonversi ke string agar aman diserialisasi oleh GAS.
 */
function getDashboardData() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var ytd = readSafeGrid_(ss, ["YTD ", "YTD"]);
  var master = readSafeGrid_(ss, ["MASTER DATA ALL COM"]);
  var smt = readSafeGrid_(ss, ["SMT"]);

  var ytdDisplay = readDisplayGrid_(ss, ["YTD ", "YTD"]);
  var masterDisplay = readDisplayGrid_(ss, ["MASTER DATA ALL COM"]);

  var periodLabel = cleanStr_(cell_(ytdDisplay, 1, 19)) || "November 2026";
  var activeMonth = periodLabel.split(" ")[0] || "November";

  var monthlyYtd = [];
  for (var r = 5; r <= 16; r++) {
    var bln = cleanStr_(cell_(ytdDisplay, r, 0));
    if (!bln || bln.toLowerCase() === "total") continue;
    monthlyYtd.push({
      month: bln,
      monthIndex: r - 5,
      target2026: num_(cell_(ytd, r, 1)),
      actual2026: num_(cell_(ytd, r, 2)),
      ach2026Pct: pct_(cell_(ytd, r, 3)),
      target2025: num_(cell_(ytd, r, 4)),
      actual2025: num_(cell_(ytd, r, 5)),
      ach2025Pct: pct_(cell_(ytd, r, 6)),
      target2024: num_(cell_(ytd, r, 8)),
      actual2024: num_(cell_(ytd, r, 9)),
      ach2024Pct: pct_(cell_(ytd, r, 10)),
      squareMeter: num_(cell_(ytd, r, 11)) || 239,
      productivity: num_(cell_(ytd, r, 12))
    });
  }

  var matchedMonth = null;
  for (var m = 0; m < monthlyYtd.length; m++) {
    if (monthlyYtd[m].month.toLowerCase() === activeMonth.toLowerCase()) {
      matchedMonth = monthlyYtd[m];
      break;
    }
  }
  if (!matchedMonth && monthlyYtd.length > 0) {
    matchedMonth = monthlyYtd[monthlyYtd.length - 1];
  }

  var target = matchedMonth ? matchedMonth.target2026 : 0;
  var squareMeter = matchedMonth ? matchedMonth.squareMeter : 239;
  var standardPacePct = pct_(cell_(ytd, 0, 17)) || 50;
  var shouldBeMtd = num_(cell_(ytd, 1, 15));
  var pctMtd = pct_(cell_(ytd, 2, 15));
  var mtd = num_(cell_(ytd, 3, 15)) || (matchedMonth ? matchedMonth.actual2026 : 0);
  var gapPct = pct_(cell_(ytd, 4, 15));
  var gapValue = num_(cell_(ytd, 5, 15));
  var productivity = num_(cell_(ytd, 6, 15));
  var productivityShouldBe = num_(cell_(ytd, 7, 15));
  var growthLyPct = pct_(cell_(ytd, 8, 15));
  var growthLmPct = pct_(cell_(ytd, 9, 15));

  var curPeriodLabel = cleanStr_(cell_(masterDisplay, 0, 8)) || periodLabel;
  var lyPeriodLabel = cleanStr_(cell_(masterDisplay, 0, 9)) || "November 2025";
  var lmPeriodLabel = cleanStr_(cell_(masterDisplay, 0, 18)) || "Oktober 2026";

  return {
    status: "ok",
    spreadsheetId: SPREADSHEET_ID,
    generatedAt: new Date().toISOString(),
    periodLabel: curPeriodLabel,
    lyPeriodLabel: lyPeriodLabel,
    lmPeriodLabel: lmPeriodLabel,
    activeMonthName: activeMonth,
    standardPacePct: standardPacePct,
    squareMeter: squareMeter,
    kpi: {
      target: target,
      shouldBeMtd: shouldBeMtd,
      pctMtd: pctMtd,
      mtd: mtd,
      gapPct: gapPct,
      gapValue: gapValue,
      productivity: productivity,
      productivityShouldBe: productivityShouldBe,
      growthLyPct: growthLyPct,
      growthLmPct: growthLmPct
    },
    monthlyYtd: monthlyYtd,
    grids: {
      ytd: ytd,
      master: master,
      smt: smt
    }
  };
}

function readSafeGrid_(ss, candidateNames) {
  var sh = findSheet_(ss, candidateNames);
  if (!sh) return [];
  var values = sh.getDataRange().getValues();
  var tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone();
  for (var r = 0; r < values.length; r++) {
    for (var c = 0; c < values[r].length; c++) {
      var v = values[r][c];
      if (v instanceof Date) {
        values[r][c] = Utilities.formatDate(v, tz, "MMMM yyyy");
      }
    }
  }
  return values;
}

function readDisplayGrid_(ss, candidateNames) {
  var sh = findSheet_(ss, candidateNames);
  if (!sh) return [];
  return sh.getDataRange().getDisplayValues();
}

function findSheet_(ss, candidateNames) {
  for (var i = 0; i < candidateNames.length; i++) {
    var sh = ss.getSheetByName(candidateNames[i]);
    if (sh) return sh;
  }
  return null;
}

function cell_(grid, r, c) {
  return (grid && grid[r] && grid[r][c] !== undefined) ? grid[r][c] : null;
}

function cleanStr_(v) {
  return (v === null || v === undefined) ? "" : String(v).trim();
}

function num_(v) {
  if (typeof v === "number") return isNaN(v) ? 0 : v;
  if (v === null || v === undefined || v === "") return 0;
  var s = String(v).trim();
  if (s === "#N/A" || s === "#DIV/0!" || s === "-") return 0;
  var neg = false;
  if (s.charAt(0) === "(" && s.charAt(s.length - 1) === ")") {
    neg = true;
    s = s.slice(1, -1);
  }
  if (s.charAt(0) === "-") {
    neg = true;
    s = s.slice(1);
  }
  s = s.replace(/[%\\s]/g, "");
  if (s.indexOf(",") !== -1 && s.indexOf(".") !== -1) {
    s = s.replace(/,/g, "");
  } else if (s.indexOf(",") !== -1) {
    var parts = s.split(",");
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      s = s.replace(/,/g, "");
    } else {
      s = s.replace(",", ".");
    }
  }
  var n = parseFloat(s);
  if (isNaN(n)) return 0;
  return neg ? -n : n;
}

function pct_(v) {
  if (typeof v === "number") {
    return Math.abs(v) <= 5 ? v * 100 : v;
  }
  var s = cleanStr_(v);
  var n = num_(s);
  if (s && s.indexOf("%") === -1 && Math.abs(n) <= 5 && n !== 0) {
    return n * 100;
  }
  return n;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
`;
}

export function generateGasHtml(): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Table &amp; Cabinet Sales Pulse</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
            sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
            mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace']
          }
        }
      }
    };
  </script>
  <style>
    body { font-family: 'DM Sans', system-ui, sans-serif; }
    h1, h2, h3, .font-display { font-family: 'Bricolage Grotesque', system-ui, sans-serif; }
    .tabular-nums { font-variant-numeric: tabular-nums; }
    .pb-safe { padding-bottom: env(safe-area-inset-bottom, 0px); }
    .brutal-card { border: 2px solid #0a0a0a; box-shadow: 4px 4px 0px 0px #0a0a0a; }
    .dark .brutal-card { border: 2px solid #e5e5e5; box-shadow: 4px 4px 0px 0px #B9FF66; }
    .brutal-btn { border: 2px solid #0a0a0a; box-shadow: 3px 3px 0px 0px #0a0a0a; transition: transform 140ms ease, box-shadow 140ms ease; }
    .dark .brutal-btn { border: 2px solid #e5e5e5; box-shadow: 3px 3px 0px 0px #e5e5e5; }
    .brutal-btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0px 0px #0a0a0a; }
    ::-webkit-scrollbar { height: 6px; width: 6px; }
    ::-webkit-scrollbar-thumb { background: #0a0a0a; border-radius: 9999px; }
  </style>
</head>
<body class="bg-[#F4F1EA] text-neutral-950 dark:bg-[#121212] dark:text-neutral-100 antialiased min-h-screen flex flex-col">

  <!-- Top Navigation -->
  <header class="sticky top-0 z-30 bg-[#F4F1EA] dark:bg-[#121212] border-b-2 border-neutral-950 dark:border-neutral-200">
    <!-- Desktop 3-Zone Header -->
    <div class="hidden lg:flex max-w-7xl mx-auto px-6 h-16 items-center justify-between gap-8">
      <button onclick="switchTab('overview')" class="inline-flex items-center gap-2.5 text-lg font-extrabold font-display tracking-tight whitespace-nowrap shrink-0 cursor-pointer">
        <span class="w-9 h-9 rounded-lg border-2 border-neutral-950 dark:border-neutral-200 bg-white dark:bg-neutral-900 shadow-[2px_2px_0px_0px_#0a0a0a] flex items-center justify-center">
          <svg viewBox="0 0 32 32" fill="none" class="w-6 h-6"><rect x="15" y="4" width="13" height="22" rx="1.5" fill="#B9FF66" stroke="currentColor" stroke-width="2.2"/><line x1="21.5" y1="4" x2="21.5" y2="26" stroke="currentColor" stroke-width="2"/><rect x="3" y="16" width="16" height="4" rx="1" fill="#fff" stroke="currentColor" stroke-width="2.2"/><line x1="6" y1="20" x2="6" y2="29" stroke="currentColor" stroke-width="2.2"/><line x1="16" y1="20" x2="16" y2="29" stroke="currentColor" stroke-width="2.2"/></svg>
        </span>
        <span>Table &amp; Cabinet</span>
      </button>
      <nav class="flex items-center gap-7">
        <button onclick="switchTab('overview')" id="dnav-overview" class="nav-link relative py-2 text-sm font-bold text-neutral-950 dark:text-[#B9FF66] whitespace-nowrap cursor-pointer">Ringkasan</button>
        <button onclick="switchTab('commodity')" id="dnav-commodity" class="nav-link relative py-2 text-sm font-bold text-neutral-600 dark:text-neutral-400 whitespace-nowrap cursor-pointer">Komoditas</button>
        <button onclick="switchTab('whatsapp')" id="dnav-whatsapp" class="nav-link relative py-2 text-sm font-bold text-neutral-600 dark:text-neutral-400 whitespace-nowrap cursor-pointer">Laporan WA</button>
      </nav>
      <div class="flex items-center gap-2 shrink-0">
        <button onclick="loadData()" id="btn-sync-desktop" class="brutal-btn inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#B9FF66] text-neutral-950 text-xs font-extrabold whitespace-nowrap cursor-pointer">
          <span id="sync-label-desktop">Sync Data</span>
        </button>
      </div>
    </div>

    <!-- Mobile Top Bar (48px) -->
    <div class="flex lg:hidden h-12 px-4 items-center justify-between gap-3">
      <div class="inline-flex items-center gap-2 min-w-0">
        <span class="w-7 h-7 rounded-md border-2 border-neutral-950 dark:border-neutral-200 bg-white dark:bg-neutral-900 flex items-center justify-center shrink-0">
          <svg viewBox="0 0 32 32" fill="none" class="w-5 h-5"><rect x="15" y="4" width="13" height="22" rx="1.5" fill="#B9FF66" stroke="currentColor" stroke-width="2.2"/><rect x="3" y="16" width="16" height="4" rx="1" fill="#fff" stroke="currentColor" stroke-width="2.2"/><line x1="6" y1="20" x2="6" y2="29" stroke="currentColor" stroke-width="2.2"/><line x1="16" y1="20" x2="16" y2="29" stroke="currentColor" stroke-width="2.2"/></svg>
        </span>
        <span class="text-sm font-extrabold font-display tracking-tight truncate">Table &amp; Cabinet</span>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button onclick="toggleTheme()" aria-label="Ganti tema" class="min-h-[40px] px-2.5 flex items-center justify-center rounded-lg border-2 border-neutral-950 dark:border-neutral-200 bg-white dark:bg-neutral-900 text-xs font-bold">
          <span id="theme-icon-mobile">Gelap</span>
        </button>
        <button onclick="loadData()" aria-label="Refresh data" class="min-h-[40px] px-3 flex items-center justify-center rounded-lg border-2 border-neutral-950 dark:border-neutral-200 bg-[#B9FF66] text-neutral-950 text-xs font-extrabold">
          Sync
        </button>
      </div>
    </div>
  </header>

  <!-- Main Content -->
  <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-12">
    <div id="loading-box" class="space-y-5 animate-pulse">
      <div class="h-8 w-64 bg-neutral-300 dark:bg-neutral-800 rounded-lg border-2 border-neutral-950 dark:border-neutral-700"></div>
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-7 h-64 bg-white dark:bg-[#1A1A1A] border-2 border-neutral-950 dark:border-neutral-700 rounded-xl"></div>
        <div class="lg:col-span-5 h-64 bg-white dark:bg-[#1A1A1A] border-2 border-neutral-950 dark:border-neutral-700 rounded-xl"></div>
      </div>
      <div class="h-56 bg-white dark:bg-[#1A1A1A] border-2 border-neutral-950 dark:border-neutral-700 rounded-xl"></div>
    </div>

    <div id="error-box" class="hidden mb-5 p-4 rounded-xl bg-[#FF6B6B]/25 dark:bg-rose-950/50 border-2 border-neutral-950 dark:border-rose-400 text-sm font-bold flex items-center justify-between gap-3">
      <span id="error-text">Gagal memuat data.</span>
      <button onclick="loadData()" class="brutal-btn px-3 py-1.5 rounded-lg bg-[#FFE600] text-neutral-950 text-xs font-extrabold cursor-pointer">Coba Lagi</button>
    </div>

    <!-- TAB 1: RINGKASAN -->
    <section id="tab-overview" class="hidden space-y-6"></section>

    <!-- TAB 2: KOMODITAS -->
    <section id="tab-commodity" class="hidden space-y-6"></section>

    <!-- TAB 3: LAPORAN WA -->
    <section id="tab-whatsapp" class="hidden space-y-6"></section>
  </main>

  <!-- Mobile Fixed Bottom Tab Bar (56px) -->
  <nav class="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F4F1EA] dark:bg-[#121212] border-t-2 border-neutral-950 dark:border-neutral-200 pb-safe">
    <div class="grid grid-cols-3 h-14 items-center px-1.5 gap-1">
      <button onclick="switchTab('overview')" id="mnav-overview" class="min-h-[44px] rounded-lg flex flex-col items-center justify-center gap-0.5 bg-[#B9FF66] text-neutral-950 border-2 border-neutral-950 shadow-[2px_2px_0px_0px_#0a0a0a]">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>
        <span class="text-[10px] font-extrabold">Ringkasan</span>
      </button>
      <button onclick="switchTab('commodity')" id="mnav-commodity" class="min-h-[44px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-neutral-700 dark:text-neutral-300 border-2 border-transparent">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
        <span class="text-[10px] font-semibold">Komoditas</span>
      </button>
      <button onclick="switchTab('whatsapp')" id="mnav-whatsapp" class="min-h-[44px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-neutral-700 dark:text-neutral-300 border-2 border-transparent">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        <span class="text-[10px] font-semibold">Laporan WA</span>
      </button>
    </div>
  </nav>

  <script>
    const COM_NAMES = {
      BB01: 'TV & Media Storage',
      BB02: 'Occasional Tables',
      BB03: 'Dining & Accent Tables',
      BB04: 'Open Shelving',
      BB05: 'Storage Cabinet'
    };
    const ALL_BB = ['BB01', 'BB02', 'BB03', 'BB04', 'BB05'];
    const ALL_CMH = ['CORE', 'MEDIUM', 'HIGH'];

    let state = {
      tab: 'overview',
      dark: localStorage.getItem('tc_gas_dark') === '1',
      data: null,
      selectedMonthIndex: 10,
      showSmtList: false,
      smtFilter: 'ALL',
      periodView: 'compare',
      selectedCommodity: 'ALL',
      selectedCmh: 'ALL',
      topSortMode: 'value',
      searchQuery: '',
      waOverrides: {
        recipients: 'Pak Reygi, Pak Ipay, Pak Bayu',
        monthLabel: 'November 2026',
        smtTotalLabel: '32',
        promosText: [
          'Promo 30% Cabinet Selected',
          'Extra Disc 30% CT Medium-High bundling Sofa Brand Living',
          'BOGO Series Cabinet Display',
          'ADDED 15% LAST STOCK'
        ].join('\\n'),
        activitiesText: [
          'Tools Bundling Sofa brand X CT',
          'STR produk baru',
          'LSM Produk DS 3-6 bulan'
        ].join('\\n'),
        actionPlan2: ''
      }
    };

    if (state.dark) document.documentElement.classList.add('dark');

    function toggleTheme() {
      state.dark = !state.dark;
      document.documentElement.classList.toggle('dark', state.dark);
      localStorage.setItem('tc_gas_dark', state.dark ? '1' : '0');
      const mobileIcon = document.getElementById('theme-icon-mobile');
      if (mobileIcon) mobileIcon.textContent = state.dark ? 'Terang' : 'Gelap';
      renderAll();
    }

    function logoSvg(cls) {
      return '<svg viewBox="0 0 32 32" fill="none" class="' + (cls || 'w-5 h-5') + '"><rect x="15" y="4" width="13" height="22" rx="1.5" fill="#B9FF66" stroke="currentColor" stroke-width="2.2"/><line x1="21.5" y1="4" x2="21.5" y2="26" stroke="currentColor" stroke-width="2"/><line x1="18.5" y1="13" x2="18.5" y2="17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="24.5" y1="13" x2="24.5" y2="17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="3" y="16" width="16" height="4" rx="1" fill="#fff" stroke="currentColor" stroke-width="2.2"/><line x1="6" y1="20" x2="6" y2="29" stroke="currentColor" stroke-width="2.2"/><line x1="16" y1="20" x2="16" y2="29" stroke="currentColor" stroke-width="2.2"/></svg>';
    }

    function comIcon(code) {
      if (code === 'BB01') {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5"><rect x="6" y="3" width="12" height="7" rx="1"/><line x1="12" y1="10" x2="12" y2="13"/><rect x="2" y="13" width="20" height="6" rx="1"/><line x1="9" y1="13" x2="9" y2="19"/><line x1="15" y1="13" x2="15" y2="19"/><line x1="5" y1="19" x2="5" y2="21.5" stroke-linecap="round"/><line x1="19" y1="19" x2="19" y2="21.5" stroke-linecap="round"/></svg>';
      }
      if (code === 'BB02') {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5"><rect x="3" y="8" width="18" height="3.5" rx="1"/><line x1="6" y1="11.5" x2="5" y2="20" stroke-linecap="round"/><line x1="18" y1="11.5" x2="19" y2="20" stroke-linecap="round"/><line x1="6" y1="16" x2="18" y2="16"/></svg>';
      }
      if (code === 'BB03') {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5"><rect x="2" y="7" width="20" height="3" rx="1"/><line x1="5" y1="10" x2="5" y2="20" stroke-linecap="round"/><line x1="19" y1="10" x2="19" y2="20" stroke-linecap="round"/><line x1="12" y1="10" x2="12" y2="17" stroke-linecap="round"/></svg>';
      }
      if (code === 'BB04') {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5"><rect x="4" y="3" width="16" height="18" rx="1"/><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="11" y1="3" x2="11" y2="9"/><line x1="14" y1="9" x2="14" y2="15"/></svg>';
      }
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-5 h-5"><rect x="4" y="3" width="16" height="16" rx="1"/><line x1="12" y1="3" x2="12" y2="19"/><line x1="9.5" y1="10" x2="9.5" y2="13" stroke-linecap="round"/><line x1="14.5" y1="10" x2="14.5" y2="13" stroke-linecap="round"/><line x1="6.5" y1="19" x2="6.5" y2="21.5" stroke-linecap="round"/><line x1="17.5" y1="19" x2="17.5" y2="21.5" stroke-linecap="round"/></svg>';
    }

    function switchTab(tab) {
      state.tab = tab;
      ['overview', 'commodity', 'whatsapp'].forEach(t => {
        document.getElementById('tab-' + t).classList.toggle('hidden', t !== tab);
        const dn = document.getElementById('dnav-' + t);
        const mn = document.getElementById('mnav-' + t);
        if (dn) {
          dn.className = 'nav-link relative py-2 px-3 rounded-lg text-sm whitespace-nowrap cursor-pointer border-2 transition-all ' +
            (t === tab
              ? 'bg-[#B9FF66] text-neutral-950 font-extrabold border-neutral-950 shadow-[2px_2px_0px_0px_#0a0a0a]'
              : 'font-bold text-neutral-700 dark:text-neutral-300 border-transparent hover:border-neutral-950 dark:hover:border-neutral-300');
        }
        if (mn) {
          mn.className = 'min-h-[44px] rounded-lg flex flex-col items-center justify-center gap-0.5 border-2 ' +
            (t === tab
              ? 'bg-[#B9FF66] text-neutral-950 font-extrabold border-neutral-950 shadow-[2px_2px_0px_0px_#0a0a0a]'
              : 'text-neutral-700 dark:text-neutral-300 font-semibold border-transparent');
        }
      });
    }

    function num(v) {
      if (typeof v === 'number') return isFinite(v) ? v : 0;
      if (v === null || v === undefined || v === '') return 0;
      let s = String(v).trim();
      if (!s || s === '#N/A' || s === '#DIV/0!' || s === '-') return 0;
      let neg = false;
      if (s.startsWith('(') && s.endsWith(')')) { neg = true; s = s.slice(1, -1); }
      if (s.startsWith('-')) { neg = true; s = s.slice(1); }
      s = s.replace(/[%\\s]/g, '');
      if (s.includes(',') && s.includes('.')) s = s.replace(/,/g, '');
      else if (s.includes(',')) {
        const p = s.split(',');
        s = (p.length > 2 || (p.length === 2 && p[1].length === 3)) ? s.replace(/,/g, '') : s.replace(',', '.');
      }
      const n = parseFloat(s);
      return isFinite(n) ? (neg ? -n : n) : 0;
    }

    function pct(v) {
      if (typeof v === 'number') return Math.abs(v) <= 5 ? v * 100 : v;
      const s = String(v || '').trim();
      const n = num(s);
      if (s && !s.includes('%') && Math.abs(n) <= 5 && n !== 0) return n * 100;
      return n;
    }

    function formatIDR(val, compact) {
      const abs = Math.abs(val || 0);
      const sign = val < 0 ? '-' : '';
      if (compact) {
        if (abs >= 1e9) return sign + 'Rp ' + (abs / 1e9).toFixed(2) + ' M';
        if (abs >= 1e6) return sign + 'Rp ' + (abs / 1e6).toFixed(1) + ' Jt';
        if (abs >= 1e3) return sign + 'Rp ' + (abs / 1e3).toFixed(0) + ' Rb';
      }
      return sign + 'Rp ' + Math.round(abs).toLocaleString('id-ID');
    }

    function formatPlain(val) {
      const abs = Math.abs(Math.round(val || 0)).toLocaleString('id-ID');
      return val < 0 ? '-' + abs : abs;
    }

    function formatSignedPct(val, dec = 2) {
      const f = Math.abs(val || 0).toFixed(dec);
      if (val > 0) return '+' + f + '%';
      if (val < 0) return '-' + f + '%';
      return '0.00%';
    }

    function esc(s) {
      return String(s || '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
    }

    function parsePayload(raw) {
      const master = (raw.grids && raw.grids.master) || [];
      const ytd = (raw.grids && raw.grids.ytd) || [];
      const smtGrid = (raw.grids && raw.grids.smt) || [];

      const comTotals = {};
      ALL_BB.forEach(c => comTotals[c] = { curVal:0, curQty:0, lyVal:0, lyQty:0, lmVal:0, lmQty:0, desc: COM_NAMES[c] });
      const cmhTotals = {};
      ALL_CMH.forEach(t => cmhTotals[t] = { curVal:0, curQty:0, lyVal:0, lyQty:0, lmVal:0, lmQty:0 });

      const skuMap = new Map();
      const upsert = (sku, name, code, desc, cmhRaw, period, qty, val) => {
        const key = sku || name;
        if (!key) return;
        let item = skuMap.get(key);
        if (!item) {
          item = { sku: sku || '-', name: name || sku, commodity: code, commodityName: desc || COM_NAMES[code], cmh: cmhRaw || 'CORE', currentQty:0, currentValue:0, lyQty:0, lyValue:0, lmQty:0, lmValue:0 };
          skuMap.set(key, item);
        }
        if (period === 'cur') { item.currentQty += qty; item.currentValue += val; if (cmhRaw && cmhRaw !== '#N/A') item.cmh = cmhRaw; }
        else if (period === 'ly') { item.lyQty += qty; item.lyValue += val; }
        else { item.lmQty += qty; item.lmValue += val; }
      };

      const normBB = v => {
        const c = String(v || '').trim().toUpperCase();
        return ALL_BB.includes(c) ? c : null;
      };
      const normCMH = v => {
        const t = String(v || '').trim().toUpperCase();
        return ALL_CMH.includes(t) ? t : null;
      };

      for (let r = 1; r < master.length; r++) {
        const row = master[r];
        if (!row) continue;
        const cCode = normBB(row[4]);
        if (cCode) {
          const q = num(row[2]), v = num(row[3]), d = String(row[5] || '').trim() || COM_NAMES[cCode], cmh = normCMH(row[6]);
          comTotals[cCode].curVal += v; comTotals[cCode].curQty += q; comTotals[cCode].desc = d;
          if (cmh) { cmhTotals[cmh].curVal += v; cmhTotals[cmh].curQty += q; }
          upsert(String(row[0]||'').trim(), String(row[1]||'').trim(), cCode, d, String(row[6]||'').trim(), 'cur', q, v);
        }
        const lyCode = normBB(row[14]);
        if (lyCode) {
          const q = num(row[12]), v = num(row[13]), d = String(row[15] || '').trim() || COM_NAMES[lyCode], cmh = normCMH(row[16]);
          comTotals[lyCode].lyVal += v; comTotals[lyCode].lyQty += q;
          if (cmh) { cmhTotals[cmh].lyVal += v; cmhTotals[cmh].lyQty += q; }
          upsert(String(row[10]||'').trim(), String(row[11]||'').trim(), lyCode, d, String(row[16]||'').trim(), 'ly', q, v);
        }
        const lmCode = normBB(row[23]);
        if (lmCode) {
          const q = num(row[21]), v = num(row[22]), d = String(row[24] || '').trim() || COM_NAMES[lmCode], cmh = normCMH(row[25]);
          comTotals[lmCode].lmVal += v; comTotals[lmCode].lmQty += q;
          if (cmh) { cmhTotals[cmh].lmVal += v; cmhTotals[cmh].lmQty += q; }
          upsert(String(row[19]||'').trim(), String(row[20]||'').trim(), lmCode, d, String(row[25]||'').trim(), 'lm', q, v);
        }
      }

      const totalCurCom = ALL_BB.reduce((s, c) => s + comTotals[c].curVal, 0);
      const totalLyCom = ALL_BB.reduce((s, c) => s + comTotals[c].lyVal, 0);
      const totalLmCom = ALL_BB.reduce((s, c) => s + comTotals[c].lmVal, 0);

      const commodities = ALL_BB.map(code => {
        const d = comTotals[code];
        return {
          code, name: d.desc,
          currentValue: d.curVal, currentQty: d.curQty,
          lyValue: d.lyVal, lyQty: d.lyQty,
          lmValue: d.lmVal, lmQty: d.lmQty,
          growthLyPct: d.lyVal > 0 ? ((d.curVal - d.lyVal) / d.lyVal) * 100 : (d.curVal > 0 ? 100 : 0),
          growthLyValue: d.curVal - d.lyVal,
          growthLmPct: d.lmVal > 0 ? ((d.curVal - d.lmVal) / d.lmVal) * 100 : (d.curVal > 0 ? 100 : 0),
          growthLmValue: d.curVal - d.lmVal,
          sharePct: totalCurCom > 0 ? (d.curVal / totalCurCom) * 100 : 0
        };
      });

      const cmh = ALL_CMH.map(tier => {
        const d = cmhTotals[tier];
        return {
          tier, currentValue: d.curVal, currentQty: d.curQty,
          lyValue: d.lyVal, lyQty: d.lyQty, lmValue: d.lmVal, lmQty: d.lmQty,
          growthLyPct: d.lyVal > 0 ? ((d.curVal - d.lyVal) / d.lyVal) * 100 : 0,
          growthLmPct: d.lmVal > 0 ? ((d.curVal - d.lmVal) / d.lmVal) * 100 : 0,
          sharePct: totalCurCom > 0 ? (d.curVal / totalCurCom) * 100 : 0
        };
      });

      const products = Array.from(skuMap.values()).map(p => ({
        ...p,
        deltaLyValue: p.currentValue - p.lyValue,
        deltaLyQty: p.currentQty - p.lyQty,
        deltaLmValue: p.currentValue - p.lmValue,
        deltaLmQty: p.currentQty - p.lmQty
      }));

      // SMT parsing
      const smtMembers = [];
      for (let r = 1; r < smtGrid.length; r++) {
        const row = smtGrid[r];
        if (!row) continue;
        const id = String(row[0] || '').trim();
        const name = String(row[1] || '').trim();
        const cat = String(row[6] || '').trim().toUpperCase();
        if (!id || !name || !['STAR','AVERAGE','POOR'].includes(cat)) continue;
        smtMembers.push({ id, name, target: num(row[2]), sales: num(row[3]), gap: num(row[4]), achPct: pct(row[5]), category: cat });
      }
      let star = smtMembers.filter(m => m.category === 'STAR').length;
      let average = smtMembers.filter(m => m.category === 'AVERAGE').length;
      let poor = smtMembers.filter(m => m.category === 'POOR').length;
      let smtTotal = smtMembers.length;
      if (smtTotal === 0 && ytd.length > 19) {
        average = num(ytd[16][25]); poor = num(ytd[17][25]); star = num(ytd[18][25]);
        smtTotal = num(ytd[19][25]) || (average + poor + star);
      }

      // Auto-summary & Action Plan #2
      const activeComs = commodities.filter(c => c.currentValue > 0 || c.lyValue > 0 || c.lmValue > 0);
      const negComs = activeComs.filter(c => c.growthLyPct < 0 || c.growthLmPct < 0).sort((a,b) => a.growthLyPct - b.growthLyPct);
      const worst = negComs[0] || null;
      const secondWorst = negComs[1] || null;
      const posComs = activeComs.filter(c => c.growthLyPct > 0 || c.growthLmPct > 0).sort((a,b) => Math.max(b.growthLyPct,b.growthLmPct) - Math.max(a.growthLyPct,a.growthLmPct));

      const declPool = worst ? products.filter(p => p.commodity === worst.code && (p.deltaLyValue < 0 || p.deltaLmValue < 0)) : products.filter(p => p.deltaLyValue < 0 || p.deltaLmValue < 0);
      const topDeclines = declPool.sort((a,b) => Math.min(a.deltaLyValue, a.deltaLmValue) - Math.min(b.deltaLyValue, b.deltaLmValue)).slice(0, 3);
      const topPosProds = products.filter(p => p.currentValue > 0).sort((a,b) => b.currentValue - a.currentValue).slice(0, 3);

      const lines = [];
      if (worst) {
        lines.push('• Penurunan minus growth tertinggi ada di komoditas ' + worst.code + ' (' + worst.name + '): LY ' + formatSignedPct(worst.growthLyPct) + ' (' + formatIDR(worst.growthLyValue, true) + ' / ' + (worst.currentQty - worst.lyQty) + ' pcs) dan LM ' + formatSignedPct(worst.growthLmPct) + ' (' + formatIDR(worst.growthLmValue, true) + ' / ' + (worst.currentQty - worst.lmQty) + ' pcs).');
      }
      if (topDeclines.length) {
        lines.push('• Produk terdampak penurunan terbesar: ' + topDeclines.map(p => p.name + ' (' + p.commodity + ': skrg ' + p.currentQty + ' pcs vs LY ' + p.lyQty + ' pcs / LM ' + p.lmQty + ' pcs)').join('; ') + '.');
      }
      if (posComs.length) {
        lines.push('• Highlight positif komoditas: ' + posComs.map(c => c.code + ' ' + c.name + ' (LY ' + formatSignedPct(c.growthLyPct) + ' · LM ' + formatSignedPct(c.growthLmPct) + ', ' + c.currentQty + ' pcs)').join('; ') + '.');
      }
      if (topPosProds.length) {
        lines.push('• Kontributor produk tertinggi berjalan: ' + topPosProds.map(p => p.name + ' (' + p.currentQty + ' pcs · ' + formatIDR(p.currentValue, true) + ')').join('; ') + '.');
      }

      const gapAbs = Math.abs(raw.kpi.gapValue || 0);
      const gapPhrase = (raw.kpi.gapValue || 0) < 0 && gapAbs > 0 ? 'kejar defisit pace ' + formatIDR(gapAbs, true) : 'pertahankan surplus pace penjualan';
      const recTargets = [worst, secondWorst].filter(Boolean).map(c => c.code + ' ' + c.name + ' (' + formatSignedPct(c.growthLyPct, 1) + ' LY)').join(' & ');
      const posMom = posComs.slice(0, 2).map(c => c.code + ' (+' + Math.max(c.growthLyPct, c.growthLmPct).toFixed(1) + '%)').join(' & ');
      const recommendedActionPlan = [
        'Dibantu generate trafik & follow-up closing untuk ' + gapPhrase,
        recTargets ? 'fokus recovery ' + recTargets + ' via bundling Sofa + CT/TV Stand' : '',
        'coaching harian ' + poor + ' SMT Poor & ' + average + ' SMT Average agar minimal closing 1 transaksi/hari',
        posMom ? 'serta dorong momentum positif ' + posMom + ' dengan promo Cabinet & Last Stock 15%.' : ''
      ].filter(Boolean).join(', ');

      return {
        ...raw,
        kpi: {
          ...raw.kpi,
          growthLyValue: totalLyCom > 0 ? raw.kpi.mtd - totalLyCom : 0,
          growthLmValue: totalLmCom > 0 ? raw.kpi.mtd - totalLmCom : 0
        },
        commodities,
        cmh,
        products,
        smt: {
          total: smtTotal, star, starPct: smtTotal > 0 ? (star/smtTotal)*100 : 0,
          average, averagePct: smtTotal > 0 ? (average/smtTotal)*100 : 0,
          poor, poorPct: smtTotal > 0 ? (poor/smtTotal)*100 : 0,
          members: smtMembers.sort((a,b) => b.sales - a.sales)
        },
        autoSummary: {
          worstCommodity: worst,
          topDecliningProducts: topDeclines,
          positiveCommodities: posComs,
          narrativeText: lines.join('\\n'),
          recommendedActionPlan
        }
      };
    }

    function loadData() {
      const btn = document.getElementById('sync-label-desktop');
      if (btn) btn.textContent = 'Menyinkronkan...';
      document.getElementById('error-box').classList.add('hidden');

      google.script.run
        .withSuccessHandler(function(res) {
          if (btn) btn.textContent = 'Sync Data';
          if (!res || res.status === 'error') {
            showError((res && res.message) || 'Gagal memuat data.');
            return;
          }
          state.data = parsePayload(res);
          const curMonth = state.data.monthlyYtd.find(m => m.month.toLowerCase() === state.data.activeMonthName.toLowerCase());
          if (curMonth) state.selectedMonthIndex = curMonth.monthIndex;
          state.waOverrides.monthLabel = state.data.periodLabel;
          state.waOverrides.smtTotalLabel = String(state.data.smt.total || 32);
          if (!state.waOverrides.actionPlan2) {
            state.waOverrides.actionPlan2 = state.data.autoSummary.recommendedActionPlan;
          }
          document.getElementById('loading-box').classList.add('hidden');
          switchTab(state.tab);
          renderAll();
        })
        .withFailureHandler(function(err) {
          if (btn) btn.textContent = 'Sync Data';
          showError(err && err.message ? err.message : String(err));
        })
        .getDashboardData();
    }

    function showError(msg) {
      document.getElementById('loading-box').classList.add('hidden');
      document.getElementById('error-text').textContent = msg;
      document.getElementById('error-box').classList.remove('hidden');
    }

    function renderAll() {
      if (!state.data) return;
      renderOverview();
      renderCommodity();
      renderWhatsApp();
    }

    function renderOverview() {
      const d = state.data;
      const mRow = d.monthlyYtd.find(m => m.monthIndex === state.selectedMonthIndex) || d.monthlyYtd[d.monthlyYtd.length - 1];
      const isCur = mRow && mRow.month.toLowerCase() === d.activeMonthName.toLowerCase();
      const prevRow = mRow ? d.monthlyYtd.find(m => m.monthIndex === mRow.monthIndex - 1) : null;

      const k = isCur ? {
        label: d.periodLabel, target: d.kpi.target, mtd: d.kpi.mtd, pctMtd: d.kpi.pctMtd,
        shouldBeMtd: d.kpi.shouldBeMtd, gapValue: d.kpi.gapValue, gapPct: d.kpi.gapPct,
        growthLyPct: d.kpi.growthLyPct, growthLyValue: d.kpi.growthLyValue,
        growthLmPct: d.kpi.growthLmPct, growthLmValue: d.kpi.growthLmValue,
        productivity: d.kpi.productivity, productivityShouldBe: d.kpi.productivityShouldBe,
        pace: d.standardPacePct
      } : {
        label: mRow.month + ' 2026', target: mRow.target2026, mtd: mRow.actual2026,
        pctMtd: mRow.ach2026Pct || (mRow.target2026 > 0 ? (mRow.actual2026 / mRow.target2026)*100 : 0),
        shouldBeMtd: mRow.target2026, gapValue: mRow.actual2026 - mRow.target2026,
        gapPct: (mRow.ach2026Pct || 0) - 100,
        growthLyPct: mRow.actual2025 > 0 ? ((mRow.actual2026 - mRow.actual2025)/mRow.actual2025)*100 : 0,
        growthLyValue: mRow.actual2026 - mRow.actual2025,
        growthLmPct: (prevRow && prevRow.actual2026 > 0) ? ((mRow.actual2026 - prevRow.actual2026)/prevRow.actual2026)*100 : 0,
        growthLmValue: (prevRow && prevRow.actual2026 > 0) ? (mRow.actual2026 - prevRow.actual2026) : 0,
        productivity: mRow.productivity || (mRow.squareMeter > 0 ? mRow.actual2026 / mRow.squareMeter : 0),
        productivityShouldBe: mRow.squareMeter > 0 ? mRow.target2026 / mRow.squareMeter : 0,
        pace: 100
      };

      const r = 54, circ = 2 * Math.PI * r;
      const offset = circ * (1 - Math.max(0, Math.min(100, k.pctMtd)) / 100);
      const paceClip = Math.max(0, Math.min(100, k.pace));
      const prodRatio = k.productivityShouldBe > 0 ? Math.min(100, (k.productivity / k.productivityShouldBe) * 100) : 0;
      const maxBar = Math.max(1, ...d.monthlyYtd.map(x => Math.max(x.target2026, x.actual2026)));

      const smtMembers = state.smtFilter === 'ALL' ? d.smt.members : d.smt.members.filter(x => x.category === state.smtFilter);

      document.getElementById('tab-overview').innerHTML = \`
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-neutral-600 dark:text-neutral-400">
              <span>Dept Table &amp; Cabinet</span><span>·</span><span>\${esc(k.label)}</span><span>·</span><span class="font-mono tabular-nums">\${d.squareMeter} m²</span><span>·</span><span>Google Apps Script</span>
            </div>
            <h1 class="mt-1 text-2xl sm:text-4xl font-extrabold font-display tracking-tight text-neutral-950 dark:text-neutral-50">Pencapaian Sales Dept</h1>
          </div>
          <div class="flex items-center gap-2.5 shrink-0">
            <button onclick="toggleTheme()" class="hidden lg:inline-flex brutal-btn items-center px-3.5 py-2 min-h-[40px] rounded-lg bg-white dark:bg-neutral-900 text-xs font-bold text-neutral-950 dark:text-neutral-100 cursor-pointer">\${state.dark ? 'Mode Terang' : 'Mode Gelap'}</button>
            <button onclick="switchTab('whatsapp')" class="brutal-btn inline-flex items-center px-4 py-2 min-h-[40px] rounded-lg bg-emerald-500 text-neutral-950 text-xs font-extrabold cursor-pointer">Kirim Laporan WA</button>
          </div>
        </div>

        <div class="flex items-center gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
          \${d.monthlyYtd.map(m => \`
            <button onclick="state.selectedMonthIndex=\${m.monthIndex};renderOverview()" class="px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border-2 cursor-pointer \${m.monthIndex === mRow.monthIndex ? 'bg-[#B9FF66] text-neutral-950 border-neutral-950 shadow-[2px_2px_0px_0px_#0a0a0a]' : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-950 dark:border-neutral-300'}">\${esc(m.month.slice(0,3))}\${m.month.toLowerCase()===d.activeMonthName.toLowerCase()?' *':''}</button>
          \`).join('')}
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div class="lg:col-span-7 brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] overflow-hidden flex flex-col justify-between">
            <div class="px-5 py-3 bg-[#B9FF66] text-neutral-950 border-b-2 border-neutral-950 dark:border-neutral-200 flex items-center justify-between gap-3">
              <div class="flex items-center gap-2 text-xs font-extrabold tracking-tight">
                \${logoSvg('w-5 h-5')}
                <span>Pencapaian MTD Dept · \${esc(k.label)}</span>
              </div>
              <span class="text-xs font-mono font-bold tabular-nums">Pace Std \${paceClip.toFixed(0)}%</span>
            </div>

            <div class="p-5 sm:p-6 flex-1 flex flex-col justify-between">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div class="space-y-2.5 flex-1 min-w-0">
                  <div class="text-3xl sm:text-4xl font-extrabold font-mono tabular-nums tracking-tight text-neutral-950 dark:text-neutral-50">\${formatIDR(k.mtd)}</div>
                  <div class="text-sm text-neutral-700 dark:text-neutral-300">Target Bulan Ini: <strong class="font-mono font-bold tabular-nums text-neutral-950 dark:text-neutral-100">\${formatIDR(k.target)}</strong></div>
                  <div class="pt-1 text-xs font-bold \${k.gapPct >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}">\${k.gapPct >= 0 ? 'CAPAI STANDAR' : 'BELUM CAPAI STANDAR'} (\${formatSignedPct(k.gapPct)})</div>
                </div>
                <div class="relative w-32 h-32 shrink-0 self-start sm:self-center">
                  <svg class="w-32 h-32 -rotate-90" viewBox="0 0 128 128">
                    <circle cx="64" cy="64" r="\${r}" fill="none" stroke-width="12" class="stroke-neutral-200 dark:stroke-neutral-800"/>
                    <circle cx="64" cy="64" r="\${r}" fill="none" stroke-width="12" stroke-dasharray="\${(paceClip/100)*circ} \${circ}" class="stroke-neutral-400/60 dark:stroke-neutral-600/70"/>
                    <circle cx="64" cy="64" r="\${r}" fill="none" stroke-width="12" stroke-dasharray="\${circ}" stroke-dashoffset="\${offset}" class="\${k.gapPct >= 0 ? 'stroke-emerald-600 dark:stroke-[#B9FF66]' : 'stroke-neutral-950 dark:stroke-[#FFE600]'}"/>
                  </svg>
                  <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span class="text-xl font-extrabold font-mono tabular-nums text-neutral-950 dark:text-neutral-50">\${k.pctMtd.toFixed(1)}%</span>
                    <span class="text-[11px] font-bold text-neutral-600 dark:text-neutral-400">Ach MTD</span>
                  </div>
                </div>
              </div>
              <div class="mt-6 pt-5 border-t-2 border-neutral-950 dark:border-neutral-700 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x-2 sm:divide-neutral-950 dark:sm:divide-neutral-700">
                <div class="sm:pr-4"><div class="text-xs font-bold text-neutral-500 dark:text-neutral-400">Should Be MTD</div><div class="mt-1 text-base font-extrabold font-mono tabular-nums">\${formatIDR(k.shouldBeMtd)}</div></div>
                <div class="sm:px-4"><div class="text-xs font-bold text-neutral-500 dark:text-neutral-400">GAP Value</div><div class="mt-1 text-base font-extrabold font-mono tabular-nums \${k.gapValue>=0?'text-emerald-700 dark:text-emerald-400':'text-rose-700 dark:text-rose-400'}">\${formatIDR(k.gapValue)}</div></div>
                <div class="sm:pl-4"><div class="text-xs font-bold text-neutral-500 dark:text-neutral-400">GAP Persentase</div><div class="mt-1 text-base font-extrabold font-mono tabular-nums \${k.gapPct>=0?'text-emerald-700 dark:text-emerald-400':'text-rose-700 dark:text-rose-400'}">\${formatSignedPct(k.gapPct)}</div></div>
              </div>
            </div>
          </div>

          <div class="lg:col-span-5 flex flex-col gap-5">
            <div class="brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5">
              <div class="flex justify-between items-center pb-3 mb-4 border-b-2 border-neutral-950 dark:border-neutral-700">
                <h2 class="text-sm font-extrabold font-display">Growth vs LY &amp; LM</h2>
                <span class="text-xs font-mono font-bold text-neutral-500 dark:text-neutral-400">Value &amp; %</span>
              </div>
              <div class="grid grid-cols-2 gap-4 divide-x-2 divide-neutral-950 dark:divide-neutral-700">
                <div>
                  <div class="text-xs font-bold text-neutral-500 dark:text-neutral-400">vs LY (\${esc(d.lyPeriodLabel)})</div>
                  <div class="mt-1.5 text-2xl font-extrabold font-mono tabular-nums \${k.growthLyPct>=0?'text-emerald-700 dark:text-[#B9FF66]':'text-rose-700 dark:text-[#FF6B6B]'}">\${formatSignedPct(k.growthLyPct)}</div>
                  <div class="mt-1 text-xs font-mono font-semibold tabular-nums text-neutral-700 dark:text-neutral-300">\${formatIDR(k.growthLyValue, true)}</div>
                </div>
                <div class="pl-4">
                  <div class="text-xs font-bold text-neutral-500 dark:text-neutral-400">vs LM (\${esc(d.lmPeriodLabel)})</div>
                  <div class="mt-1.5 text-2xl font-extrabold font-mono tabular-nums \${k.growthLmPct>=0?'text-emerald-700 dark:text-[#B9FF66]':'text-rose-700 dark:text-[#FF6B6B]'}">\${formatSignedPct(k.growthLmPct)}</div>
                  <div class="mt-1 text-xs font-mono font-semibold tabular-nums text-neutral-700 dark:text-neutral-300">\${formatIDR(k.growthLmValue, true)}</div>
                </div>
              </div>
            </div>

            <div class="brutal-card rounded-xl bg-[#FFE600] text-neutral-950 p-5 flex-1 flex flex-col justify-between">
              <div class="flex justify-between items-center">
                <h2 class="text-sm font-extrabold font-display">Productivity Square (\${d.squareMeter} m²)</h2>
                <span class="text-xs font-mono font-extrabold tabular-nums">\${prodRatio.toFixed(1)}%</span>
              </div>
              <div class="mt-3 flex justify-between items-baseline">
                <div><div class="text-xs font-bold text-neutral-800">Aktual (P7)</div><div class="text-lg font-extrabold font-mono tabular-nums">Rp \${formatPlain(k.productivity)}</div></div>
                <div class="text-right"><div class="text-xs font-bold text-neutral-800">Standar (P8)</div><div class="text-sm font-bold font-mono tabular-nums">Rp \${formatPlain(k.productivityShouldBe)}</div></div>
              </div>
              <div class="mt-3 h-3 w-full rounded-md border-2 border-neutral-950 bg-white overflow-hidden">
                <div class="h-full bg-neutral-950" style="width:\${Math.max(4,prodRatio)}%"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="lg:col-span-7 brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6">
            <h2 class="text-base font-extrabold font-display mb-1">Tren Penjualan YTD 2026</h2>
            <div class="text-xs font-bold text-neutral-600 dark:text-neutral-400 mb-4 font-mono tabular-nums">\${esc(mRow.month)}: Akt \${formatIDR(mRow.actual2026, true)} · Tgt \${formatIDR(mRow.target2026, true)} · LY \${formatIDR(mRow.actual2025, true)}</div>
            <div class="grid grid-cols-12 gap-1.5 items-end h-40 pt-2">
              \${d.monthlyYtd.map(m => {
                const th = Math.round((m.target2026/maxBar)*100), ah = Math.round((m.actual2026/maxBar)*100);
                return \`<button onclick="state.selectedMonthIndex=\${m.monthIndex};renderOverview()" class="flex flex-col items-center justify-end h-full gap-1 rounded-lg py-1 cursor-pointer border-2 \${m.monthIndex===mRow.monthIndex?'bg-[#B9FF66]/40 dark:bg-[#B9FF66]/15 border-neutral-950 dark:border-[#B9FF66]':'border-transparent'}">
                  <div class="w-full flex items-end justify-center gap-0.5 h-28">
                    <div class="w-1.5 border border-neutral-950 dark:border-neutral-400 bg-neutral-200 dark:bg-neutral-700" style="height:\${Math.max(3,th)}%"></div>
                    <div class="w-2.5 border border-neutral-950 dark:border-neutral-200 \${m.actual2026===0?'bg-neutral-100 dark:bg-neutral-800':m.ach2026Pct>=100?'bg-[#B9FF66]':'bg-[#FFE600]'}" style="height:\${m.actual2026>0?Math.max(5,ah):2}%"></div>
                  </div>
                  <span class="text-[10px] font-mono font-bold text-neutral-700 dark:text-neutral-300">\${esc(m.month.slice(0,3))}</span>
                </button>\`;
              }).join('')}
            </div>
          </div>

          <div class="lg:col-span-5 brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div class="flex justify-between items-center pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">
                <h2 class="text-base font-extrabold font-display">People · Capaian \${d.smt.total} SMT</h2>
                <button onclick="switchTab('commodity')" class="text-xs font-extrabold text-neutral-950 dark:text-[#B9FF66] underline underline-offset-2 cursor-pointer">Detail Komoditas</button>
              </div>
              <div class="mt-4 h-4 w-full rounded-md border-2 border-neutral-950 dark:border-neutral-200 overflow-hidden flex bg-neutral-100 dark:bg-neutral-800">
                <div class="bg-[#B9FF66] h-full border-r border-neutral-950" style="width:\${d.smt.starPct}%"></div>
                <div class="bg-[#FFE600] h-full border-r border-neutral-950" style="width:\${d.smt.averagePct}%"></div>
                <div class="bg-[#FF6B6B] h-full" style="width:\${d.smt.poorPct}%"></div>
              </div>
              <div class="mt-4 grid grid-cols-3 gap-3 divide-x-2 divide-neutral-950 dark:divide-neutral-700">
                <div><div class="text-xs font-bold text-neutral-500 dark:text-neutral-400">Star</div><div class="text-2xl font-extrabold font-mono text-emerald-700 dark:text-[#B9FF66]">\${d.smt.star}</div><div class="text-xs font-mono font-bold text-neutral-600 dark:text-neutral-400">\${d.smt.starPct.toFixed(1)}%</div></div>
                <div class="pl-3"><div class="text-xs font-bold text-neutral-500 dark:text-neutral-400">Average</div><div class="text-2xl font-extrabold font-mono text-amber-700 dark:text-[#FFE600]">\${d.smt.average}</div><div class="text-xs font-mono font-bold text-neutral-600 dark:text-neutral-400">\${d.smt.averagePct.toFixed(1)}%</div></div>
                <div class="pl-3"><div class="text-xs font-bold text-neutral-500 dark:text-neutral-400">Poor</div><div class="text-2xl font-extrabold font-mono text-rose-700 dark:text-[#FF6B6B]">\${d.smt.poor}</div><div class="text-xs font-mono font-bold text-neutral-600 dark:text-neutral-400">\${d.smt.poorPct.toFixed(1)}%</div></div>
              </div>
            </div>
            \${d.smt.members.length ? \`<button onclick="state.showSmtList=!state.showSmtList;renderOverview()" class="brutal-btn mt-5 w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#F4F1EA] dark:bg-neutral-900 text-xs font-extrabold cursor-pointer">\${state.showSmtList?'Tutup':'Lihat'} \${d.smt.members.length} Daftar SMT</button>\` : ''}
          </div>
        </div>

        \${state.showSmtList ? \`
          <div class="brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5">
            <div class="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">
              <h3 class="text-base font-extrabold font-display">Daftar Pencapaian SMT</h3>
              <div class="flex gap-1.5">
                \${['ALL','STAR','AVERAGE','POOR'].map(c => \`<button onclick="state.smtFilter='\${c}';renderOverview()" class="px-3 py-1.5 text-xs font-bold rounded-lg border-2 cursor-pointer \${state.smtFilter===c?'bg-[#B9FF66] text-neutral-950 border-neutral-950 shadow-[2px_2px_0px_0px_#0a0a0a]':'bg-white dark:bg-neutral-900 border-neutral-950 dark:border-neutral-300'}">\${c==='ALL'?'Semua':c}</button>\`).join('')}
              </div>
            </div>
            <div class="overflow-x-auto"><table class="w-full text-left border-collapse text-sm">
              <thead><tr class="border-b-2 border-neutral-950 dark:border-neutral-700 text-xs font-bold text-neutral-600 dark:text-neutral-400"><th class="py-2">Nama</th><th class="py-2 text-right">Sales</th><th class="py-2 text-right">Ach %</th><th class="py-2 text-right">Kategori</th></tr></thead>
              <tbody class="divide-y-2 divide-neutral-200 dark:divide-neutral-800">
                \${smtMembers.map(m => \`<tr><td class="py-2.5 font-bold">\${esc(m.name)}</td><td class="py-2.5 text-right font-mono tabular-nums font-bold">\${formatIDR(m.sales)}</td><td class="py-2.5 text-right font-mono tabular-nums font-bold">\${m.achPct.toFixed(1)}%</td><td class="py-2.5 text-right text-xs font-extrabold">\${m.category}</td></tr>\`).join('')}
              </tbody>
            </table></div>
          </div>\` : ''}
      \`;
    }

    function renderCommodity() {
      const d = state.data;
      const q = state.searchQuery.trim().toLowerCase();
      const prods = d.products.filter(p => {
        if (state.selectedCommodity !== 'ALL' && p.commodity !== state.selectedCommodity) return false;
        if (state.selectedCmh !== 'ALL' && String(p.cmh).toUpperCase() !== state.selectedCmh) return false;
        if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
        if (state.periodView === 'ly') return p.lyValue > 0 || p.lyQty > 0;
        if (state.periodView === 'lm') return p.lmValue > 0 || p.lmQty > 0;
        return p.currentValue > 0 || p.currentQty > 0;
      }).sort((a,b) => {
        if (state.periodView === 'ly') return state.topSortMode === 'value' ? b.lyValue - a.lyValue : b.lyQty - a.lyQty;
        if (state.periodView === 'lm') return state.topSortMode === 'value' ? b.lmValue - a.lmValue : b.lmQty - a.lmQty;
        return state.topSortMode === 'value' ? b.currentValue - a.currentValue : (b.currentQty - a.currentQty || b.currentValue - a.currentValue);
      }).slice(0, 20);

      document.getElementById('tab-commodity').innerHTML = \`
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div class="text-xs font-medium text-neutral-600 dark:text-neutral-400">Resume Produk · BB01 – BB05 · CORE / MEDIUM / HIGH</div>
            <h1 class="mt-1 text-2xl sm:text-4xl font-extrabold font-display tracking-tight">Komoditas &amp; Produk</h1>
          </div>
          <div class="flex items-center gap-1.5 overflow-x-auto self-start md:self-auto pb-1">
            \${[['compare','Perbandingan'],['current','Bulan Berjalan'],['ly','LY 2025'],['lm','LM']].map(([id,lb]) => \`
              <button onclick="state.periodView='\${id}';renderCommodity()" class="px-3.5 py-2 min-h-[40px] text-xs font-bold rounded-lg border-2 cursor-pointer whitespace-nowrap \${state.periodView===id?'bg-[#B9FF66] text-neutral-950 border-neutral-950 shadow-[2px_2px_0px_0px_#0a0a0a]':'bg-white dark:bg-neutral-900 border-neutral-950 dark:border-neutral-300'}">\${lb}</button>
            \`).join('')}
          </div>
        </div>

        <div class="brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6 overflow-x-auto">
          <h2 class="text-base font-extrabold font-display mb-4 pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">Resume Commodity (BB01 – BB05)</h2>
          <table class="w-full text-left border-collapse min-w-[640px] text-sm">
            <thead><tr class="border-b-2 border-neutral-950 dark:border-neutral-700 text-xs font-bold text-neutral-600 dark:text-neutral-400"><th class="py-2.5">Komoditas</th><th class="py-2.5 text-right">Berjalan</th><th class="py-2.5 text-right">LY</th><th class="py-2.5 text-right">LM</th><th class="py-2.5 text-right">Growth LY</th><th class="py-2.5 text-right">Growth LM</th></tr></thead>
            <tbody class="divide-y-2 divide-neutral-200 dark:divide-neutral-800">
              \${d.commodities.map(c => \`
                <tr onclick="state.selectedCommodity=state.selectedCommodity==='\${c.code}'?'ALL':'\${c.code}';renderCommodity()" class="cursor-pointer \${state.selectedCommodity===c.code?'bg-[#B9FF66]/45 dark:bg-[#B9FF66]/15':'hover:bg-[#F4F1EA]/80 dark:hover:bg-neutral-800/50'}">
                  <td class="py-3.5 pr-4">
                    <div class="flex items-center gap-3">
                      <span class="w-9 h-9 rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 flex items-center justify-center shrink-0 text-neutral-950 dark:text-[#B9FF66]">\${comIcon(c.code)}</span>
                      <div><div class="font-extrabold">\${c.code} · \${esc(c.name)}</div><div class="text-xs text-neutral-600 dark:text-neutral-400 font-mono tabular-nums">Share \${c.sharePct.toFixed(1)}% · \${c.currentQty} pcs</div></div>
                    </div>
                  </td>
                  <td class="py-3.5 text-right font-mono tabular-nums"><div class="font-extrabold">\${formatIDR(c.currentValue)}</div><div class="text-xs text-neutral-600 dark:text-neutral-400">\${c.currentQty} pcs</div></td>
                  <td class="py-3.5 text-right font-mono tabular-nums"><div class="font-semibold">\${formatIDR(c.lyValue)}</div><div class="text-xs text-neutral-500">\${c.lyQty} pcs</div></td>
                  <td class="py-3.5 text-right font-mono tabular-nums"><div class="font-semibold">\${formatIDR(c.lmValue)}</div><div class="text-xs text-neutral-500">\${c.lmQty} pcs</div></td>
                  <td class="py-3.5 text-right font-mono tabular-nums font-extrabold \${c.growthLyPct>=0?'text-emerald-700 dark:text-[#B9FF66]':'text-rose-700 dark:text-[#FF6B6B]'}">\${formatSignedPct(c.growthLyPct)}</td>
                  <td class="py-3.5 text-right font-mono tabular-nums font-extrabold \${c.growthLmPct>=0?'text-emerald-700 dark:text-[#B9FF66]':'text-rose-700 dark:text-[#FF6B6B]'}">\${formatSignedPct(c.growthLmPct)}</td>
                </tr>\`).join('')}
            </tbody>
          </table>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="lg:col-span-6 brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6">
            <h2 class="text-base font-extrabold font-display mb-3 pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">Segmentasi CMH (CORE · MEDIUM · HIGH)</h2>
            <div class="divide-y-2 divide-neutral-200 dark:divide-neutral-800">
              \${d.cmh.map(r => \`
                <button onclick="state.selectedCmh=state.selectedCmh==='\${r.tier}'?'ALL':'\${r.tier}';renderCommodity()" class="w-full py-3.5 text-left flex justify-between items-center cursor-pointer \${state.selectedCmh===r.tier?'bg-[#B9FF66]/45 dark:bg-[#B9FF66]/15 rounded-lg px-2':''}">
                  <div><div class="font-extrabold text-sm">\${r.tier}</div><div class="text-xs text-neutral-600 dark:text-neutral-400 font-mono">\${r.currentQty} pcs · Share \${r.sharePct.toFixed(1)}%</div></div>
                  <div class="text-right font-mono tabular-nums"><div class="font-extrabold">\${formatIDR(r.currentValue)}</div><div class="text-xs text-neutral-600 dark:text-neutral-400">LY \${formatIDR(r.lyValue,true)} · LM \${formatIDR(r.lmValue,true)}</div></div>
                </button>\`).join('')}
            </div>
          </div>

          <div class="lg:col-span-6 brutal-card rounded-xl bg-[#FFE600] text-neutral-950 p-5 sm:p-6">
            <h2 class="text-base font-extrabold font-display mb-3 pb-3 border-b-2 border-neutral-950">Summary Product Generate Otomatis</h2>
            <pre class="whitespace-pre-wrap font-sans text-xs font-medium leading-relaxed text-neutral-950">\${esc(d.autoSummary.narrativeText)}</pre>
          </div>
        </div>

        <div class="brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">
            <h2 class="text-base font-extrabold font-display">Penjualan Produk Tertinggi</h2>
            <div class="flex flex-wrap gap-2">
              <input type="text" value="\${esc(state.searchQuery)}" oninput="state.searchQuery=this.value;renderCommodity()" placeholder="Cari SKU / nama produk..." class="px-3 py-2 min-h-[40px] rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-xs font-medium"/>
              <div class="flex gap-1">
                <button onclick="state.topSortMode='value';renderCommodity()" class="px-3 py-2 min-h-[40px] text-xs font-bold rounded-lg border-2 cursor-pointer \${state.topSortMode==='value'?'bg-[#B9FF66] text-neutral-950 border-neutral-950':'bg-white dark:bg-neutral-900 border-neutral-950 dark:border-neutral-300'}">By Value</button>
                <button onclick="state.topSortMode='qty';renderCommodity()" class="px-3 py-2 min-h-[40px] text-xs font-bold rounded-lg border-2 cursor-pointer \${state.topSortMode==='qty'?'bg-[#B9FF66] text-neutral-950 border-neutral-950':'bg-white dark:bg-neutral-900 border-neutral-950 dark:border-neutral-300'}">By Qty</button>
              </div>
            </div>
          </div>
          <div class="flex flex-wrap gap-1.5 mb-4 pb-3 border-b-2 border-neutral-200 dark:border-neutral-800">
            \${['ALL',...ALL_BB].map(c => \`<button onclick="state.selectedCommodity='\${c}';renderCommodity()" class="px-3 py-1.5 rounded-lg text-xs font-bold border-2 cursor-pointer \${state.selectedCommodity===c?'bg-[#B9FF66] text-neutral-950 border-neutral-950 shadow-[2px_2px_0px_0px_#0a0a0a]':'bg-white dark:bg-neutral-900 border-neutral-950 dark:border-neutral-300'}">\${c==='ALL'?'Semua BB':c}</button>\`).join('')}
            \${['ALL',...ALL_CMH].map(t => \`<button onclick="state.selectedCmh='\${t}';renderCommodity()" class="px-3 py-1.5 rounded-lg text-xs font-bold border-2 cursor-pointer \${state.selectedCmh===t?'bg-[#FFE600] text-neutral-950 border-neutral-950 shadow-[2px_2px_0px_0px_#0a0a0a]':'bg-white dark:bg-neutral-900 border-neutral-950 dark:border-neutral-300'}">\${t==='ALL'?'Semua CMH':t}</button>\`).join('')}
          </div>
          <div class="divide-y-2 divide-neutral-200 dark:divide-neutral-800">
            \${prods.map((p, i) => {
              const pv = state.periodView==='ly'?p.lyValue:state.periodView==='lm'?p.lmValue:p.currentValue;
              const pq = state.periodView==='ly'?p.lyQty:state.periodView==='lm'?p.lmQty:p.currentQty;
              return \`<div class="py-3.5 flex justify-between items-center gap-4">
                <div class="flex items-center gap-3 min-w-0">
                  <span class="w-8 h-8 rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 flex items-center justify-center shrink-0 text-neutral-950 dark:text-[#B9FF66]">\${comIcon(p.commodity)}</span>
                  <div class="min-w-0"><div class="text-sm font-extrabold truncate">\${i+1}. \${esc(p.name)}</div><div class="text-xs text-neutral-600 dark:text-neutral-400 font-mono">\${esc(p.sku)} · \${p.commodity} · \${esc(p.cmh)}</div></div>
                </div>
                <div class="text-right font-mono tabular-nums shrink-0"><div class="text-sm font-extrabold">\${formatIDR(pv)}</div><div class="text-xs font-bold text-neutral-600 dark:text-neutral-400">\${pq} pcs</div></div>
              </div>\`;
            }).join('')}
          </div>
        </div>
      \`;
    }

    function buildWaText() {
      const d = state.data;
      const w = state.waOverrides;
      const getCom = c => d.commodities.find(x => x.code === c) || { code:c, name:COM_NAMES[c], currentValue:0, currentQty:0, lyValue:0, lyQty:0, lmValue:0, lmQty:0 };
      const bb03 = getCom('BB03');
      const list = (bb03.currentValue > 0 || bb03.lyValue > 0 || bb03.lmValue > 0) ? ['BB01','BB02','BB03','BB04','BB05'] : ['BB01','BB02','BB04','BB05'];
      const fmtLine = (c, mode) => {
        const x = getCom(c);
        const val = mode==='cur'?x.currentValue:mode==='ly'?x.lyValue:x.lmValue;
        const qty = mode==='cur'?x.currentQty:mode==='ly'?x.lyQty:x.lmQty;
        return '• ' + x.code + ' ' + x.name + ' : Rp ' + formatPlain(val) + ' (' + qty + ' pcs)';
      };
      return [
        'Assalamualaikum ' + w.recipients,
        'Berikut pencapaian Dept Table & Cabinet ' + w.monthLabel + ' mohon maaf belum capai Std🙏',
        '',
        '*TABLE & CABINET*',
        'BB (TABEL & CABINET)',
        'Target : Rp ' + formatPlain(d.kpi.target),
        'Mtd dept : Rp ' + formatPlain(d.kpi.mtd) + ' (' + d.kpi.pctMtd.toFixed(2) + '% · GAP ' + formatSignedPct(d.kpi.gapPct) + ' / Rp ' + formatPlain(d.kpi.gapValue) + ')',
        'Growth LY : ' + formatSignedPct(d.kpi.growthLyPct),
        'Growth LM : ' + formatSignedPct(d.kpi.growthLmPct),
        '',
        '*ANALISA*',
        '*Commodity*',
        '*Bulan Berjalan ' + w.monthLabel + '*',
        ...list.map(c => fmtLine(c, 'cur')),
        '',
        '*Bulan LY ' + d.lyPeriodLabel + '*',
        ...list.map(c => fmtLine(c, 'ly')),
        '',
        '*Bulan LM ' + d.lmPeriodLabel + '*',
        ...list.map(c => fmtLine(c, 'lm')),
        '',
        '*Summary Product (Auto):*',
        d.autoSummary.narrativeText,
        '',
        '====',
        '*PEOPLE*',
        'Pencapaian ' + w.smtTotalLabel + ' SMT :',
        '• Poor : ' + d.smt.poor + ' (' + d.smt.poorPct.toFixed(1) + '%)',
        '• Average : ' + d.smt.average + ' (' + d.smt.averagePct.toFixed(1) + '%)',
        '• Star : ' + d.smt.star + ' (' + d.smt.starPct.toFixed(1) + '%)',
        '',
        '*PROMO*',
        ...w.promosText.split('\\n').filter(Boolean).map(p => '• ' + p.trim()),
        '',
        '*PLACE*',
        '- Nilai Produktivity hanya Rp ' + formatPlain(d.kpi.productivity) + ' yang belum mencapai angka seharusnya standart perhari ini Rp ' + formatPlain(d.kpi.productivityShouldBe) + ' dari produktivity square (' + d.squareMeter + ' m²) yang ada untuk mencapai std.',
        '',
        '*Activity yg sudah dilakukan*',
        ...w.activitiesText.split('\\n').filter(Boolean).map(a => '- ' + a.trim()),
        '',
        '*Action plan*',
        '1) Focus Selling 1 day 1 produk medium-high Value Produk.',
        '2) ' + w.actionPlan2,
        '',
        'Bismillah ' + d.activeMonthName + ' capai ke 100%. 🔥🔥'
      ].join('\\n');
    }

    function updateWaPreview() {
      const msg = buildWaText();
      const pre = document.getElementById('wa-preview');
      const link = document.getElementById('wa-send-link');
      if (pre) pre.textContent = msg;
      if (link) link.href = 'https://wa.me/?text=' + encodeURIComponent(msg);
    }

    function copyWa() {
      const msg = buildWaText();
      navigator.clipboard.writeText(msg).then(() => {
        const b = document.getElementById('btn-copy-wa');
        if (b) { b.textContent = 'Tersalin!'; setTimeout(() => b.textContent = 'Salin Pesan', 2000); }
      });
    }

    function regenActionPlan() {
      state.waOverrides.actionPlan2 = state.data.autoSummary.recommendedActionPlan;
      const el = document.getElementById('wa-ap2');
      if (el) el.value = state.waOverrides.actionPlan2;
      updateWaPreview();
    }

    function renderWhatsApp() {
      const w = state.waOverrides;
      const msg = buildWaText();
      document.getElementById('tab-whatsapp').innerHTML = \`
        <div>
          <div class="text-xs font-medium text-neutral-600 dark:text-neutral-400">Direct Report WhatsApp · Terisi Otomatis dari Sheet</div>
          <h1 class="mt-1 text-2xl sm:text-4xl font-extrabold font-display tracking-tight">Generator Laporan WhatsApp</h1>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div class="lg:col-span-5 brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 space-y-3">
            <h2 class="text-base font-extrabold font-display pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">Penyesuaian Isian</h2>
            <div><label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Penerima</label><input type="text" value="\${esc(w.recipients)}" oninput="state.waOverrides.recipients=this.value;updateWaPreview()" class="w-full px-3 py-2 rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-sm font-medium"/></div>
            <div class="grid grid-cols-2 gap-3">
              <div><label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Bulan</label><input type="text" value="\${esc(w.monthLabel)}" oninput="state.waOverrides.monthLabel=this.value;updateWaPreview()" class="w-full px-3 py-2 rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-sm font-medium"/></div>
              <div><label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Jumlah SMT</label><input type="text" value="\${esc(w.smtTotalLabel)}" oninput="state.waOverrides.smtTotalLabel=this.value;updateWaPreview()" class="w-full px-3 py-2 rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-sm font-mono font-bold"/></div>
            </div>
            <div><label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Daftar Promo</label><textarea rows="4" oninput="state.waOverrides.promosText=this.value;updateWaPreview()" class="w-full px-3 py-2 rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-xs font-medium">\${esc(w.promosText)}</textarea></div>
            <div><label class="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">Activity</label><textarea rows="3" oninput="state.waOverrides.activitiesText=this.value;updateWaPreview()" class="w-full px-3 py-2 rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-xs font-medium">\${esc(w.activitiesText)}</textarea></div>
            <div>
              <div class="flex justify-between items-center mb-1"><label class="text-xs font-bold text-neutral-700 dark:text-neutral-300">Action Plan #2 (Otomatis)</label><button onclick="regenActionPlan()" class="text-[11px] font-extrabold text-neutral-950 dark:text-[#B9FF66] underline underline-offset-2 cursor-pointer">Generate dari Data</button></div>
              <textarea id="wa-ap2" rows="3" oninput="state.waOverrides.actionPlan2=this.value;updateWaPreview()" class="w-full px-3 py-2 rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-xs font-medium">\${esc(w.actionPlan2)}</textarea>
            </div>
          </div>
          <div class="lg:col-span-7 brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 space-y-4">
            <div class="flex flex-wrap justify-between items-center gap-3 pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">
              <h2 class="text-base font-extrabold font-display">Pratinjau Pesan WhatsApp</h2>
              <div class="flex gap-2">
                <button id="btn-copy-wa" onclick="copyWa()" class="brutal-btn px-3.5 py-2 min-h-[40px] rounded-lg bg-[#FFE600] text-neutral-950 text-xs font-extrabold cursor-pointer">Salin Pesan</button>
                <a id="wa-send-link" href="https://wa.me/?text=\${encodeURIComponent(msg)}" target="_blank" rel="noopener noreferrer" class="brutal-btn inline-flex items-center px-4 py-2 min-h-[40px] rounded-lg bg-[#B9FF66] text-neutral-950 text-xs font-extrabold">Kirim ke WhatsApp</a>
              </div>
            </div>
            <div class="p-4 rounded-lg bg-[#F4F1EA] dark:bg-neutral-950 border-2 border-neutral-950 dark:border-neutral-300 max-h-[540px] overflow-y-auto">
              <pre id="wa-preview" class="whitespace-pre-wrap font-sans text-xs sm:text-sm leading-relaxed">\${esc(msg)}</pre>
            </div>
          </div>
        </div>
      \`;
    }

    loadData();
  </script>
</body>
</html>`;
}
