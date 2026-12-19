import { useCallback, useEffect, useState } from 'react';

export type BrandAssetSlotId = 'appIcon' | 'wordmark' | 'keyArt';

export type SceneAssetSlotId =
  | 'stadiumOpenAir'
  | 'stadiumRetractable'
  | 'stadiumFixedDome'
  | 'practiceFacility'
  | 'draftWarRoom'
  | 'ownerSuite'
  | 'ownersSummit'
  | 'pressConference'
  | 'honorsGala'
  | 'cityHall'
  | 'coachesFilmRoom'
  | 'financeBoardroom'
  | 'agentNegotiation'
  | 'lockerRoomTunnel';

export interface SceneAssetSlotMeta {
  slot: SceneAssetSlotId;
  filename: string;
  defaultUrl: string;
  title: string;
  screenLabel: string;
}

export const SCENE_ASSET_SLOTS: SceneAssetSlotMeta[] = [
  {
    slot: 'stadiumOpenAir',
    filename: 'stadium-open-air.webp',
    defaultUrl: '/assets/stadium-open-air.webp',
    title: '1. Open-Air Stadium',
    screenLabel: 'Stadium -> Venue (Open-Air)',
  },
  {
    slot: 'stadiumRetractable',
    filename: 'stadium-retractable.webp',
    defaultUrl: '/assets/stadium-retractable.webp',
    title: '2. Retractable Roof Stadium',
    screenLabel: 'Stadium -> Venue (Retractable)',
  },
  {
    slot: 'stadiumFixedDome',
    filename: 'stadium-fixed-dome.webp',
    defaultUrl: '/assets/stadium-fixed-dome.webp',
    title: '3. Fixed Dome Stadium',
    screenLabel: 'Stadium -> Venue (Fixed Dome)',
  },
  {
    slot: 'practiceFacility',
    filename: 'practice-facility.webp',
    defaultUrl: '/assets/practice-facility.webp',
    title: '4. Practice Facility / Apex Lab',
    screenLabel: 'Stadium -> Practice Facility',
  },
  {
    slot: 'draftWarRoom',
    filename: 'draft-war-room.webp',
    defaultUrl: '/assets/draft-war-room.webp',
    title: '5. Draft War Room',
    screenLabel: 'Stage 5 Draft & Draft Board',
  },
  {
    slot: 'ownerSuite',
    filename: 'owner-suite.webp',
    defaultUrl: '/assets/owner-suite.webp',
    title: '6. Owner Skybox Suite',
    screenLabel: 'Owner Suite Command Header',
  },
  {
    slot: 'ownersSummit',
    filename: 'owners-summit.webp',
    defaultUrl: '/assets/owners-summit.webp',
    title: '7. Palm Beach Owners Summit',
    screenLabel: 'Annual NFU Owners Meetings',
  },
  {
    slot: 'pressConference',
    filename: 'media_hero.webp',
    defaultUrl: '/banners/media_hero.webp',
    title: '8. Press Conference Podium',
    screenLabel: 'Media -> Press Podium & PR',
  },
  {
    slot: 'honorsGala',
    filename: 'honors-gala.webp',
    defaultUrl: '/assets/honors-gala.webp',
    title: '9. NFU Honors Gala & Finale',
    screenLabel: 'Awards Gala & Dynasty Finale',
  },
  {
    slot: 'cityHall',
    filename: 'city-hall.webp',
    defaultUrl: '/assets/city-hall.webp',
    title: '10. City Hall Chambers',
    screenLabel: 'Stadium -> City Hall Lease & Tax Bonds',
  },
  {
    slot: 'coachesFilmRoom',
    filename: 'coaches-film-room.webp',
    defaultUrl: '/assets/coaches-film-room.webp',
    title: '11. Coaches Film Room',
    screenLabel: 'Staff -> Coaches & Game Plan Briefing',
  },
  {
    slot: 'financeBoardroom',
    filename: 'finance-boardroom.webp',
    defaultUrl: '/assets/finance-boardroom.webp',
    title: '12. Finance Boardroom',
    screenLabel: 'Finances -> Salary Cap, P&L & Debt',
  },
  {
    slot: 'agentNegotiation',
    filename: 'agent-negotiation.webp',
    defaultUrl: '/assets/agent-negotiation.webp',
    title: '13. Agent Negotiation Desk',
    screenLabel: 'Re-signing, Free Agency & Trades',
  },
  {
    slot: 'lockerRoomTunnel',
    filename: 'locker-room-tunnel.webp',
    defaultUrl: '/assets/locker-room-tunnel.webp',
    title: '14. Locker Room & Tunnel',
    screenLabel: 'Roster -> Team Chemistry & Locker Room',
  },
];

