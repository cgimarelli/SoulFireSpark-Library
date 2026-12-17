import React, { useState } from 'react';
import { Folder, X, RotateCcw, ArrowRight } from 'lucide-react';
import { DEFAULT_FOLDER_ID } from '../services/drive';

interface FolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentFolderId: string;
  onSelectFolder: (folderId: string) => void;
}

export const FolderModal: React.FC<FolderModalProps> = ({
  isOpen,
  onClose,
  currentFolderId,
  onSelectFolder,
}) => {
  const [folderInput, setFolderInput] = useState('');

  if (!isOpen) return null;

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderInput.trim()) return;

    // Support full drive folder URL extraction: https://drive.google.com/drive/folders/ID?usp=...
    let cleanId = folderInput.trim();
    const match = cleanId.match(/folders\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      cleanId = match[1];
    }

    onSelectFolder(cleanId);
    onClose();
  };

  const handleResetToDefault = () => {
    onSelectFolder(DEFAULT_FOLDER_ID);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="max-w-md w-full bg-[#120f1b] border border-[#6422b8]/60 rounded-2xl shadow-2xl p-6 relative">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#281b3b]">
          <div className="flex items-center gap-2">
            <Folder className="w-5 h-5 text-[#ffbd59]" />
            <h3 className="font-serif-title text-base font-bold text-white tracking-wide">
              Drive Folder Location
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-stone-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mb-4 text-xs text-stone-300">
          <span className="text-stone-400 block mb-1">Active Folder ID:</span>
          <code className="block p-2.5 rounded-lg bg-[#09070d] border border-[#2b1c3d] font-mono text-[#00c4cc] select-all break-all text-[11px]">
            {currentFolderId}
          </code>
        </div>

        <form onSubmit={handleApply} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-stone-300 mb-1.5">
              Switch to Folder URL or ID
            </label>
            <input
              type="text"
              value={folderInput}
              onChange={(e) => setFolderInput(e.target.value)}
              placeholder="Paste Google Drive folder link or folder ID..."
              className="w-full bg-[#09070d] border border-[#3b2354] rounded-lg px-3.5 py-2.5 text-xs text-stone-100 placeholder-stone-500 outline-none focus:border-[#a548ff] font-mono transition-colors"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleResetToDefault}
              className="flex items-center gap-1.5 text-xs text-[#ffbd59] hover:text-[#ffa53b] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset to Primary Folder
            </button>

            <button
              type="submit"
              disabled={!folderInput.trim()}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-[#6422b8] to-[#a548ff] hover:opacity-90 disabled:opacity-40 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-md transition-all"
            >
              <span>Switch Folder</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
