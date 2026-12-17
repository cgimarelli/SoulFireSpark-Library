import React, { useState } from 'react';
import { Bookmark, Clock, Eye, FileText } from 'lucide-react';
import { DriveFile } from '../types/drive';

interface BookSpineProps {
  file: DriveFile;
  onOpen: (file: DriveFile) => void;
  index: number;
}

export const BookSpine: React.FC<BookSpineProps> = ({ file, onOpen, index }) => {
  const [isHovered, setIsHovered] = useState(false);

  // Realistic height and thickness variations
  const heights = ['h-64', 'h-72', 'h-68', 'h-76', 'h-64', 'h-70'];
  const widths = ['w-10 sm:w-12', 'w-12 sm:w-14', 'w-11 sm:w-13', 'w-14 sm:w-16'];
  const heightClass = heights[index % heights.length];
  const widthClass = widths[index % widths.length];

  const formattedSize = file.size
    ? `${(parseInt(file.size, 10) / (1024 * 1024)).toFixed(1)} MB`
    : 'PDF';

  const cleanTitle = file.name.replace(/\.pdf$/i, '');
  const spineColor = file.spineColor || '#5d2a5b';

  return (
    <div
      className="relative flex flex-col justify-end items-center group cursor-pointer select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onOpen(file)}
    >
      {/* Book Spine */}
      <div
        className={`book-spine ${heightClass} ${widthClass} rounded-t-sm shadow-2xl relative flex flex-col justify-between items-center py-4 px-1.5 border-t border-r border-l border-white/20`}
        style={{
          backgroundColor: spineColor,
        }}
      >
        {/* Spine lighting & texture overlay */}
        <div className="book-spine-groove absolute inset-0 pointer-events-none rounded-t-sm" />

        {/* Top Gold & Neon Foil Bands */}
        <div className="w-full flex flex-col gap-1 z-10 opacity-85">
          <div className="w-full h-0.5 bg-gradient-to-r from-[#ffbd59] via-[#ffa53b] to-[#ff751f]" />
          <div className="w-full h-0.5 bg-gradient-to-r from-[#4ca7cf] via-[#00c4cc] to-[#a548ff]" />
        </div>

        {/* Vertical Title (Embossed Gold Foil) */}
        <div className="z-10 flex-1 flex items-center justify-center overflow-hidden my-3 w-full">
          <span
            className="text-[11px] sm:text-xs font-serif-title font-semibold tracking-wider text-[#ffbd59] [writing-mode:vertical-rl] rotate-180 uppercase truncate max-h-[85%] drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"
            title={cleanTitle}
          >
            {cleanTitle}
          </span>
        </div>

        {/* Bottom Gold Ornament & Bands */}
        <div className="w-full flex flex-col items-center gap-1 z-10 opacity-85">
          <div className="w-2 h-2 rotate-45 border border-[#ffbd59] bg-[#0d0b12]" />
          <div className="w-full h-0.5 bg-gradient-to-r from-[#ff751f] via-[#ffa53b] to-[#ffbd59]" />
        </div>

        {/* Bookmark ribbon hanging below the book if read recently */}
        {file.lastReadPage && (
          <div
            className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-3 h-5 bg-[#fe2c55] shadow-lg z-20"
            style={{
              clipPath: 'polygon(0 0, 100% 0, 100% 85%, 50% 100%, 0 85%)',
            }}
            title={`Last read page ${file.lastReadPage}`}
          />
        )}
      </div>

      {/* Hover Information Plaque */}
      {isHovered && (
        <div className="absolute bottom-[105%] left-1/2 -translate-x-1/2 z-50 w-64 bg-[#130f1c] border border-[#a548ff]/50 rounded-xl p-3.5 shadow-2xl pointer-events-none animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-start gap-2.5 mb-2">
            <div
              className="p-2 rounded-lg border text-white shrink-0"
              style={{
                backgroundColor: `${spineColor}40`,
                borderColor: spineColor,
              }}
            >
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-serif-title font-bold text-stone-100 leading-snug line-clamp-2">
                {cleanTitle}
              </h4>
              <p className="text-[10px] text-[#4ca7cf] font-sans mt-0.5">{formattedSize}</p>
            </div>
          </div>

          {file.lastReadPage ? (
            <div className="flex items-center gap-1.5 text-[11px] text-[#00c4cc] bg-[#00c4cc]/10 px-2 py-1 rounded border border-[#00c4cc]/40 mb-2">
              <Bookmark className="w-3 h-3 fill-current" />
              <span>Resume at page {file.lastReadPage}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-[10px] text-stone-400 mb-2">
              <Clock className="w-3 h-3 text-stone-500" />
              <span>Click to open reader</span>
            </div>
          )}

          <div className="flex items-center justify-between text-[10px] text-stone-400 border-t border-white/10 pt-2">
            <span>Read-only document</span>
            <span className="text-[#ffbd59] flex items-center gap-1 font-medium">
              <Eye className="w-3 h-3" /> Read In-App
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
