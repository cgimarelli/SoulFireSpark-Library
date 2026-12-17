import React from 'react';
import { ArrowRight } from 'lucide-react';
import { DriveFile } from '../types/drive';
import { APP_PALETTE } from '../services/drive';

interface FolderBoxProps {
  folder: DriveFile;
  onOpenFolder: (folder: DriveFile) => void;
}

function getFolderAccent(idOrName: string): string {
  let hash = 0;
  for (let i = 0; i < idOrName.length; i++) {
    hash = (hash << 5) - hash + idOrName.charCodeAt(i);
    hash |= 0;
  }
  return APP_PALETTE[Math.abs(hash) % APP_PALETTE.length];
}

function getContrastTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 145 ? '#0c0a10' : '#ffffff';
}

export const FolderBox: React.FC<FolderBoxProps> = ({ folder, onOpenFolder }) => {
  const accentColor = getFolderAccent(folder.id || folder.name);
  const textColor = getContrastTextColor(accentColor);

  return (
    <div
      onClick={() => onOpenFolder(folder)}
      className="group relative w-full aspect-square p-3 sm:p-3.5 flex flex-col justify-between select-none cursor-pointer transition-all duration-200 hover:brightness-110 hover:z-10 box-border overflow-hidden"
      style={{
        backgroundColor: accentColor,
        color: textColor,
      }}
    >
      {/* Title centered within the box with equal inner padding */}
      <div className="flex-1 flex items-center justify-center text-center px-2 py-1 my-auto">
        <h3 className="font-baron font-bold text-[11px] sm:text-xs leading-snug tracking-wider uppercase text-center line-clamp-4">
          {folder.name}
        </h3>
      </div>

      {/* Explore the shelf with arrow - smaller and right-justified */}
      <div className="flex items-center justify-end gap-1.5 text-[9px] sm:text-[10px] font-medium tracking-wide lowercase sm:normal-case pt-1 mt-auto w-full text-right opacity-90 group-hover:opacity-100 transition-opacity">
        <span>browse</span>
        <ArrowRight className="w-3 h-3 transition-transform duration-200 group-hover:translate-x-1 shrink-0" />
      </div>
    </div>
  );
};
