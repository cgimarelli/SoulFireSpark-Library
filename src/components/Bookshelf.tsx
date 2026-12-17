import React, { useState, useEffect, useRef } from 'react';
import { BookOpen, ArrowUpLeft } from 'lucide-react';
import { DriveFile } from '../types/drive';
import { BookCoverDisplay } from './BookCoverDisplay';
import { BookSpine } from './BookSpine';
import { FolderBox } from './FolderBox';

interface BookshelfProps {
  items: DriveFile[];
  viewMode: 'shelf' | 'spine' | 'display';
  thumbnails: Record<string, string>;
  onOpenFile: (file: DriveFile) => void;
  onOpenFolder: (folder: DriveFile) => void;
  onNavigateUp?: () => void;
  canNavigateUp: boolean;
  folderName: string;
  isLoading: boolean;
}

function chunkPdfs(list: DriveFile[], size: number): DriveFile[][] {
  const chunks: DriveFile[][] = [];
  for (let i = 0; i < list.length; i += size) {
    chunks.push(list.slice(i, i + size));
  }
  return chunks;
}

export const Bookshelf: React.FC<BookshelfProps> = ({
  items,
  viewMode,
  thumbnails,
  onOpenFile,
  onOpenFolder,
  onNavigateUp,
  canNavigateUp,
  folderName,
  isLoading,
}) => {
  const shelfContainerRef = useRef<HTMLDivElement>(null);
  const [booksPerRow, setBooksPerRow] = useState<number>(14);

  useEffect(() => {
    const calculateBooksPerRow = () => {
      // Use container width or window inner width as fallback
      const width = shelfContainerRef.current?.clientWidth || window.innerWidth;
      const isMobile = width < 640;
      // Average spine width including gap
      const avgSpineWidth = isMobile ? 48 : 58;
      const availableWidth = Math.max(260, width - (isMobile ? 24 : 48));
      const calculated = Math.max(4, Math.floor(availableWidth / avgSpineWidth));
      setBooksPerRow(calculated);
    };

    calculateBooksPerRow();

    if (shelfContainerRef.current) {
      const observer = new ResizeObserver(() => {
        calculateBooksPerRow();
      });
      observer.observe(shelfContainerRef.current);
      return () => observer.disconnect();
    } else {
      window.addEventListener('resize', calculateBooksPerRow);
      return () => window.removeEventListener('resize', calculateBooksPerRow);
    }
  }, []);

  // Separate subfolders and PDFs. Filter out internal/hidden folders starting with _ or .
  const visibleFolders = items.filter(
    (item) => item.isFolder && !item.name.startsWith('_') && !item.name.startsWith('.')
  );
  const pdfs = items.filter((item) => !item.isFolder);

  if (isLoading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-full border-4 border-[#6422b8]/30 border-t-[#00c4cc] animate-spin mb-4 shadow-[0_0_20px_rgba(0,196,204,0.3)]" />
        <p className="font-baron text-[#ffbd59] text-base font-semibold tracking-wider">
          Illuminating the shelves...
        </p>
        <p className="text-stone-400 text-xs mt-1 font-baron">Reading archive collection</p>
      </div>
    );
  }

  // Truly empty folder with neither folders nor PDFs
  if (visibleFolders.length === 0 && pdfs.length === 0) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 rounded-2xl bg-[#130f1c]/90 border border-white/10 text-center shadow-2xl">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#5d2a5b]/40 border border-[#a548ff]/40 flex items-center justify-center text-[#ffbd59] mb-4 shadow-lg">
          <BookOpen className="w-8 h-8" />
        </div>
        <h3 className="text-base font-baron font-bold text-stone-100 mb-2 tracking-wide uppercase">
          This Shelf Is Empty
        </h3>
        <p className="text-stone-400 text-xs leading-relaxed mb-6 font-baron">
          No documents or subfolders were found in &ldquo;{folderName}&rdquo;.
        </p>
        {canNavigateUp && onNavigateUp && (
          <button
            onClick={onNavigateUp}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6422b8]/80 hover:bg-[#6422b8] border border-[#a548ff]/50 text-white text-xs font-baron font-semibold shadow-md transition-all cursor-pointer"
          >
            <ArrowUpLeft className="w-4 h-4 text-[#00c4cc]" />
            <span>Return to All Shelves</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`pb-16 ${canNavigateUp ? 'space-y-10' : 'space-y-0'}`}>
      {/* Shelf Header & Navigation Bar (only when inside a folder) */}
      {canNavigateUp && onNavigateUp && (
        <div className="flex items-center justify-start px-1 pb-2">
          <button
            onClick={onNavigateUp}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#241a33] hover:bg-[#382650] border border-[#a548ff]/40 text-[#ffbd59] hover:text-white text-xs font-baron tracking-wider cursor-pointer transition-all shadow-md group"
          >
            <ArrowUpLeft className="w-4 h-4 text-[#00c4cc] group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to All Shelves</span>
          </button>
        </div>
      )}

      {/* 1. Subfolders Section (if any visible folders exist) */}
      {visibleFolders.length > 0 && (
        <div className="space-y-0 w-full">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-0 w-full overflow-hidden mb-0">
            {visibleFolders.map((folder) => (
              <FolderBox key={folder.id} folder={folder} onOpenFolder={onOpenFolder} />
            ))}
          </div>

          <div className="wood-shelf-plank h-5 w-full relative z-20 shadow-md" />
          <div className="wood-shelf-under h-3 w-full -mt-0.5 shadow-xl" />
        </div>
      )}

      {/* 2. PDF Books Section (only shown when inside a category shelf, never at the bottom of the main page) */}
      {pdfs.length > 0 && canNavigateUp && (
        <div className="space-y-4 pt-2">
          {viewMode === 'spine' ? (
            <div ref={shelfContainerRef} className="space-y-10">
              {chunkPdfs(pdfs, booksPerRow).map((chunk, shelfIdx) => (
                <div key={`shelf-${shelfIdx}`} className="pt-2">
                  <div className="flex items-end justify-start gap-1 sm:gap-2 px-2 sm:px-4 overflow-x-auto pb-0 min-h-[19rem]">
                    {chunk.map((file, fileIdx) => (
                      <BookSpine
                        key={file.id}
                        file={file}
                        onOpen={onOpenFile}
                        index={shelfIdx * booksPerRow + fileIdx}
                      />
                    ))}
                  </div>
                  <div className="wood-shelf-plank h-5 rounded-sm relative z-20 shadow-md" />
                  <div className="wood-shelf-under h-3 -mt-0.5 rounded-b-sm shadow-xl" />
                </div>
              ))}
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
                {pdfs.map((file) => (
                  <BookCoverDisplay
                    key={file.id}
                    file={file}
                    thumbnailUrl={thumbnails[file.id]}
                    onOpen={onOpenFile}
                  />
                ))}
              </div>
              <div className="wood-shelf-plank h-5 rounded-sm relative z-20 shadow-md mt-6" />
              <div className="wood-shelf-under h-3 -mt-0.5 rounded-b-sm shadow-xl" />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
