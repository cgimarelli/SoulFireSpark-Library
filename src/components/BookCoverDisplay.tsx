import React from 'react';
import { BookOpen, Bookmark, Eye } from 'lucide-react';
import { DriveFile } from '../types/drive';

interface BookCoverDisplayProps {
  file: DriveFile;
  thumbnailUrl?: string;
  onOpen: (file: DriveFile) => void;
}

export const BookCoverDisplay: React.FC<BookCoverDisplayProps> = ({
  file,
  thumbnailUrl,
  onOpen,
}) => {
  const cleanTitle = file.name.replace(/\.pdf$/i, '');
  const formattedSize = file.size
    ? `${(parseInt(file.size, 10) / (1024 * 1024)).toFixed(1)} MB`
    : 'PDF Document';
  const coverBg = file.spineColor || '#5d2a5b';

  return (
    <div
      onClick={() => onOpen(file)}
      className="group relative flex flex-col cursor-pointer select-none transition-all duration-300 hover:-translate-y-2"
    >
      {/* 3D Book Container */}
      <div className="relative aspect-[3/4.2] w-full rounded-r-lg rounded-l-sm overflow-hidden shadow-2xl border-l-4 border-black/50 transition-shadow group-hover:shadow-[0_20px_35px_-5px_rgba(0,0,0,0.9)] bg-[#120f1a] flex flex-col justify-between">
        {/* Cover Image or Fallback Cover Art */}
        {thumbnailUrl ? (
          <div className="absolute inset-0 z-0">
            <img
              src={thumbnailUrl}
              alt={cleanTitle}
              className="w-full h-full object-cover object-top opacity-95 group-hover:scale-105 transition-transform duration-500"
            />
            {/* Dark gradient overlay for readable title */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent" />
          </div>
        ) : (
          <div
            className="absolute inset-0 z-0 p-4 flex flex-col justify-between"
            style={{
              backgroundColor: coverBg,
              backgroundImage:
                'radial-gradient(circle at 50% 25%, rgba(255,255,255,0.12) 0%, transparent 75%)',
            }}
          >
            {/* Modern Geometric Cover Border */}
            <div className="absolute inset-2 border border-white/20 rounded pointer-events-none flex flex-col justify-between p-2">
              <div className="flex justify-between text-[9px] text-[#ffbd59]">
                <span>&diams;</span>
                <span>&diams;</span>
              </div>
              <div className="flex justify-between text-[9px] text-[#00c4cc]">
                <span>&diams;</span>
                <span>&diams;</span>
              </div>
            </div>

            <div className="relative z-10 pt-4 text-center">
              <div className="w-10 h-10 mx-auto rounded-full border border-white/25 bg-black/40 flex items-center justify-center mb-3 shadow-md">
                <BookOpen className="w-5 h-5 text-[#ffbd59]" />
              </div>
              <h3 className="text-xs font-baron font-bold text-white line-clamp-3 leading-snug drop-shadow-sm uppercase tracking-wide">
                {cleanTitle}
              </h3>
            </div>

            <div className="relative z-10 text-center pb-2">
              <div className="w-8 h-0.5 mx-auto bg-[#ffbd59] mb-2 rounded-full" />
              <p className="text-[10px] uppercase tracking-wider text-stone-200 font-sans">
                {file.subject || 'Document'}
              </p>
            </div>
          </div>
        )}

        {/* Spine Crease Shading on Left */}
        <div className="absolute top-0 bottom-0 left-0 w-3 bg-gradient-to-r from-black/60 via-black/20 to-transparent z-10 pointer-events-none" />

        {/* Top Badges */}
        <div className="relative z-10 p-2.5 flex justify-between items-start">
          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-black/70 backdrop-blur-sm text-stone-200 border border-white/10">
            {formattedSize}
          </span>
          {file.lastReadPage && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-[#fe2c55]/90 text-white border border-[#fe2c55] shadow-sm backdrop-blur-sm">
              <Bookmark className="w-3 h-3 fill-current" />
              p. {file.lastReadPage}
            </span>
          )}
        </div>

        {/* Bottom Title Bar (Visible over thumbnails) */}
        <div className="relative z-10 p-3 bg-gradient-to-t from-black via-black/85 to-transparent pt-6">
          <h4 className="text-xs font-serif-title font-bold text-stone-100 line-clamp-2 leading-tight group-hover:text-[#ffbd59] transition-colors">
            {cleanTitle}
          </h4>
          <div className="flex items-center justify-between mt-1 text-[10px] text-stone-400">
            <span>Read In-App</span>
            <span className="text-[#00c4cc] font-medium flex items-center gap-1 group-hover:underline">
              <Eye className="w-3 h-3" /> Read
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
