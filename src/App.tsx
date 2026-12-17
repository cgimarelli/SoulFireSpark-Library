import React, { useState, useEffect, useCallback } from 'react';
import {
  DEFAULT_FOLDER_ID,
  getFolderMetadata,
  listFolderContents,
} from './services/drive';
import {
  getShelfViewPreference,
  saveShelfViewPreference,
  getReadingProgress,
} from './services/storage';
import { DriveFile, BreadcrumbItem } from './types/drive';

import { Header } from './components/Header';
import { Bookshelf } from './components/Bookshelf';
import { PDFReader } from './components/PDFReader';
import { SearchModal } from './components/SearchModal';
import { FolderModal } from './components/FolderModal';

export default function App() {
  // Folder navigation state
  const [currentFolderId, setCurrentFolderId] = useState<string>(DEFAULT_FOLDER_ID);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([
    { id: DEFAULT_FOLDER_ID, name: 'Main Archive' },
  ]);
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [isLoadingFolder, setIsLoadingFolder] = useState<boolean>(true);
  const [folderError, setFolderError] = useState<string | null>(null);

  // Bookshelf view mode
  const [viewMode, setViewMode] = useState<'shelf' | 'spine' | 'display'>(() =>
    getShelfViewPreference()
  );

  // Active Reader modal
  const [activeFile, setActiveFile] = useState<DriveFile | null>(null);
  const [targetPage, setTargetPage] = useState<number | undefined>(undefined);

  // Modals
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState<boolean>(false);

  // Fetch Folder Contents (Public, No Login Required)
  const loadFolder = useCallback(async (folderId: string, refresh = false) => {
    setIsLoadingFolder(true);
    setFolderError(null);
    try {
      const rawFiles = await listFolderContents(folderId, refresh);

      // Enrich with stored local reading progress
      const enriched = rawFiles.map((file) => {
        if (!file.isFolder) {
          const progress = getReadingProgress(file.id);
          if (progress) {
            return {
              ...file,
              lastReadPage: progress.lastReadPage,
              lastReadTime: progress.updatedAt,
            };
          }
        }
        return file;
      });

      setFiles(enriched);

      // Fetch folder name for breadcrumbs if unknown
      getFolderMetadata(folderId)
        .then((meta) => {
          setBreadcrumbs((prev) =>
            prev.map((c) =>
              c.id === folderId && (!c.name || c.name === 'Archive Shelf' || c.name === 'Selected Shelf')
                ? { ...c, name: meta.name }
                : c
            )
          );
        })
        .catch(() => {});
    } catch (err: any) {
      console.error('Error loading folder:', err);
      setFolderError(
        err.message ||
          'Could not load folder contents. Please verify the link or try refreshing.'
      );
    } finally {
      setIsLoadingFolder(false);
    }
  }, []);

  useEffect(() => {
    loadFolder(currentFolderId);
  }, [currentFolderId, loadFolder]);

  // Handle subfolder navigation
  const handleOpenFolder = (folder: DriveFile) => {
    setCurrentFolderId(folder.id);
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: `${folder.name} Bookshelf` }]);
  };

  const handleNavigateBreadcrumb = (index: number) => {
    const targetCrumb = breadcrumbs[index];
    if (targetCrumb) {
      setCurrentFolderId(targetCrumb.id);
      setBreadcrumbs((prev) => prev.slice(0, index + 1));
    }
  };

  const handleNavigateUp = () => {
    if (breadcrumbs.length > 1) {
      handleNavigateBreadcrumb(breadcrumbs.length - 2);
    }
  };

  // Change view mode
  const handleChangeViewMode = (mode: 'shelf' | 'spine' | 'display') => {
    setViewMode(mode);
    saveShelfViewPreference(mode);
  };

  // Open file in reader
  const handleOpenFile = (file: DriveFile, page?: number) => {
    setActiveFile(file);
    setTargetPage(page);
  };

  const handleCloseReader = () => {
    if (activeFile) {
      const progress = getReadingProgress(activeFile.id);
      if (progress) {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === activeFile.id
              ? { ...f, lastReadPage: progress.lastReadPage }
              : f
          )
        );
      }
    }
    setActiveFile(null);
    setTargetPage(undefined);
  };

  // Global hotkeys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeFile) return;
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      } else if (e.key === '/' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeFile]);

  const currentCrumbName =
    breadcrumbs[breadcrumbs.length - 1]?.name || 'Main Archive';

  return (
    <div className="min-h-screen wood-wall-bg text-stone-200 flex flex-col selection:bg-[#a548ff] selection:text-white">
      {/* Top Header */}
      <Header
        breadcrumbs={breadcrumbs}
        onNavigateBreadcrumb={handleNavigateBreadcrumb}
        viewMode={viewMode}
        onChangeViewMode={handleChangeViewMode}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenFolderModal={() => setIsFolderModalOpen(true)}
        onRefresh={() => loadFolder(currentFolderId, true)}
        isRefreshing={isLoadingFolder}
        currentFolderName={currentCrumbName}
      />

      {/* Main Bookshelf Area */}
      <main className={`flex-1 w-full ${breadcrumbs.length > 1 ? 'max-w-7xl mx-auto px-4 sm:px-6 pt-8' : 'px-0 pt-0'}`}>
        {folderError ? (
          <div className="max-w-xl mx-auto my-12 p-6 rounded-2xl bg-[#181120]/90 border border-[#fe2c55]/40 text-center shadow-2xl">
            <h3 className="font-serif-title font-bold text-white text-lg mb-2">
              Unable to Access Shelf
            </h3>
            <p className="text-stone-300 text-xs mb-6 leading-relaxed">
              {folderError}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => loadFolder(currentFolderId, true)}
                className="px-4 py-2 bg-[#6422b8] hover:bg-[#5d2a5b] text-white rounded-lg text-xs font-semibold cursor-pointer shadow-md transition-all"
              >
                Retry
              </button>
              <button
                onClick={() => {
                  setCurrentFolderId(DEFAULT_FOLDER_ID);
                  setBreadcrumbs([{ id: DEFAULT_FOLDER_ID, name: 'Main Archive' }]);
                }}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 text-stone-200 rounded-lg text-xs font-semibold cursor-pointer border border-white/10"
              >
                Reset to Main Archive
              </button>
            </div>
          </div>
        ) : (
          <Bookshelf
            items={files}
            viewMode={viewMode}
            thumbnails={{}}
            onOpenFile={handleOpenFile}
            onOpenFolder={handleOpenFolder}
            onNavigateUp={handleNavigateUp}
            canNavigateUp={breadcrumbs.length > 1}
            folderName={currentCrumbName}
            isLoading={isLoadingFolder}
          />
        )}
      </main>

      {/* In-App PDF Reader Modal */}
      {activeFile && (
        <PDFReader
          file={activeFile}
          initialPage={targetPage}
          onClose={handleCloseReader}
        />
      )}

      {/* Archive Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        currentFiles={files}
        folderId={currentFolderId}
        onSelectResult={(file) => {
          if (file.isFolder) {
            handleOpenFolder(file);
          } else {
            handleOpenFile(file);
          }
        }}
      />

      {/* Folder Switcher Modal */}
      <FolderModal
        isOpen={isFolderModalOpen}
        onClose={() => setIsFolderModalOpen(false)}
        currentFolderId={currentFolderId}
        onSelectFolder={(newFolderId) => {
          setCurrentFolderId(newFolderId);
          setBreadcrumbs([{ id: newFolderId, name: 'Bookshelf' }]);
        }}
      />
    </div>
  );
}
