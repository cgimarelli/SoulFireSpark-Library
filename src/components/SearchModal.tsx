import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  X,
  FileText,
  Folder,
  ArrowRight,
} from 'lucide-react';
import { DriveFile } from '../types/drive';
import { searchDrive } from '../services/drive';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentFiles: DriveFile[];
  folderId: string;
  onSelectResult: (file: DriveFile) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  currentFiles,
  onSelectResult,
}) => {
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [driveResults, setDriveResults] = useState<DriveFile[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setDriveResults([]);
    }
  }, [isOpen]);

  // Handle live search across entire archive
  useEffect(() => {
    if (!query.trim()) {
      setDriveResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchDrive(query.trim());
        setDriveResults(results);
      } catch (err) {
        console.warn('Drive search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  // Local filter for loaded items
  const localFiltered = currentFiles.filter((file) => {
    if (!query.trim()) return false;
    const q = query.toLowerCase();
    const nameMatch = file.name.toLowerCase().includes(q);
    const subjectMatch = (file.subject || '').toLowerCase().includes(q);
    return nameMatch || subjectMatch;
  });

  // Combine and deduplicate
  const combinedMap = new Map<string, DriveFile>();
  localFiltered.forEach((f) => combinedMap.set(f.id, f));
  driveResults.forEach((f) => {
    if (!combinedMap.has(f.id)) combinedMap.set(f.id, f);
  });
  const allResults = Array.from(combinedMap.values());

  const highlightMatch = (text: string, highlight: string) => {
    if (!highlight.trim()) return text;
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === highlight.toLowerCase() ? (
            <mark key={i} className="bg-[#ffbd59] text-black font-semibold px-0.5 rounded">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div
        className="max-w-2xl w-full bg-[#120f1b] border border-[#a548ff]/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-4 border-b border-white/10 bg-[#181324] flex items-center gap-3">
          <Search className="w-5 h-5 text-[#00c4cc] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search subjects, documents, or subfolders across archive..."
            className="w-full bg-transparent text-white placeholder-stone-400 text-sm sm:text-base outline-none font-medium"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-stone-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="px-2 py-1 text-xs text-stone-400 hover:text-white border border-white/10 rounded bg-black/40"
          >
            ESC
          </button>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {!query.trim() ? (
            <div className="py-12 text-center text-stone-400 text-xs">
              <Search className="w-8 h-8 text-[#a548ff]/60 mx-auto mb-2" />
              <p>Type a topic, book title, or folder name to search across the entire library.</p>
            </div>
          ) : allResults.length === 0 && !isSearching ? (
            <div className="py-12 text-center text-stone-400 text-xs">
              <p className="font-baron text-[#ffbd59] text-sm mb-1 uppercase tracking-wider">No matching documents</p>
              <p className="text-stone-500">
                No files matched &ldquo;{query}&rdquo;.
              </p>
            </div>
          ) : (
            allResults.map((file) => {
              const cleanTitle = file.name.replace(/\.pdf$/i, '');
              const isPdf = !file.isFolder;

              return (
                <div
                  key={file.id}
                  onClick={() => {
                    onSelectResult(file);
                    onClose();
                  }}
                  className="group flex items-start justify-between p-3 rounded-xl bg-[#181324]/70 hover:bg-[#5d2a5b]/40 border border-white/10 hover:border-[#a548ff]/60 transition-all cursor-pointer shadow-sm"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-[#6422b8]/40 border border-[#a548ff]/30 text-[#00c4cc] shrink-0 mt-0.5">
                      {isPdf ? <FileText className="w-4 h-4" /> : <Folder className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-serif-title font-semibold text-stone-100 group-hover:text-white truncate">
                        {highlightMatch(cleanTitle, query)}
                      </h4>
                      <p className="text-xs text-stone-400 mt-0.5">
                        {isPdf ? (
                          <span className="text-[#4ca7cf] font-mono text-[11px]">
                            PDF Document {file.size ? `• ${file.size}` : ''}
                          </span>
                        ) : (
                          <span className="text-[#ffbd59] text-[11px]">Subfolder archive</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pl-3 shrink-0 text-xs text-[#ffbd59] opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="font-medium">{isPdf ? 'Open in Reader' : 'Explore'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="px-4 py-2.5 bg-[#0a0810] border-t border-white/10 text-[11px] text-stone-400 flex justify-between items-center">
          <span>Read-only archive search &bull; No downloads initiated</span>
          <span>Press ESC to dismiss</span>
        </div>
      </div>
    </div>
  );
};