export const DEFAULT_SCENE_ASSET_URLS: Record<SceneAssetSlotId, string> = {
  stadiumOpenAir: '/assets/stadium-open-air.webp',
  stadiumRetractable: '/assets/stadium-retractable.webp',
  stadiumFixedDome: '/assets/stadium-fixed-dome.webp',
  practiceFacility: '/assets/practice-facility.webp',
  draftWarRoom: '/assets/draft-war-room.webp',
  ownerSuite: '/assets/owner-suite.webp',
  ownersSummit: '/assets/owners-summit.webp',
  pressConference: '/banners/media_hero.webp',
  honorsGala: '/assets/honors-gala.webp',
  cityHall: '/assets/city-hall.webp',
  coachesFilmRoom: '/assets/coaches-film-room.webp',
  financeBoardroom: '/assets/finance-boardroom.webp',
  agentNegotiation: '/assets/agent-negotiation.webp',
  lockerRoomTunnel: '/assets/locker-room-tunnel.webp',
};

export interface BrandAssetsState {
  appIconUrl: string;
  wordmarkUrl: string;
  wordmarkTransparentUrl: string | null;
  keyArtUrl: string;
  hasCustomOverride: Record<BrandAssetSlotId, boolean>;
  sceneUrls: Record<SceneAssetSlotId, string>;
  hasCustomSceneOverride: Record<SceneAssetSlotId, boolean>;
  stripWordmarkWhiteBg: boolean;
}

export const DEFAULT_BRAND_ASSET_URLS: Record<BrandAssetSlotId, string> = {
  appIcon: '/assets/app-icon.png',
  wordmark: '/assets/wordmark.png',
  keyArt: '/assets/key-art.jpg',
};

export const PIN_QA_BAR_STORAGE_KEY = 'gridiron_mogul_dev_pin_qa_bar_v1';
export const BRAND_DB_NAME = 'gridiron_mogul_brand_assets';
const LEGACY_BRAND_DB_NAME = 'gridiron_mogul_brand_assets_db_v1';
const BRAND_STORE_NAME = 'master_assets';
const STRIP_BG_PREF_KEY = 'gridiron_mogul_strip_wordmark_white_v1';

const sceneIdbKey = (slot: SceneAssetSlotId) => `scene_${slot}`;

