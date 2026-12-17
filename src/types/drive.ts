export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  thumbnailLink?: string;
  iconLink?: string;
  description?: string;
  parents?: string[];
  isFolder: boolean;
  pageCount?: number;
  spineColor?: string;
  spinePattern?: 'plain' | 'embossed' | 'ribbon' | 'gold-bands';
  subject?: string;
  lastReadPage?: number;
  lastReadTime?: number;
  bookmarks?: number[];
}

export interface DriveFolder {
  id: string;
  name: string;
}

export interface BreadcrumbItem {
  id: string;
  name: string;
}

export interface SearchMatch {
  file: DriveFile;
  matchType: 'title' | 'subject' | 'fulltext';
  pageNumber?: number;
  snippet?: string;
  highlightIndices?: [number, number];
}

export interface PDFOutlineItem {
  title: string;
  pageNumber: number;
  children?: PDFOutlineItem[];
}
