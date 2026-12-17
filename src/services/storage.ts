export interface ReadingProgress {
  lastReadPage: number;
  totalEstimatedPages?: number;
  updatedAt: number;
}

export function saveReadingProgress(fileId: string, page: number): void {
  try {
    const data: ReadingProgress = {
      lastReadPage: page,
      updatedAt: Date.now(),
    };
    localStorage.setItem(`driveshelf_progress_${fileId}`, JSON.stringify(data));
  } catch (err) {
    console.warn('LocalStorage error:', err);
  }
}

export function getReadingProgress(fileId: string): ReadingProgress | null {
  try {
    const raw = localStorage.getItem(`driveshelf_progress_${fileId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveBookmarks(fileId: string, bookmarks: number[]): void {
  try {
    localStorage.setItem(`driveshelf_bookmarks_${fileId}`, JSON.stringify(bookmarks));
  } catch (err) {
    console.warn('LocalStorage error:', err);
  }
}

export function getBookmarks(fileId: string): number[] {
  try {
    const raw = localStorage.getItem(`driveshelf_bookmarks_${fileId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getShelfViewPreference(): 'shelf' | 'spine' | 'display' {
  try {
    return (localStorage.getItem('driveshelf_view_mode') as any) || 'shelf';
  } catch {
    return 'shelf';
  }
}

export function saveShelfViewPreference(mode: 'shelf' | 'spine' | 'display'): void {
  try {
    localStorage.setItem('driveshelf_view_mode', mode);
  } catch {}
}

export function getReaderTheme(): 'parchment' | 'dark' | 'light' {
  try {
    return (localStorage.getItem('driveshelf_reader_theme') as any) || 'parchment';
  } catch {
    return 'parchment';
  }
}

export function saveReaderTheme(theme: 'parchment' | 'dark' | 'light'): void {
  try {
    localStorage.setItem('driveshelf_reader_theme', theme);
  } catch {}
}
