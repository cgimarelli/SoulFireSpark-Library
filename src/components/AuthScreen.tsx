import React from 'react';
import { BookOpen, ShieldCheck, FolderGit2, Search, BookMarked, AlertTriangle, ExternalLink, RotateCcw } from 'lucide-react';
import { DEFAULT_FOLDER_ID } from '../services/drive';

interface AuthScreenProps {
  onSignIn: () => Promise<void>;
  isLoading: boolean;
  error?: string | null;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onSignIn,
  isLoading,
  error,
}) => {
  const isPopupBlocked =
    error === 'popup-blocked' ||
    (typeof error === 'string' && error.toLowerCase().includes('popup-blocked'));

  return (
    <div className="min-h-screen wood-wall-bg flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient background library glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-amber-900/20 via-transparent to-black pointer-events-none" />

      {/* Main Library Entrance Card */}
      <div className="max-w-xl w-full bg-[#201814]/95 backdrop-blur-md border border-amber-900/40 rounded-2xl shadow-2xl p-8 sm:p-10 relative z-10 text-center">
        {/* Emblem */}
        <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-700 via-amber-800 to-amber-950 border border-amber-500/40 flex items-center justify-center shadow-lg mb-6 shadow-amber-950/50">
          <BookOpen className="w-10 h-10 text-amber-200" />
        </div>

        {/* Title */}
        <h1 className="text-3xl sm:text-4xl font-serif-title font-bold text-amber-100 mb-2 tracking-wide">
          SoulFireSpark Library
        </h1>
        <p className="text-amber-300/80 font-body-serif italic text-base sm:text-lg mb-6">
           Bookshelf &amp; PDF Reader
        </p>

        <p className="text-stone-300 text-sm leading-relaxed mb-6">
          Connect your Google account to browse the designated Drive folder in an authentic bookshelf format. Read PDFs directly in-app with full-text search, subject indexing, and bookmarking.
        </p>

        {/* Features badge list */}
        <div className="grid grid-cols-2 gap-3 mb-8 text-left text-xs text-stone-300">
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-stone-900/60 border border-stone-800">
            <BookMarked className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Spine &amp; Cover Bookshelf</span>
          </div>
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-stone-900/60 border border-stone-800">
            <Search className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Full-Text &amp; Subject Search</span>
          </div>
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-stone-900/60 border border-stone-800">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Read-Only &bull; No Downloads</span>
          </div>
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-stone-900/60 border border-stone-800">
            <FolderGit2 className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Subfolder Shelves</span>
          </div>
        </div>

        {/* Target Folder Info */}
        <div className="mb-6 p-3 rounded-lg bg-amber-950/30 border border-amber-800/40 text-xs text-amber-200/90 text-left flex items-start gap-2.5">
          <span className="font-semibold text-amber-300 whitespace-nowrap">Target Folder:</span>
          <span className="font-mono text-stone-400 truncate" title={DEFAULT_FOLDER_ID}>
            {DEFAULT_FOLDER_ID}
          </span>
        </div>

        {/* Pop-up blocked instructions banner */}
        {isPopupBlocked ? (
          <div className="mb-6 p-4 rounded-xl bg-amber-950/80 border-2 border-amber-600/80 text-left shadow-xl animate-in fade-in duration-200">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-900/90 text-amber-200 shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5 text-amber-300" />
              </div>
              <div className="text-xs text-amber-100 space-y-2.5">
                <p className="font-bold text-sm text-amber-200">
                  Browser Pop-Up Was Blocked
                </p>
                <p className="text-stone-300 text-xs leading-relaxed">
                  Your browser blocked the Google Sign-In window. To enable it:
                </p>
                <div className="bg-black/50 p-3 rounded-lg border border-amber-800/60 space-y-2 text-[12px] text-stone-200">
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-amber-800/80 text-amber-200 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      Look at your browser&apos;s address bar at the top right for the <strong>Pop-up blocked</strong> icon (<span className="text-red-400">🚫</span> or <strong>🗗</strong>).
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-amber-800/80 text-amber-200 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      Click it, select <strong>&ldquo;Always allow pop-ups and redirects from this site&rdquo;</strong>, and click <strong>Done</strong>.
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-amber-800/80 text-amber-200 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                      3
                    </span>
                    <span>
                      Click the button below to open the Google Sign-In window.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : error ? (
          <div className="mb-6 p-3 rounded-lg bg-red-950/50 border border-red-800 text-red-200 text-xs text-left">
            {error}
          </div>
        ) : null}

        {/* Google Sign-in button */}
        <div className="flex flex-col items-center justify-center gap-3">
          <button
            onClick={onSignIn}
            type="button"
            className="gsi-material-button w-full sm:w-auto px-6 py-3 cursor-pointer transition-all hover:scale-[1.02] shadow-md active:scale-95"
          >
            <div className="gsi-material-button-icon">
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                <path fill="none" d="M0 0h48v48H0z"></path>
              </svg>
            </div>
            <span className="gsi-material-button-contents font-medium">
              {isPopupBlocked
                ? 'Retry Opening Sign-In Window'
                : isLoading
                ? 'Opening Sign-In Window...'
                : 'Sign in with Google'}
            </span>
          </button>

          <p className="text-[11px] text-stone-500 mt-2">
            DriveShelf requests read-only permission to view your specified folder and open PDFs in the reader.
          </p>
        </div>
      </div>
    </div>
  );
};
