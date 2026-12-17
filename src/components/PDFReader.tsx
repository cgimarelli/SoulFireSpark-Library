import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  BookOpen,
} from 'lucide-react';
import { DriveFile } from '../types/drive';
import {
  getReaderTheme,
  saveReaderTheme,
} from '../services/storage';

interface PDFReaderProps {
  file: DriveFile;
  initialPage?: number;
  onClose: () => void;
}

export const PDFReader: React.FC<PDFReaderProps> = ({
  file,
  onClose,
}) => {
  const [theme, setTheme] = useState<'parchment' | 'dark' | 'light'>(() =>
    getReaderTheme()
  );
  const [isFullscreen, setIsFullscreen] = useState(false);

  const cleanTitle = file.name.replace(/\.pdf$/i, '');
  const previewUrl = `https://drive.google.com/file/d/${file.id}/preview`;

  // Keyboard navigation for closing
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const toggleTheme = (newTheme: 'parchment' | 'dark' | 'light') => {
    setTheme(newTheme);
    saveReaderTheme(newTheme);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const themeClasses = {
    parchment: 'bg-[#120e1c] text-[#ede9f5]',
    dark: 'bg-[#09070e] text-[#e4e4e7]',
    light: 'bg-[#1e192c] text-[#ffffff]',
  };

  const frameBorderThemes = {
    parchment: 'border-[#a548ff]/40 shadow-[0_20px_50px_rgba(93,42,91,0.5)]',
    dark: 'border-[#00c4cc]/40 shadow-[0_20px_50px_rgba(0,147,174,0.4)]',
    light: 'border-[#ffbd59]/40 shadow-[0_20px_50px_rgba(255,189,89,0.3)]',
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col select-none overflow-hidden animate-in fade-in duration-200 ${themeClasses[theme]}`}
    >
      {/* Top Reader Navigation Bar */}
      <header className="h-14 px-4 bg-[#100d18]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between text-stone-200 z-30 shrink-0">
        {/* Left: Return to Shelf & Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6422b8]/80 hover:bg-[#6422b8] border border-[#a548ff]/50 text-white text-xs font-semibold transition-all cursor-pointer shadow-md group"
            title="Return to Bookshelf (Esc)"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform text-[#ffbd59]" />
            <span>Bookshelf</span>
          </button>

          <div className="min-w-0 border-l border-white/10 pl-3">
            <h2 className="text-xs sm:text-sm font-serif-title font-bold text-white truncate max-w-[220px] sm:max-w-md md:max-w-lg">
              {cleanTitle}
            </h2>
            <div className="flex items-center gap-2 text-[10px] text-stone-400 font-sans">
              <span>In-App Reader</span>
              {file.size && <span>&bull; {file.size}</span>}
              <span className="text-[#00c4cc] font-medium">&bull; Read-Only</span>
            </div>
          </div>
        </div>

        {/* Right: Controls & Themes */}
        <div className="flex items-center gap-2">
          {/* Theme selector */}
          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-[#181324] border border-white/10">
            <button
              onClick={() => toggleTheme('parchment')}
              className={`w-5 h-5 rounded-full border transition-all cursor-pointer ${
                theme === 'parchment'
                  ? 'border-[#a548ff] ring-2 ring-[#a548ff]/50 scale-110'
                  : 'border-white/20 opacity-60'
              }`}
              style={{ backgroundColor: '#5d2a5b' }}
              title="Royal Plum Theater"
            />
            <button
              onClick={() => toggleTheme('dark')}
              className={`w-5 h-5 rounded-full border transition-all cursor-pointer ${
                theme === 'dark'
                  ? 'border-[#00c4cc] ring-2 ring-[#00c4cc]/50 scale-110'
                  : 'border-white/20 opacity-60'
              }`}
              style={{ backgroundColor: '#09070e' }}
              title="Midnight Dark Theater"
            />
            <button
              onClick={() => toggleTheme('light')}
              className={`w-5 h-5 rounded-full border transition-all cursor-pointer ${
                theme === 'light'
                  ? 'border-[#ffbd59] ring-2 ring-[#ffbd59]/50 scale-110'
                  : 'border-white/20 opacity-60'
              }`}
              style={{ backgroundColor: '#6422b8' }}
              title="Electric Indigo Theater"
            />
          </div>

          {/* Fullscreen button */}
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-lg hover:bg-white/5 text-stone-400 hover:text-white transition-colors cursor-pointer"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4 text-[#ffbd59]" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Document Reading Frame */}
      <main className="flex-1 p-2 sm:p-4 md:p-6 flex items-center justify-center overflow-hidden">
        <div
          className={`w-full h-full max-w-6xl rounded-xl overflow-hidden border bg-black transition-all ${frameBorderThemes[theme]}`}
        >
          <iframe
            src={previewUrl}
            title={cleanTitle}
            className="w-full h-full border-0 block"
            allow="autoplay"
          />
        </div>
      </main>

      {/* Bottom Info Bar */}
      <footer className="h-8 px-4 bg-[#0a0810] border-t border-white/10 flex items-center justify-between text-[11px] text-stone-400 shrink-0">
        <div className="flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5 text-[#00c4cc]" />
          <span>Interactive Document Reader &bull; Full-text search available inside viewer</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-stone-500 hidden sm:inline">Press ESC to return to shelf</span>
          <span className="font-semibold text-[#ffbd59]">Strictly Read-Only</span>
        </div>
      </footer>
    </div>
  );
};
