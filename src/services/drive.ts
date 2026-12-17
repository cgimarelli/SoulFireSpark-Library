import { DriveFile } from '../types/drive';

export const DEFAULT_FOLDER_ID = '1emcfwSGmQWDVJN_BuZQu1RdTPCuxPbyk';

export const APP_PALETTE = [
  '#5d2a5b', // Deep Royal Plum
  '#4ca7cf', // Cerulean Blue
  '#ffbd59', // Bright Amber Gold
  '#0093ae', // Deep Teal
  '#ff751f', // Vivid Tangerine
  '#a548ff', // Electric Violet
  '#6422b8', // Deep Indigo Purple
  '#00c4cc', // Vibrant Aqua Cyan
  '#fe2c55', // Crimson Rose
  '#ffa53b', // Warm Honey Marigold
];

const SPINE_COLORS = APP_PALETTE;

const SPINE_PATTERNS: ('plain' | 'embossed' | 'ribbon' | 'gold-bands')[] = [
  'gold-bands',
  'embossed',
  'ribbon',
  'plain',
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function enrichDriveFile(file: any): DriveFile {
  const isFolder = !!file.isFolder;
  const hash = hashString(file.id || file.name);
  const colorIndex = hash % SPINE_COLORS.length;
  const patternIndex = (hash >> 3) % SPINE_PATTERNS.length;

  return {
    id: file.id,
    name: file.name,
    mimeType: isFolder ? 'application/vnd.google-apps.folder' : 'application/pdf',
    size: file.size,
    modifiedTime: file.modified,
    isFolder,
    spineColor: SPINE_COLORS[colorIndex],
    spinePattern: SPINE_PATTERNS[patternIndex],
    subject: isFolder ? 'Archive Folder' : 'Document',
  };
}

export async function getFolderMetadata(
  folderId: string
): Promise<{ id: string; name: string }> {
  if (folderId === DEFAULT_FOLDER_ID) {
    return { id: folderId, name: 'Main Archive' };
  }
  return { id: folderId, name: 'Bookshelf' };
}

export async function listFolderContents(
  folderId: string,
  refresh = false
): Promise<DriveFile[]> {
  const url = refresh
    ? `/api/drive/folder/${folderId}?refresh=true`
    : `/api/drive/folder/${folderId}`;
  const res = await fetch(url);
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Failed to load folder contents: ${errorText}`);
  }

  const data = await res.json();
  const rawFiles: any[] = data.files || [];
  return rawFiles.map(enrichDriveFile);
}

export async function searchDrive(query: string): Promise<DriveFile[]> {
  if (!query || !query.trim()) return [];
  const res = await fetch(`/api/drive/search?q=${encodeURIComponent(query.trim())}`);
  if (!res.ok) return [];

  const data = await res.json();
  const rawResults: any[] = data.results || [];
  return rawResults.map(enrichDriveFile);
}
