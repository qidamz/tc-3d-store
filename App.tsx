import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { TopNav, type AppTab } from './components/TopNav';
import { BottomTabBar } from './components/BottomTabBar';
import { OverviewTab } from './components/OverviewTab';
import { Office3DTab } from './components/Office3DTab';
import { CommodityTab } from './components/CommodityTab';
import { WhatsAppTab } from './components/WhatsAppTab';
import { GasScriptTab } from './components/GasScriptTab';
import { DEFAULT_SPREADSHEET_ID } from './lib/sheetParser';
import {
  getCachedAccessToken,
  initWorkspaceAuth,
  logoutWorkspaceAuth,
  signInWithGoogleSheets,
} from './lib/firebaseAuth';
import type { SalesDashboardData } from './types/sales';

const GAS_URL_STORAGE_KEY = 'tc_sales_gas_url';
const SHEET_ID_STORAGE_KEY = 'tc_sales_sheet_id';
const THEME_STORAGE_KEY = 'tc_sales_theme';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [spreadsheetId, setSpreadsheetId] = useState<string>(() => {
    return localStorage.getItem(SHEET_ID_STORAGE_KEY) || DEFAULT_SPREADSHEET_ID;
  });
  const [gasUrl, setGasUrl] = useState<string>(() => {
    return localStorage.getItem(GAS_URL_STORAGE_KEY) || '';
  });
  const [isDark, setIsDark] = useState<boolean>(() => {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  });

  const [data, setData] = useState<SalesDashboardData | null>(null);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(10); // Default November
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [hasGoogleToken, setHasGoogleToken] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
  }, [isDark]);

  const fetchLiveSheet = useCallback(
    async (targetSheetId: string, tokenOverride?: string | null) => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const token = tokenOverride ?? getCachedAccessToken();
        const headers: Record<string, string> = {};
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
        const res = await fetch(
          `/api/sheets/live?spreadsheetId=${encodeURIComponent(targetSheetId)}`,
          { headers }
        );
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Gagal memuat data spreadsheet.');
        }
        const parsed = json as SalesDashboardData;
        setData(parsed);

        const activeRow = parsed.monthlyYtd.find(
          (m) => m.month.toLowerCase() === parsed.activeMonthName.toLowerCase()
        );
        if (activeRow) {
          setSelectedMonthIndex(activeRow.monthIndex);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data.';
        setErrorMsg(msg);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const fetchViaGasUrl = useCallback(async (urlToUse: string) => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/gas/proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gasUrl: urlToUse }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Gagal memuat data dari GAS Web App.');
      }
      const parsed = json as SalesDashboardData;
      setData(parsed);
      localStorage.setItem(GAS_URL_STORAGE_KEY, urlToUse);
      setGasUrl(urlToUse);

      const activeRow = parsed.monthlyYtd.find(
        (m) => m.month.toLowerCase() === parsed.activeMonthName.toLowerCase()
      );
      if (activeRow) {
        setSelectedMonthIndex(activeRow.monthIndex);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal terhubung ke GAS Web App.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = initWorkspaceAuth(
      (user, token) => {
        setGoogleUser(user);
        setHasGoogleToken(Boolean(token));
      },
      (user) => {
        setGoogleUser(user);
        setHasGoogleToken(false);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (gasUrl) {
      fetchViaGasUrl(gasUrl);
    } else {
      fetchLiveSheet(spreadsheetId);
    }
  }, [fetchLiveSheet, fetchViaGasUrl, spreadsheetId, gasUrl]);

  const handleRefresh = async () => {
    if (gasUrl && data?.sourceMode === 'gas-webapp') {
      await fetchViaGasUrl(gasUrl);
    } else {
      await fetchLiveSheet(spreadsheetId);
    }
  };

  const handleChangeSpreadsheetId = (newId: string) => {
    localStorage.setItem(SHEET_ID_STORAGE_KEY, newId);
    setSpreadsheetId(newId);
  };

  const handleGoogleSignIn = async () => {
    try {
      setErrorMsg(null);
      const res = await signInWithGoogleSheets();
      if (res) {
        setGoogleUser(res.user);
        setHasGoogleToken(true);
        await fetchLiveSheet(spreadsheetId, res.accessToken);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Login Google gagal atau dibatalkan.';
      setErrorMsg(msg);
    }
  };

  const handleGoogleLogout = async () => {
    await logoutWorkspaceAuth();
    setGoogleUser(null);
    setHasGoogleToken(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <TopNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onRefresh={handleRefresh}
        isLoading={isLoading}
        isDark={isDark}
        onToggleDark={() => setIsDark((prev) => !prev)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-12">
        {errorMsg && (
          <div className="mb-5 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Coba Lagi</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('gas')}
                className="px-3 py-1.5 min-h-[36px] rounded-xl border border-rose-300 dark:border-rose-800 text-xs font-semibold text-rose-800 dark:text-rose-200 cursor-pointer"
              >
                Pengaturan GAS / Google
              </button>
            </div>
          </div>
        )}

        {isLoading && !data ? (
          <div className="space-y-5 animate-pulse">
            <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded-xl" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 h-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl" />
              <div className="lg:col-span-5 h-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl" />
            </div>
            <div className="h-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl" />
          </div>
        ) : data ? (
          <>
            {activeTab === 'overview' && (
              <OverviewTab
                data={data}
                selectedMonthIndex={selectedMonthIndex}
                onSelectMonth={setSelectedMonthIndex}
                isDark={isDark}
                onToggleDark={() => setIsDark((prev) => !prev)}
                onGoToWhatsApp={() => setActiveTab('whatsapp')}
                onGoToCommodity={() => setActiveTab('commodity')}
                onGoToOffice3D={() => setActiveTab('office3d')}
              />
            )}

            {activeTab === 'office3d' && (
              <Office3DTab
                data={data}
                isDark={isDark}
                onGoToCommodity={() => setActiveTab('commodity')}
              />
            )}

            {activeTab === 'commodity' && <CommodityTab data={data} />}

            {activeTab === 'whatsapp' && <WhatsAppTab data={data} />}

            {activeTab === 'gas' && (
              <GasScriptTab
                spreadsheetId={spreadsheetId}
                onChangeSpreadsheetId={handleChangeSpreadsheetId}
                gasUrl={gasUrl}
                onSyncGasUrl={fetchViaGasUrl}
                onSyncLiveSheet={() => fetchLiveSheet(spreadsheetId)}
                googleUser={googleUser}
                hasGoogleToken={hasGoogleToken}
                onGoogleSignIn={handleGoogleSignIn}
                onGoogleLogout={handleGoogleLogout}
                isLoading={isLoading}
                activeSourceMode={data.sourceMode}
              />
            )}
          </>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4">
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100">
              Data Spreadsheet Belum Dimuat
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              Hubungkan melalui Google Sign-In atau URL Google Apps Script (GAS) Web App pada tab
              Script GAS untuk memuat data penjualan.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('gas')}
              className="px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              Buka Pengaturan Sumber Data
            </button>
          </div>
        )}
      </main>

      <BottomTabBar activeTab={activeTab} onChangeTab={setActiveTab} />
    </div>
  );
}