// Crisp inline Comic-Noir metallic crown-football shield SVG data URL (zero-broken-image fallback)
export const FALLBACK_SHIELD_SVG_DATA_URL =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0f172a"/>
          <stop offset="100%" stop-color="#020617"/>
        </linearGradient>
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fde68a"/>
          <stop offset="50%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
        <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#34d399"/>
          <stop offset="50%" stop-color="#475569"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="24" fill="url(#bg)"/>
      <polygon points="36,34 44,16 56,28 64,12 72,28 84,16 92,34 86,42 42,42" fill="url(#gold)" stroke="#020617" stroke-width="2.5"/>
      <path d="M64 36 L104 48 V78 C104 98 86 112 64 120 C42 112 24 98 24 78 V48 Z" fill="#0b1120" stroke="url(#steel)" stroke-width="6"/>
      <ellipse cx="64" cy="76" rx="28" ry="17" transform="rotate(-28 64 76)" fill="#334155" stroke="url(#gold)" stroke-width="3.5"/>
      <line x1="52" y1="82" x2="76" y2="70" stroke="#f8fafc" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="57" y1="74" x2="61" y2="82" stroke="#f8fafc" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="63" y1="71" x2="67" y2="79" stroke="#f8fafc" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="69" y1="68" x2="73" y2="76" stroke="#f8fafc" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`
  );

export function loadPinnedQaBarPref(): boolean {
  try {
    return localStorage.getItem(PIN_QA_BAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function savePinnedQaBarPref(pinned: boolean): void {
  try {
    localStorage.setItem(PIN_QA_BAR_STORAGE_KEY, pinned ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

function loadStripWhitePref(): boolean {
  try {
    const val = localStorage.getItem(STRIP_BG_PREF_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

function openBrandAssetsDb(dbName = BRAND_DB_NAME): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(dbName, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(BRAND_STORE_NAME)) {
          db.createObjectStore(BRAND_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveRawAssetKeyToIdb(key: string, dataUrl: string): Promise<void> {
  const db = await openBrandAssetsDb(BRAND_DB_NAME);
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(BRAND_STORE_NAME, 'readwrite');
      tx.objectStore(BRAND_STORE_NAME).put(dataUrl, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function deleteRawAssetKeyFromIdb(key: string): Promise<void> {
  const db = await openBrandAssetsDb(BRAND_DB_NAME);
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(BRAND_STORE_NAME, 'readwrite');
      tx.objectStore(BRAND_STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function saveCustomBrandAssetToIdb(
  slot: BrandAssetSlotId,
  dataUrl: string
): Promise<void> {
  await saveRawAssetKeyToIdb(slot, dataUrl);
}

export async function clearCustomBrandAssetFromIdb(slot: BrandAssetSlotId): Promise<void> {
  await deleteRawAssetKeyFromIdb(slot);
}

async function readKeysFromDb(
  db: IDBDatabase | null,
  keys: string[]
): Promise<Record<string, string>> {
  if (!db) return {};
  const result: Record<string, string> = {};
  await Promise.all(
    keys.map(
      (key) =>
        new Promise<void>((resolve) => {
          try {
            const tx = db.transaction(BRAND_STORE_NAME, 'readonly');
            const req = tx.objectStore(BRAND_STORE_NAME).get(key);
            req.onsuccess = () => {
              if (typeof req.result === 'string' && req.result.length > 0) {
                result[key] = req.result;
              }
              resolve();
            };
            req.onerror = () => resolve();
          } catch {
            resolve();
          }
        })
    )
  );
  return result;
}

export async function loadAllCustomBrandAndSceneAssetsFromIdb(): Promise<{
  brands: Partial<Record<BrandAssetSlotId, string>>;
  scenes: Partial<Record<SceneAssetSlotId, string>>;
}> {
  const brandSlots: BrandAssetSlotId[] = ['appIcon', 'wordmark', 'keyArt'];
  const sceneKeys = SCENE_ASSET_SLOTS.map((s) => sceneIdbKey(s.slot));
  const db = await openBrandAssetsDb(BRAND_DB_NAME);
  const raw = await readKeysFromDb(db, [...brandSlots, ...sceneKeys]);

  const brands: Partial<Record<BrandAssetSlotId, string>> = {};
  brandSlots.forEach((slot) => {
    if (raw[slot]) brands[slot] = raw[slot];
  });

  if (Object.keys(brands).length === 0) {
    // One-time seamless fallback migration from legacy brand DB if present
    const legacyDb = await openBrandAssetsDb(LEGACY_BRAND_DB_NAME);
    const legacyRaw = await readKeysFromDb(legacyDb, brandSlots);
    const entries = Object.entries(legacyRaw) as Array<[BrandAssetSlotId, string]>;
    if (entries.length > 0) {
      await Promise.all(entries.map(([slot, dataUrl]) => saveCustomBrandAssetToIdb(slot, dataUrl)));
      entries.forEach(([slot, dataUrl]) => {
        brands[slot] = dataUrl;
      });
    }
  }

  const scenes: Partial<Record<SceneAssetSlotId, string>> = {};
  SCENE_ASSET_SLOTS.forEach((meta) => {
    const val = raw[sceneIdbKey(meta.slot)];
    if (val) scenes[meta.slot] = val;
  });

  return { brands, scenes };
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Downscales any source image URL to max 1280x720 via HTML5 <canvas> and compresses
 * to WebP (quality 0.82) for lightweight ~100-140 KB scene banners stored strictly
 * in `gridiron_mogul_brand_assets` IndexedDB (never inside dynasty saves).
 */
export async function optimizeImageSrcToWebpDataUrl(
  src: string,
  maxWidth = 1280,
  maxHeight = 720,
  quality = 0.82
): Promise<{ dataUrl: string; width: number; height: number; approxKb: number }> {
  const img = await loadHtmlImage(src);
  const srcW = Math.max(1, img.naturalWidth || maxWidth);
  const srcH = Math.max(1, img.naturalHeight || maxHeight);
  const scale = Math.min(1, maxWidth / srcW, maxHeight / srcH);
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: src, width: w, height: h, approxKb: Math.round((src.length * 0.75) / 1024) };
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);

  let dataUrl = canvas.toDataURL('image/webp', quality);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.84);
  }
  const approxKb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
  return { dataUrl, width: w, height: h, approxKb };
}

export async function compressFileToWebpDataUrl(
  file: File,
  maxWidth = 1280,
  maxHeight = 720,
  quality = 0.82
): Promise<{ dataUrl: string; width: number; height: number; approxKb: number }> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const res = typeof ev.target?.result === 'string' ? ev.target.result : '';
      if (res) resolve(res);
      else reject(new Error('Empty file read'));
    };
    reader.onerror = () => reject(new Error('FileReader error'));
    reader.readAsDataURL(file);
  });
  return optimizeImageSrcToWebpDataUrl(rawUrl, maxWidth, maxHeight, quality);
}

/**
 * Chroma-key exterior white-background stripper using 4-edge BFS flood-fill + anti-aliased edge feathering.
 */
export async function stripWhiteBackgroundToDataUrl(
  src: string,
  maxWorkingWidth = 1600
): Promise<{ dataUrl: string; croppedWidth: number; croppedHeight: number }> {
  const img = await loadHtmlImage(src);
  const scale = img.naturalWidth > maxWorkingWidth ? maxWorkingWidth / img.naturalWidth : 1;
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { dataUrl: src, croppedWidth: w, croppedHeight: h };
  }
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const cornerAlpha = data[3];
  const isNearWhite = (idx: number, threshold: number): boolean => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const a = data[idx + 3];
    if (a < 20) return true;
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    return minC >= threshold && maxC - minC <= 28;
  };

  if (cornerAlpha >= 20 && isNearWhite(0, 224)) {
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const enqueueIfWhite = (x: number, y: number) => {
      const p = y * w + x;
      if (visited[p]) return;
      if (isNearWhite(p * 4, 224)) {
        visited[p] = 1;
        queue[tail++] = p;
      }
    };

    for (let x = 0; x < w; x++) {
      enqueueIfWhite(x, 0);
      enqueueIfWhite(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      enqueueIfWhite(0, y);
      enqueueIfWhite(w - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      const y = (p - x) / w;
      data[p * 4 + 3] = 0;

      if (x > 0) enqueueIfWhite(x - 1, y);
      if (x < w - 1) enqueueIfWhite(x + 1, y);
      if (y > 0) enqueueIfWhite(x, y - 1);
      if (y < h - 1) enqueueIfWhite(x, y + 1);
    }

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (visited[p]) continue;
        if (
          visited[p - 1] ||
          visited[p + 1] ||
          visited[p - w] ||
          visited[p + w]
        ) {
          const idx = p * 4;
          const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
          if (lum > 205) {
            data[idx + 3] = Math.round(data[idx + 3] * Math.max(0, (255 - lum) / 55));
          }
        }
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return { dataUrl: canvas.toDataURL('image/png'), croppedWidth: w, croppedHeight: h };
  }

  const pad = 8;
  const cx = Math.max(0, minX - pad);
  const cy = Math.max(0, minY - pad);
  const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);

  const croppedCanvas = document.createElement('canvas');
  croppedCanvas.width = cw;
  croppedCanvas.height = ch;
  const cCtx = croppedCanvas.getContext('2d');
  if (!cCtx) {
    return { dataUrl: canvas.toDataURL('image/png'), croppedWidth: w, croppedHeight: h };
  }
  cCtx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);

  return {
    dataUrl: croppedCanvas.toDataURL('image/png'),
    croppedWidth: cw,
    croppedHeight: ch,
  };
}

// Pub-sub event bus so uploading an image in Secret Developer Vault updates all mounted screens immediately
type BrandListener = () => void;
const brandListeners = new Set<BrandListener>();

const buildDefaultCustomScenesMap = (): Record<SceneAssetSlotId, boolean> => ({
  stadiumOpenAir: false,
  stadiumRetractable: false,
  stadiumFixedDome: false,
  practiceFacility: false,
  draftWarRoom: false,
  ownerSuite: false,
  ownersSummit: false,
  pressConference: false,
  honorsGala: false,
  cityHall: false,
  coachesFilmRoom: false,
  financeBoardroom: false,
  agentNegotiation: false,
  lockerRoomTunnel: false,
});

let cachedBrandState: BrandAssetsState = {
  appIconUrl: DEFAULT_BRAND_ASSET_URLS.appIcon,
  wordmarkUrl: DEFAULT_BRAND_ASSET_URLS.wordmark,
  wordmarkTransparentUrl: null,
  keyArtUrl: DEFAULT_BRAND_ASSET_URLS.keyArt,
  hasCustomOverride: {
    appIcon: false,
    wordmark: false,
    keyArt: false,
  },
  sceneUrls: { ...DEFAULT_SCENE_ASSET_URLS },
  hasCustomSceneOverride: buildDefaultCustomScenesMap(),
  stripWordmarkWhiteBg: loadStripWhitePref(),
};

let brandStoreInitialized = false;

function notifyBrandListeners() {
  brandListeners.forEach((fn) => fn());
}

async function refreshTransparentWordmark(wordmarkSrc: string) {
  if (typeof document === 'undefined') return;
  try {
    const res = await stripWhiteBackgroundToDataUrl(wordmarkSrc, 1400);
    cachedBrandState = {
      ...cachedBrandState,
      wordmarkTransparentUrl: res.dataUrl,
    };
    notifyBrandListeners();
  } catch {
    // Fallback cleanly
  }
}

async function initBrandStoreOnce() {
  if (brandStoreInitialized) return;
  brandStoreInitialized = true;
  const { brands, scenes } = await loadAllCustomBrandAndSceneAssetsFromIdb();
  const nextSceneUrls: Record<SceneAssetSlotId, string> = { ...DEFAULT_SCENE_ASSET_URLS };
  const nextCustomScenes: Record<SceneAssetSlotId, boolean> = buildDefaultCustomScenesMap();

  SCENE_ASSET_SLOTS.forEach(({ slot }) => {
    if (scenes[slot]) {
      nextSceneUrls[slot] = scenes[slot]!;
      nextCustomScenes[slot] = true;
    }
  });

  cachedBrandState = {
    ...cachedBrandState,
    appIconUrl: brands.appIcon || DEFAULT_BRAND_ASSET_URLS.appIcon,
    wordmarkUrl: brands.wordmark || DEFAULT_BRAND_ASSET_URLS.wordmark,
    keyArtUrl: brands.keyArt || DEFAULT_BRAND_ASSET_URLS.keyArt,
    hasCustomOverride: {
      appIcon: Boolean(brands.appIcon),
      wordmark: Boolean(brands.wordmark),
      keyArt: Boolean(brands.keyArt),
    },
    sceneUrls: nextSceneUrls,
    hasCustomSceneOverride: nextCustomScenes,
  };
  notifyBrandListeners();
  void refreshTransparentWordmark(cachedBrandState.wordmarkUrl);
}

export async function updateCustomBrandAsset(
  slot: BrandAssetSlotId,
  dataUrl: string
): Promise<void> {
  await saveCustomBrandAssetToIdb(slot, dataUrl);
  cachedBrandState = {
    ...cachedBrandState,
    ...(slot === 'appIcon' ? { appIconUrl: dataUrl } : {}),
    ...(slot === 'wordmark' ? { wordmarkUrl: dataUrl, wordmarkTransparentUrl: null } : {}),
    ...(slot === 'keyArt' ? { keyArtUrl: dataUrl } : {}),
    hasCustomOverride: {
      ...cachedBrandState.hasCustomOverride,
      [slot]: true,
    },
  };
  notifyBrandListeners();
  if (slot === 'wordmark') {
    void refreshTransparentWordmark(dataUrl);
  }
}

export async function resetCustomBrandAsset(slot: BrandAssetSlotId): Promise<void> {
  await clearCustomBrandAssetFromIdb(slot);
  const defUrl = DEFAULT_BRAND_ASSET_URLS[slot];
  cachedBrandState = {
    ...cachedBrandState,
    ...(slot === 'appIcon' ? { appIconUrl: defUrl } : {}),
    ...(slot === 'wordmark' ? { wordmarkUrl: defUrl, wordmarkTransparentUrl: null } : {}),
    ...(slot === 'keyArt' ? { keyArtUrl: defUrl } : {}),
    hasCustomOverride: {
      ...cachedBrandState.hasCustomOverride,
      [slot]: false,
    },
  };
  notifyBrandListeners();
  if (slot === 'wordmark') {
    void refreshTransparentWordmark(defUrl);
  }
}

export async function updateCustomSceneAsset(
  slot: SceneAssetSlotId,
  webpDataUrl: string
): Promise<void> {
  await saveRawAssetKeyToIdb(sceneIdbKey(slot), webpDataUrl);
  cachedBrandState = {
    ...cachedBrandState,
    sceneUrls: {
      ...cachedBrandState.sceneUrls,
      [slot]: webpDataUrl,
    },
    hasCustomSceneOverride: {
      ...cachedBrandState.hasCustomSceneOverride,
      [slot]: true,
    },
  };
  notifyBrandListeners();
}

export async function resetCustomSceneAsset(slot: SceneAssetSlotId): Promise<void> {
  await deleteRawAssetKeyFromIdb(sceneIdbKey(slot));
  cachedBrandState = {
    ...cachedBrandState,
    sceneUrls: {
      ...cachedBrandState.sceneUrls,
      [slot]: DEFAULT_SCENE_ASSET_URLS[slot],
    },
    hasCustomSceneOverride: {
      ...cachedBrandState.hasCustomSceneOverride,
      [slot]: false,
    },
  };
  notifyBrandListeners();
}

export function setStripWordmarkWhiteBgPref(enabled: boolean): void {
  try {
    localStorage.setItem(STRIP_BG_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
  cachedBrandState = {
    ...cachedBrandState,
    stripWordmarkWhiteBg: enabled,
  };
  notifyBrandListeners();
}

export function useBrandAssets() {
  const [assets, setAssets] = useState<BrandAssetsState>(cachedBrandState);

  useEffect(() => {
    const sync = () => setAssets({ ...cachedBrandState });
    brandListeners.add(sync);
    void initBrandStoreOnce();
    sync();
    return () => {
      brandListeners.delete(sync);
    };
  }, []);

  const uploadAssetFile = useCallback(
    (slot: BrandAssetSlotId, file: File): Promise<boolean> => {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = async (ev) => {
          const dataUrl = typeof ev.target?.result === 'string' ? ev.target.result : '';
          if (!dataUrl) {
            resolve(false);
            return;
          }
          await updateCustomBrandAsset(slot, dataUrl);
          resolve(true);
        };
        reader.onerror = () => resolve(false);
        reader.readAsDataURL(file);
      });
    },
    []
  );

  const uploadSceneAssetFile = useCallback(
    async (
      slot: SceneAssetSlotId,
      file: File
    ): Promise<{ ok: boolean; approxKb?: number; width?: number; height?: number }> => {
      try {
        const optimized = await compressFileToWebpDataUrl(file, 1280, 720, 0.82);
        await updateCustomSceneAsset(slot, optimized.dataUrl);
        return {
          ok: true,
          approxKb: optimized.approxKb,
          width: optimized.width,
          height: optimized.height,
        };
      } catch {
        return { ok: false };
      }
    },
    []
  );

  const resetAssetSlot = useCallback(async (slot: BrandAssetSlotId) => {
    await resetCustomBrandAsset(slot);
  }, []);

  const resetSceneAssetSlot = useCallback(async (slot: SceneAssetSlotId) => {
    await resetCustomSceneAsset(slot);
  }, []);

  const effectiveWordmarkUrl =
    assets.stripWordmarkWhiteBg && assets.wordmarkTransparentUrl
      ? assets.wordmarkTransparentUrl
      : assets.wordmarkUrl;

  return {
    assets,
    effectiveWordmarkUrl,
    uploadAssetFile,
    uploadSceneAssetFile,
    resetAssetSlot,
    resetSceneAssetSlot,
    setStripWordmarkWhiteBg: setStripWordmarkWhiteBgPref,
  };
}

/**
 * Dynamic Favicon & Apple Touch Icon Injector
 */
export function useDynamicBrandFavicon(appIconUrl: string) {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    let cancelled = false;

    const applyFaviconHref = (iconHref: string, appleHref: string) => {
      if (cancelled) return;
      let iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"][data-dynamic-brand="true"]');
      if (!iconLink) {
        iconLink = document.createElement('link');
        iconLink.rel = 'icon';
        iconLink.setAttribute('data-dynamic-brand', 'true');
        document.head.appendChild(iconLink);
      }
      iconLink.type = iconHref.startsWith('data:image/svg') ? 'image/svg+xml' : 'image/png';
      iconLink.href = iconHref;

      let appleLink = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
      if (!appleLink) {
        appleLink = document.createElement('link');
        appleLink.rel = 'apple-touch-icon';
        document.head.appendChild(appleLink);
      }
      appleLink.href = appleHref;
    };

    applyFaviconHref(FALLBACK_SHIELD_SVG_DATA_URL, '/assets/apple-touch-icon-180x180.png');

    loadHtmlImage(appIconUrl)
      .then((img) => {
        if (cancelled) return;
        const c64 = document.createElement('canvas');
        c64.width = 64;
        c64.height = 64;
        const ctx64 = c64.getContext('2d');
        if (ctx64) {
          ctx64.drawImage(img, 0, 0, 64, 64);
        }
        const c180 = document.createElement('canvas');
        c180.width = 180;
        c180.height = 180;
        const ctx180 = c180.getContext('2d');
        if (ctx180) {
          ctx180.fillStyle = '#020617';
          ctx180.fillRect(0, 0, 180, 180);
          ctx180.drawImage(img, 0, 0, 180, 180);
        }
        applyFaviconHref(c64.toDataURL('image/png'), c180.toDataURL('image/png'));
      })
      .catch(() => {
        applyFaviconHref(FALLBACK_SHIELD_SVG_DATA_URL, FALLBACK_SHIELD_SVG_DATA_URL);
      });

    return () => {
      cancelled = true;
    };
  }, [appIconUrl]);
}
