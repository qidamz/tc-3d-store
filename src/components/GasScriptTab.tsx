import { useMemo, useState } from 'react';
import { Copy, Check, Download, RefreshCw, LogOut, Link2, FileCode2, FileText } from 'lucide-react';
import type { User } from 'firebase/auth';
import { generateGasHtml, generateGasScript } from '../lib/gasTemplate';
import { DEFAULT_SPREADSHEET_ID } from '../lib/sheetParser';
import type { DataSourceMode } from '../types/sales';

interface GasScriptTabProps {
  spreadsheetId: string;
  onChangeSpreadsheetId: (id: string) => void;
  gasUrl: string;
  onSyncGasUrl: (url: string) => Promise<void>;
  onSyncLiveSheet: () => Promise<void>;
  googleUser: User | null;
  hasGoogleToken: boolean;
  onGoogleSignIn: () => Promise<void>;
  onGoogleLogout: () => Promise<void>;
  isLoading: boolean;
  activeSourceMode: DataSourceMode;
}

type ScriptFileTab = 'code' | 'html';

export function GasScriptTab({
  spreadsheetId,
  onChangeSpreadsheetId,
  gasUrl,
  onSyncGasUrl,
  onSyncLiveSheet,
  googleUser,
  hasGoogleToken,
  onGoogleSignIn,
  onGoogleLogout,
  isLoading,
  activeSourceMode,
}: GasScriptTabProps) {
  const [localSheetId, setLocalSheetId] = useState(spreadsheetId);
  const [localGasUrl, setLocalGasUrl] = useState(gasUrl);
  const [activeFile, setActiveFile] = useState<ScriptFileTab>('html');
  const [copiedCode, setCopiedCode] = useState(false);

  const scriptCode = useMemo(
    () => generateGasScript(localSheetId || DEFAULT_SPREADSHEET_ID),
    [localSheetId]
  );
  const htmlCode = useMemo(() => generateGasHtml(), []);

  const displayedContent = activeFile === 'code' ? scriptCode : htmlCode;
  const displayedFilename = activeFile === 'code' ? 'Code.gs' : 'Index.html';

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(displayedContent);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = displayedContent;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleDownloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-x-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
          <span>Google Apps Script &amp; Google Sheets API</span>
          <span aria-hidden="true">·</span>
          <span>
            Mode Aktif:{' '}
            {activeSourceMode === 'gas-webapp'
              ? 'GAS Web App'
              : activeSourceMode === 'google-oauth'
              ? 'Google Sheets OAuth'
              : 'Spreadsheet Live'}
          </span>
        </div>
        <h1 className="mt-1 text-2xl sm:text-4xl font-extrabold font-display tracking-tight text-neutral-950 dark:text-neutral-50">
          Script GAS Lengkap (Code.gs + Index.html)
        </h1>
      </div>

      {/* 2-Column Connection Options */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-extrabold font-display text-neutral-950 dark:text-neutral-100 pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">
            1. Koneksi Langsung Google Sheets
          </h2>
          <p className="text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            Aplikasi terhubung ke spreadsheet ID Anda. Jika spreadsheet bersifat privat, masuk
            dengan Google untuk membaca langsung via Google Sheets API.
          </p>

          <div>
            <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
              Spreadsheet ID
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={localSheetId}
                onChange={(e) => setLocalSheetId(e.target.value)}
                placeholder={DEFAULT_SPREADSHEET_ID}
                className="flex-1 px-3 py-2 min-h-[42px] rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-xs font-mono text-neutral-950 dark:text-neutral-100 focus:outline-none"
              />
              <button
                type="button"
                disabled={isLoading}
                onClick={async () => {
                  onChangeSpreadsheetId(localSheetId.trim() || DEFAULT_SPREADSHEET_ID);
                  await onSyncLiveSheet();
                }}
                className="brutal-btn inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[42px] rounded-lg bg-[#B9FF66] text-neutral-950 text-xs font-extrabold disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Muat Ulang Sheet</span>
              </button>
            </div>
          </div>

          <div className="pt-3 border-t-2 border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
            {googleUser && hasGoogleToken ? (
              <div className="flex items-center justify-between w-full gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-neutral-950 dark:text-neutral-100 truncate">
                    Terhubung: {googleUser.displayName || googleUser.email}
                  </div>
                  <div className="text-[11px] font-bold text-emerald-700 dark:text-[#B9FF66]">
                    Akses Google Sheets API aktif
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onGoogleLogout}
                  className="brutal-btn inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-white dark:bg-neutral-900 text-xs font-bold text-neutral-950 dark:text-neutral-100 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={isLoading}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                  </div>
                  <span>Sign in with Google</span>
                </div>
              </button>
            )}
          </div>
        </section>

        <section className="lg:col-span-6 brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-extrabold font-display text-neutral-950 dark:text-neutral-100 pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">
            2. Endpoint Web App Google Apps Script (GAS)
          </h2>
          <p className="text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
            Deploy langsung di GAS dengan <code className="font-mono font-bold">Code.gs</code> +{' '}
            <code className="font-mono font-bold">Index.html</code> di bawah, atau tempel URL{' '}
            <code className="font-mono font-bold">/exec?mode=api</code> di sini untuk sinkronisasi API.
          </p>

          <div>
            <label className="block text-xs font-bold text-neutral-700 dark:text-neutral-300 mb-1">
              URL Deployment Web App GAS
            </label>
            <input
              type="url"
              value={localGasUrl}
              onChange={(e) => setLocalGasUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec?mode=api"
              className="w-full px-3 py-2 min-h-[42px] rounded-lg border-2 border-neutral-950 dark:border-neutral-300 bg-[#F4F1EA] dark:bg-neutral-900 text-xs font-mono text-neutral-950 dark:text-neutral-100 focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={isLoading || !localGasUrl.trim()}
            onClick={() => onSyncGasUrl(localGasUrl.trim())}
            className="brutal-btn inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[42px] rounded-lg bg-[#FFE600] disabled:opacity-50 text-neutral-950 text-xs font-extrabold cursor-pointer"
          >
            <Link2 className="w-4 h-4" />
            <span>Hubungkan &amp; Tarik Data via GAS</span>
          </button>
        </section>
      </div>

      {/* Tailored Code.gs & Index.html Generator */}
      <section className="brutal-card rounded-xl bg-white dark:bg-[#1A1A1A] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b-2 border-neutral-950 dark:border-neutral-700">
          <div>
            <h2 className="text-base font-extrabold font-display text-neutral-950 dark:text-neutral-100">
              File Siap Deploy Langsung di Google Apps Script
            </h2>
            <p className="text-xs font-medium text-neutral-600 dark:text-neutral-400 mt-0.5">
              Sudah memakai desain Neo-Brutalism &amp; icon Table &amp; Cabinet yang sama persis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setActiveFile('code');
                  setCopiedCode(false);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border-2 cursor-pointer whitespace-nowrap ${
                  activeFile === 'code'
                    ? 'bg-[#B9FF66] text-neutral-950 border-neutral-950 shadow-[2px_2px_0px_0px_#0a0a0a]'
                    : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-950 dark:border-neutral-300'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>Code.gs</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveFile('html');
                  setCopiedCode(false);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border-2 cursor-pointer whitespace-nowrap ${
                  activeFile === 'html'
                    ? 'bg-[#B9FF66] text-neutral-950 border-neutral-950 shadow-[2px_2px_0px_0px_#0a0a0a]'
                    : 'bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-950 dark:border-neutral-300'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Index.html</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              className="brutal-btn inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#FFE600] text-xs font-extrabold text-neutral-950 cursor-pointer whitespace-nowrap"
            >
              {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedCode ? `${displayedFilename} Tersalin!` : `Salin ${displayedFilename}`}</span>
            </button>

            <button
              type="button"
              onClick={() => handleDownloadFile(displayedFilename, displayedContent)}
              className="brutal-btn inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-neutral-950 dark:bg-[#B9FF66] text-white dark:text-neutral-950 text-xs font-extrabold cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Unduh {displayedFilename}</span>
            </button>
          </div>
        </div>

        {/* 4-Step GAS Guide */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-neutral-800 dark:text-neutral-200 bg-[#F4F1EA] dark:bg-neutral-950 border-2 border-neutral-950 dark:border-neutral-700 rounded-lg p-4">
          <div>
            <div className="font-extrabold">1. Buka Apps Script</div>
            <p className="mt-0.5">Di Google Spreadsheet klik Ekstensi → Apps Script.</p>
          </div>
          <div>
            <div className="font-extrabold">2. Isi Code.gs</div>
            <p className="mt-0.5">Salin tab Code.gs lalu tempel menggantikan kode lama.</p>
          </div>
          <div>
            <div className="font-extrabold">3. Buat Index.html</div>
            <p className="mt-0.5">Klik ikon + → HTML → beri nama Index → tempel isi Index.html.</p>
          </div>
          <div>
            <div className="font-extrabold">4. Deploy Web App</div>
            <p className="mt-0.5">Deploy → New deployment → Web app → buka URL di HP/browser.</p>
          </div>
        </div>

        <div className="rounded-lg bg-neutral-950 text-neutral-100 p-4 overflow-x-auto max-h-[480px] border-2 border-neutral-950 dark:border-neutral-300">
          <pre className="text-xs font-mono leading-relaxed">{displayedContent}</pre>
        </div>
      </section>
    </div>
  );
}
