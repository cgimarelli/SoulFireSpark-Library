import React from 'react';
import {
  BookOpen,
  Search,
  FolderTree,
  AlignJustify,
  Grid,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { BreadcrumbItem } from '../types/drive';

interface HeaderProps {
  breadcrumbs: BreadcrumbItem[];
  onNavigateBreadcrumb: (index: number) => void;
  viewMode: 'shelf' | 'spine' | 'display';
  onChangeViewMode: (mode: 'shelf' | 'spine' | 'display') => void;
  onOpenSearch: () => void;
  onOpenFolderModal: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  currentFolderName: string;
}

export const Header: React.FC<HeaderProps> = ({
  breadcrumbs,
  onNavigateBreadcrumb,
  viewMode,
  onChangeViewMode,
  onOpenSearch,
  onRefresh,
  isRefreshing,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#100d18]/95 backdrop-blur-md border-b border-white/10 shadow-2xl text-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        {/* Left: Brand & Breadcrumbs */}
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <div
            onClick={() => onNavigateBreadcrumb(0)}
            className="flex items-center gap-2 cursor-pointer group shrink-0"
            title="Return to Main Archive"
          >
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#a548ff] via-[#6422b8] to-[#5d2a5b] border border-[#a548ff]/50 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
              <BookOpen className="w-5 h-5 text-[#ffbd59]" />
            </div>
            <div className="hidden md:block">
              <span className="font-baron font-bold text-base tracking-wider text-white group-hover:text-[#ffbd59] transition-colors">
                SoulFireSpark Library
              </span>
              <span className="block text-[9px] text-[#ffbd59] uppercase tracking-widest -mt-0.5 font-baron font-semibold">
                PDF Resources
              </span>
            </div>
          </div>

          {/* Breadcrumb Trail */}
          <nav className="flex items-center gap-1.5 overflow-x-auto py-1 text-xs text-stone-400 font-medium">
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <div key={crumb.id + idx} className="flex items-center gap-1.5 shrink-0">
                  {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-stone-600 shrink-0" />}
                  <button
                    onClick={() => onNavigateBreadcrumb(idx)}
                    disabled={isLast}
                    className={`px-2.5 py-1 rounded-md transition-colors max-w-[140px] sm:max-w-[200px] truncate ${
                      isLast
                        ? 'text-[#ffbd59] font-semibold bg-[#5d2a5b]/40 border border-[#a548ff]/40 cursor-default shadow-sm'
                        : 'hover:text-white hover:bg-white/5 text-stone-400 cursor-pointer'
                    }`}
                    title={crumb.name}
                  >
                    {crumb.name}
                  </button>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Right: Search, View Mode, Refresh */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Quick Search Trigger */}
          <button
            onClick={onOpenSearch}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#181324] hover:bg-[#201a30] border border-white/10 hover:border-[#00c4cc]/50 text-stone-300 text-xs shadow-inner transition-all cursor-pointer"
            title="Search documents across all archive shelves (/ or Cmd+K)"
          >
            <Search className="w-3.5 h-3.5 text-[#00c4cc]" />
            <span className="hidden sm:inline">Search Archive...</span>
            <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-black/40 border border-white/10 rounded text-stone-400">
              /
            </kbd>
          </button>

          {/* View Mode Switcher */}
          <div className="flex items-center p-0.5 rounded-lg bg-[#181324] border border-white/10 text-stone-400">
            <button
              onClick={() => onChangeViewMode('shelf')}
              className={`p-1.5 rounded transition-all cursor-pointer ${
                viewMode === 'shelf'
                  ? 'bg-[#6422b8] text-white shadow-sm'
                  : 'hover:text-white'
              }`}
              title="Shelf View"
            >
              <FolderTree className="w-4 h-4" />
            </button>
            <button
              onClick={() => onChangeViewMode('spine')}
              className={`p-1.5 rounded transition-all cursor-pointer ${
                viewMode === 'spine'
                  ? 'bg-[#6422b8] text-white shadow-sm'
                  : 'hover:text-white'
              }`}
              title="Spine View (Traditional Bookshelf)"
            >
              <AlignJustify className="w-4 h-4 rotate-90" />
            </button>
            <button
              onClick={() => onChangeViewMode('display')}
              className={`p-1.5 rounded transition-all cursor-pointer ${
                viewMode === 'display'
                  ? 'bg-[#6422b8] text-white shadow-sm'
                  : 'hover:text-white'
              }`}
              title="Cover Display View"
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>

          {/* Refresh button */}
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="p-2 rounded-lg bg-[#181324] hover:bg-[#201a30] border border-white/10 text-stone-300 transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh shelf contents"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#00c4cc]' : ''}`} />
          </button>
        </div>
      </div>
    </header>
  );
};
