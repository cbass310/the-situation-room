import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FlaskConical,
  Image as ImageIcon,
  Layers,
  Lock,
  Package,
  Pin,
  RotateCcw,
  Sliders,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  BrandAssetSlotId,
  FALLBACK_SHIELD_SVG_DATA_URL,
  SCENE_ASSET_SLOTS,
  SceneAssetSlotId,
  loadHtmlImage,
  optimizeImageSrcToWebpDataUrl,
  useBrandAssets,
} from './brandAssetsStore';
import { SupabaseBackendVaultPanel } from './CommercialFrontDoorSuite';
import { ModalPortal } from './ModalPortal';

export type StoreExportGroup = 'WEB_PWA' | 'MOBILE_STORES' | 'STEAM_CAPSULES';

export interface StoreAssetPreset {
  id: string;
  group: StoreExportGroup;
  filename: string;
  label: string;
  width: number;
  height: number;
  mimeType: 'image/png' | 'image/jpeg';
  mode:
    | 'ICON_ALPHA'
    | 'ICON_OPAQUE'
    | 'STEAM_COMPOSITE'
    | 'STEAM_SMALL_CAPSULE'
    | 'STEAM_HERO_ONLY'
    | 'STEAM_LOGO_ONLY';
  note: string;
  showSquintTest?: boolean;
}

export const STORE_ASSET_EXPORT_PRESETS: StoreAssetPreset[] = [
  // 1. Web PWA, Favicon & Microsoft Store (from App Icon Master)
  {
    id: 'favicon_32',
    group: 'WEB_PWA',
    filename: 'favicon-32x32.png',
    label: 'Browser Favicon 32×32',
    width: 32,
    height: 32,
    mimeType: 'image/png',
    mode: 'ICON_ALPHA',
    note: 'Standard desktop tab favicon',
  },
  {
    id: 'favicon_64',
    group: 'WEB_PWA',
    filename: 'favicon-64x64.png',
    label: 'HiDPI Favicon 64×64',
    width: 64,
    height: 64,
    mimeType: 'image/png',
    mode: 'ICON_ALPHA',
    note: 'Retina / HiDPI browser tab icon',
  },
  {
    id: 'apple_touch_180',
    group: 'WEB_PWA',
    filename: 'apple-touch-icon-180x180.png',
    label: 'Apple Touch Icon 180×180',
    width: 180,
    height: 180,
    mimeType: 'image/png',
    mode: 'ICON_OPAQUE',
    note: 'Opaque #020617 backing for iOS Home Screen',
  },
  {
    id: 'pwa_192',
    group: 'WEB_PWA',
    filename: 'pwa-icon-192x192.png',
    label: 'PWA Manifest Icon 192×192',
    width: 192,
    height: 192,
    mimeType: 'image/png',
    mode: 'ICON_ALPHA',
    note: 'Android / Chrome / MS Store PWA icon',
  },
  {
    id: 'pwa_512',
    group: 'WEB_PWA',
    filename: 'pwa-icon-512x512.png',
    label: 'PWA Splash & Store Icon 512×512',
    width: 512,
    height: 512,
    mimeType: 'image/png',
    mode: 'ICON_ALPHA',
    note: 'PWABuilder / Microsoft Store / Splash icon',
  },

  // 2. Apple App Store & Google Play (from App Icon Master)
  {
    id: 'apple_store_1024',
    group: 'MOBILE_STORES',
    filename: 'apple-app-store-1024x1024.png',
    label: 'Apple App Store 1024×1024 (Opaque)',
    width: 1024,
    height: 1024,
    mimeType: 'image/png',
    mode: 'ICON_OPAQUE',
    note: 'Strictly opaque #020617 fill underneath (Apple App Store compliant)',
  },
  {
    id: 'google_play_512',
    group: 'MOBILE_STORES',
    filename: 'google-play-512x512.png',
    label: 'Google Play Store 512×512',
    width: 512,
    height: 512,
    mimeType: 'image/png',
    mode: 'ICON_ALPHA',
    note: 'Google Play Console high-res launcher icon',
  },

  // 3. Steam Store & Library Capsules (Auto-Composited Key Art + Transparent Wordmark)
  {
    id: 'steam_main_capsule',
    group: 'STEAM_CAPSULES',
    filename: 'steam-main-capsule-1232x706.png',
    label: 'Steam Main Capsule 1232×706',
    width: 1232,
    height: 706,
    mimeType: 'image/png',
    mode: 'STEAM_COMPOSITE',
    note: 'Key Art + Centered Wordmark',
  },
  {
    id: 'steam_header_capsule',
    group: 'STEAM_CAPSULES',
    filename: 'steam-header-capsule-920x430.png',
    label: 'Steam Header Capsule 920×430',
    width: 920,
    height: 430,
    mimeType: 'image/png',
    mode: 'STEAM_COMPOSITE',
    note: 'Key Art + Bold Wordmark',
  },
  {
    id: 'steam_small_capsule',
    group: 'STEAM_CAPSULES',
    filename: 'steam-small-capsule-462x174.png',
    label: 'Steam Small Capsule 462×174',
    width: 462,
    height: 174,
    mimeType: 'image/png',
    mode: 'STEAM_SMALL_CAPSULE',
    note: 'Dark Vignette + Oversized Wordmark (~85% width) + 120×45 Squint-Test',
    showSquintTest: true,
  },
  {
    id: 'steam_vertical_capsule',
    group: 'STEAM_CAPSULES',
    filename: 'steam-vertical-capsule-748x896.png',
    label: 'Steam Vertical Capsule 748×896',
    width: 748,
    height: 896,
    mimeType: 'image/png',
    mode: 'STEAM_COMPOSITE',
    note: 'Portrait Key Art + Wordmark',
  },
  {
    id: 'steam_library_capsule',
    group: 'STEAM_CAPSULES',
    filename: 'steam-library-capsule-600x900.png',
    label: 'Steam Library Capsule 600×900',
    width: 600,
    height: 900,
    mimeType: 'image/png',
    mode: 'STEAM_COMPOSITE',
    note: 'Portrait Library Box Art + Wordmark',
  },
  {
    id: 'steam_library_hero',
    group: 'STEAM_CAPSULES',
    filename: 'steam-library-hero-3840x1240.png',
    label: 'Steam Library Hero 3840×1240',
    width: 3840,
    height: 1240,
    mimeType: 'image/png',
    mode: 'STEAM_HERO_ONLY',
    note: 'Key Art ONLY — zero text per Valve Steamworks rules',
  },
  {
    id: 'steam_library_logo',
    group: 'STEAM_CAPSULES',
    filename: 'steam-library-logo-1280x720.png',
    label: 'Steam Library Logo 1280×720',
    width: 1280,
    height: 720,
    mimeType: 'image/png',
    mode: 'STEAM_LOGO_ONLY',
    note: 'Transparent PNG Wordmark ONLY',
  },
  {
    id: 'steam_shortcut_icon',
    group: 'STEAM_CAPSULES',
    filename: 'steam-shortcut-icon-256x256.png',
    label: 'Steam Shortcut Icon 256×256',
    width: 256,
    height: 256,
    mimeType: 'image/png',
    mode: 'ICON_ALPHA',
    note: 'Desktop / Steam Deck shortcut icon from App Icon',
  },
  {
    id: 'steam_app_icon_jpg',
    group: 'STEAM_CAPSULES',
    filename: 'steam-app-icon-184x184.jpg',
    label: 'Steam App Icon 184×184 (JPG)',
    width: 184,
    height: 184,
    mimeType: 'image/jpeg',
    mode: 'ICON_OPAQUE',
    note: 'Steamworks community / store micro-icon (JPG)',
  },
];

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const targetRatio = targetW / Math.max(1, targetH);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > targetRatio) {
    // Source is wider than target -> crop left/right centered
    sw = img.naturalHeight * targetRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    // Source is taller than target -> crop top/bottom centered
    sh = img.naturalWidth / targetRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
}

function renderPresetToCanvas(
  canvas: HTMLCanvasElement,
  preset: StoreAssetPreset,
  imgs: {
    appIcon: HTMLImageElement | null;
    wordmark: HTMLImageElement | null;
    keyArt: HTMLImageElement | null;
  },
  wordmarkScalePct: number,
  verticalOffsetPct: number,
  targetW = preset.width,
  targetH = preset.height
) {
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, targetW, targetH);

  const scaleFactor = wordmarkScalePct / 100;

  if (preset.mode === 'ICON_OPAQUE' || preset.mode === 'ICON_ALPHA') {
    if (preset.mode === 'ICON_OPAQUE' || preset.mimeType === 'image/jpeg') {
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, targetW, targetH);
    }
    if (imgs.appIcon) {
      drawImageCover(ctx, imgs.appIcon, targetW, targetH);
    }
    return;
  }

  if (preset.mode === 'STEAM_LOGO_ONLY') {
    if (imgs.wordmark) {
      const wmRatio = imgs.wordmark.naturalWidth / Math.max(1, imgs.wordmark.naturalHeight);
      const maxW = targetW * 0.86 * scaleFactor;
      const maxH = targetH * 0.82 * scaleFactor;
      let dw = maxW;
      let dh = dw / wmRatio;
      if (dh > maxH) {
        dh = maxH;
        dw = dh * wmRatio;
      }
      const dx = (targetW - dw) / 2;
      const dy = (targetH - dh) / 2 + (targetH * verticalOffsetPct) / 100;
      ctx.drawImage(imgs.wordmark, dx, dy, dw, dh);
    }
    return;
  }

  // Key art background for Steam Capsules & Library Hero
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, targetW, targetH);
  if (imgs.keyArt) {
    drawImageCover(ctx, imgs.keyArt, targetW, targetH);
  }

  if (preset.mode === 'STEAM_HERO_ONLY') {
    // Strictly Key Art ONLY, zero text per Valve rules
    return;
  }

  const isSmall = preset.mode === 'STEAM_SMALL_CAPSULE';
  const isPortrait = targetH > targetW;

  // Atmospheric dark vignette so the chrome/gold wordmark pops cleanly at any size
  const radial = ctx.createRadialGradient(
    targetW * 0.5,
    targetH * 0.5,
    Math.min(targetW, targetH) * 0.1,
    targetW * 0.5,
    targetH * 0.5,
    Math.max(targetW, targetH) * 0.72
  );
  radial.addColorStop(0, isSmall ? 'rgba(2, 6, 23, 0.58)' : 'rgba(2, 6, 23, 0.25)');
  radial.addColorStop(1, isSmall ? 'rgba(2, 6, 23, 0.88)' : 'rgba(2, 6, 23, 0.68)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, targetW, targetH);

  // Subtle bottom gradient anchor on portrait capsules
  if (isPortrait) {
    const grad = ctx.createLinearGradient(0, targetH * 0.3, 0, targetH);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.05)');
    grad.addColorStop(0.65, 'rgba(2, 6, 23, 0.52)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0.88)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, targetW, targetH);
  }

  if (imgs.wordmark) {
    const wmRatio = imgs.wordmark.naturalWidth / Math.max(1, imgs.wordmark.naturalHeight);
    const baseWidthFrac = isSmall ? 0.86 : isPortrait ? 0.82 : 0.66;
    const baseMaxHeightFrac = isSmall ? 0.84 : isPortrait ? 0.42 : 0.64;

    let dw = targetW * baseWidthFrac * scaleFactor;
    let dh = dw / wmRatio;
    if (dh > targetH * baseMaxHeightFrac * Math.max(1, scaleFactor)) {
      dh = targetH * baseMaxHeightFrac * Math.max(1, scaleFactor);
      dw = dh * wmRatio;
    }

    const dx = (targetW - dw) / 2;
    const baseYCenter = isPortrait ? targetH * 0.68 : targetH * 0.5;
    const dy = baseYCenter - dh / 2 + (targetH * verticalOffsetPct) / 100;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = Math.max(8, targetW * 0.025);
    ctx.shadowOffsetY = Math.max(3, targetH * 0.015);
    ctx.drawImage(imgs.wordmark, dx, dy, dw, dh);
    ctx.restore();
  }
}

interface PresetPreviewCardProps {
  preset: StoreAssetPreset;
  imgs: {
    appIcon: HTMLImageElement | null;
    wordmark: HTMLImageElement | null;
    keyArt: HTMLImageElement | null;
  };
  wordmarkScalePct: number;
  verticalOffsetPct: number;
  onDownload: (preset: StoreAssetPreset) => void;
}

const PresetPreviewCard: React.FC<PresetPreviewCardProps> = ({
  preset,
  imgs,
  wordmarkScalePct,
  verticalOffsetPct,
  onDownload,
}) => {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const squintCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const maxPreviewW = 280;
    const maxPreviewH = 140;
    const ratio = preset.width / preset.height;
    let pw = maxPreviewW;
    let ph = Math.round(pw / ratio);
    if (ph > maxPreviewH) {
      ph = maxPreviewH;
      pw = Math.round(ph * ratio);
    }
    renderPresetToCanvas(
      canvas,
      preset,
      imgs,
      wordmarkScalePct,
      verticalOffsetPct,
      Math.max(32, pw),
      Math.max(32, ph)
    );

    if (preset.showSquintTest && squintCanvasRef.current) {
      renderPresetToCanvas(
        squintCanvasRef.current,
        preset,
        imgs,
        wordmarkScalePct,
        verticalOffsetPct,
        120,
        45
      );
    }
  }, [preset, imgs, wordmarkScalePct, verticalOffsetPct]);

  return (
    <div
      data-testid={`store-export-card-${preset.id}`}
      className="rounded-xl bg-[#0b101b] border border-slate-800 p-3 flex flex-col justify-between gap-2.5"
    >
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-white truncate">{preset.label}</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-[10px] text-emerald-300 shrink-0">
            {preset.width}×{preset.height}
          </span>
        </div>
        <div className="text-[10px] font-mono text-slate-400">{preset.note}</div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 rounded-lg bg-[linear-gradient(45deg,#0f172a_25%,#1e293b_25%,#1e293b_50%,#0f172a_50%,#0f172a_75%,#1e293b_75%)] bg-[length:16px_16px] p-2.5 border border-slate-800/80 min-h-[92px]">
        <canvas
          ref={previewCanvasRef}
          className="max-w-full max-h-[120px] rounded shadow-md border border-slate-700/60"
        />
        {preset.showSquintTest && (
          <div className="flex flex-col items-center gap-1 pl-2 border-l border-slate-700/80">
            <span className="text-[9px] font-mono uppercase tracking-wider text-amber-300 font-bold">
              120×45 Squint-Test
            </span>
            <canvas
              ref={squintCanvasRef}
              width={120}
              height={45}
              style={{ width: 120, height: 45 }}
              className="rounded border border-amber-400/50 shadow"
            />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <code className="text-[10px] font-mono text-slate-400 truncate">{preset.filename}</code>
        <button
          type="button"
          data-testid={`store-export-download-${preset.id}`}
          onClick={() => onDownload(preset)}
          className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-[11px] font-extrabold flex items-center gap-1 cursor-pointer transition shrink-0"
        >
          <Download className="w-3 h-3" />
          <span>⬇ Download</span>
        </button>
      </div>
    </div>
  );
};

interface SecretDeveloperVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  qaBarPinned: boolean;
  onToggleQaBarPinned: (pinned: boolean) => void;
  onNotify: (msg: string, tone?: 'emerald' | 'amber' | 'crimson') => void;
  renderQaConsoleTab: () => React.ReactNode;
}

export const SecretDeveloperVaultModal: React.FC<SecretDeveloperVaultModalProps> = ({
  isOpen,
  onClose,
  qaBarPinned,
  onToggleQaBarPinned,
  onNotify,
  renderQaConsoleTab,
}) => {
  const [activeVaultTab, setActiveVaultTab] = useState<
    'qa_tester' | 'store_exporter' | 'backend_supabase'
  >('qa_tester');
  const {
    assets,
    effectiveWordmarkUrl,
    uploadAssetFile,
    uploadSceneAssetFile,
    resetAssetSlot,
    resetSceneAssetSlot,
    setStripWordmarkWhiteBg,
  } = useBrandAssets();
  const [sceneDownloadBusy, setSceneDownloadBusy] = useState<string | null>(null);

  const [wordmarkScalePct, setWordmarkScalePct] = useState<number>(92);
  const [verticalOffsetPct, setVerticalOffsetPct] = useState<number>(0);
  const [batchDownloading, setBatchDownloading] = useState<boolean>(false);

  const [loadedImages, setLoadedImages] = useState<{
    appIcon: HTMLImageElement | null;
    wordmark: HTMLImageElement | null;
    keyArt: HTMLImageElement | null;
  }>({
    appIcon: null,
    wordmark: null,
    keyArt: null,
  });

  // Load HTMLImageElement instances whenever master asset URLs or transparency toggle change
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    Promise.all([
      loadHtmlImage(assets.appIconUrl).catch(() => loadHtmlImage(FALLBACK_SHIELD_SVG_DATA_URL).catch(() => null)),
      loadHtmlImage(effectiveWordmarkUrl).catch(() => null),
      loadHtmlImage(assets.keyArtUrl).catch(() => null),
    ]).then(([appIcon, wordmark, keyArt]) => {
      if (cancelled) return;
      setLoadedImages({ appIcon, wordmark, keyArt });
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, assets.appIconUrl, effectiveWordmarkUrl, assets.keyArtUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  const handleDownloadPreset = useCallback(
    (preset: StoreAssetPreset) => {
      try {
        const offscreen = document.createElement('canvas');
        renderPresetToCanvas(
          offscreen,
          preset,
          loadedImages,
          wordmarkScalePct,
          verticalOffsetPct,
          preset.width,
          preset.height
        );
        const dataUrl =
          preset.mimeType === 'image/jpeg'
            ? offscreen.toDataURL('image/jpeg', 0.94)
            : offscreen.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = preset.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        onNotify(`⬇ Exported ${preset.filename} (${preset.width}×${preset.height})!`, 'emerald');
      } catch {
        onNotify(`Failed to export ${preset.filename}.`, 'crimson');
      }
    },
    [loadedImages, wordmarkScalePct, verticalOffsetPct, onNotify]
  );

  const handleDownloadAllReady = useCallback(async () => {
    if (batchDownloading) return;
    setBatchDownloading(true);
    try {
      for (const preset of STORE_ASSET_EXPORT_PRESETS) {
        const offscreen = document.createElement('canvas');
        renderPresetToCanvas(
          offscreen,
          preset,
          loadedImages,
          wordmarkScalePct,
          verticalOffsetPct,
          preset.width,
          preset.height
        );
        const dataUrl =
          preset.mimeType === 'image/jpeg'
            ? offscreen.toDataURL('image/jpeg', 0.94)
            : offscreen.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = preset.filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        await new Promise((r) => setTimeout(r, 140));
      }
      onNotify(
        `📦 Batch exported all ${STORE_ASSET_EXPORT_PRESETS.length} store assets (Web PWA, Apple, Google Play & Steam)!`,
        'emerald'
      );
    } finally {
      setBatchDownloading(false);
    }
  }, [batchDownloading, loadedImages, wordmarkScalePct, verticalOffsetPct, onNotify]);

  const handleFileInput = async (slot: BrandAssetSlotId, file?: File | null) => {
    if (!file) return;
    const ok = await uploadAssetFile(slot, file);
    if (ok) {
      onNotify(`🎨 Loaded custom ${slot} master into IndexedDB & live preview!`, 'emerald');
    } else {
      onNotify(`Could not read ${file.name}.`, 'crimson');
    }
  };

  const handleSceneFileInput = async (slot: SceneAssetSlotId, file?: File | null) => {
    if (!file) return;
    const res = await uploadSceneAssetFile(slot, file);
    if (res.ok) {
      onNotify(
        `🖼️ Optimized ${file.name} -> ${res.width}×${res.height} WebP (~${res.approxKb} KB) in IndexedDB!`,
        'emerald'
      );
    } else {
      onNotify(`Could not optimize ${file.name} to WebP.`, 'crimson');
    }
  };

  const handleDownloadOptimizedSceneWebp = async (
    slot: SceneAssetSlotId,
    srcUrl: string,
    filename: string
  ) => {
    if (sceneDownloadBusy) return;
    setSceneDownloadBusy(slot);
    try {
      const optimized = await optimizeImageSrcToWebpDataUrl(srcUrl, 1280, 720, 0.82);
      const link = document.createElement('a');
      link.href = optimized.dataUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onNotify(
        `⬇ Exported ${filename} (${optimized.width}×${optimized.height} · ~${optimized.approxKb} KB WebP) for public/assets/!`,
        'emerald'
      );
    } catch {
      onNotify(
        `No image loaded yet for ${filename}. Drop an illustration first, then export optimized .webp.`,
        'amber'
      );
    } finally {
      setSceneDownloadBusy(null);
    }
  };

  const webPwaPresets = useMemo(
    () => STORE_ASSET_EXPORT_PRESETS.filter((p) => p.group === 'WEB_PWA'),
    []
  );
  const mobilePresets = useMemo(
    () => STORE_ASSET_EXPORT_PRESETS.filter((p) => p.group === 'MOBILE_STORES'),
    []
  );
  const steamPresets = useMemo(
    () => STORE_ASSET_EXPORT_PRESETS.filter((p) => p.group === 'STEAM_CAPSULES'),
    []
  );

  if (!isOpen) return null;

  return (
    <ModalPortal
      data-testid="secret-developer-vault-modal"
      backdropClassName="bg-black/85 backdrop-blur-md"
    >
      <div className="w-full max-w-6xl h-[92dvh] max-h-[92dvh] flex flex-col overflow-hidden rounded-xl bg-[#080d17] border-2 border-amber-500/55 shadow-2xl">
        {/* Vault Top Accent Beam */}
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-emerald-400 to-cyan-400 shrink-0" />

        {/* Vault Header */}
        <div className="px-5 py-3.5 bg-[#0b101b] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-white tracking-tight">
                  SECRET DEVELOPER VAULT · v7.0.9
                </h2>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
                  HIDDEN FROM PUBLIC PLAYERS
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400">
                Access anytime via Alt+Shift+D · Ctrl+Shift+D · Cmd+Shift+D or 5 rapid clicks on © Terminal Software
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="vault-tab-qa-tester"
              onClick={() => setActiveVaultTab('qa_tester')}
              className={`px-3 py-2 rounded-xl font-mono text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                activeVaultTab === 'qa_tester'
                  ? 'bg-emerald-500 text-[#060911]'
                  : 'bg-slate-900 text-slate-300 border border-slate-700 hover:text-white'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>🧪 QA &amp; Smoke Tester</span>
            </button>
            <button
              type="button"
              data-testid="vault-tab-store-exporter"
              onClick={() => setActiveVaultTab('store_exporter')}
              className={`px-3 py-2 rounded-xl font-mono text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                activeVaultTab === 'store_exporter'
                  ? 'bg-amber-400 text-[#060911]'
                  : 'bg-slate-900 text-slate-300 border border-slate-700 hover:text-white'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>🎨 Brand &amp; Scene Art Loader</span>
            </button>
            <button
              type="button"
              data-testid="vault-tab-backend-supabase"
              onClick={() => setActiveVaultTab('backend_supabase')}
              className={`px-3 py-2 rounded-xl font-mono text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                activeVaultTab === 'backend_supabase'
                  ? 'bg-sky-400 text-[#060911]'
                  : 'bg-slate-900 text-slate-300 border border-slate-700 hover:text-white'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>☁️ Backend &amp; Supabase</span>
            </button>
            <button
              type="button"
              data-testid="secret-developer-vault-close-btn"
              onClick={onClose}
              aria-label="Close Secret Developer Vault"
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Vault Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {activeVaultTab === 'qa_tester' ? (
            <div className="space-y-4">
              {/* Show Floating QA Diagnostic Bar Toggle */}
              <div className="p-4 rounded-xl bg-[#0b101b] border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    <Pin className="w-3.5 h-3.5 text-amber-400" />
                    <span>Show Floating QA Diagnostic Bar (Default OFF on Boot)</span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                    Hidden by default across Home Hub, Owner Creator, Settings, and in-game tabs. Toggle ON anytime to run the 93/93 Smoke Test from the floating bar.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="vault-pin-qa-bar-toggle"
                  onClick={() => onToggleQaBarPinned(!qaBarPinned)}
                  className={`px-3.5 py-2 rounded-xl font-mono text-xs font-extrabold border cursor-pointer transition ${
                    qaBarPinned
                      ? 'bg-amber-400 text-[#060911] border-amber-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                  }`}
                >
                  {qaBarPinned
                    ? '✓ Show Floating QA Diagnostic Bar: ON'
                    : 'Show Floating QA Diagnostic Bar: OFF'}
                </button>
              </div>

              {/* Embedded Full QA Diagnostic & Smoke Tester Console */}
              {renderQaConsoleTab()}
            </div>
          ) : activeVaultTab === 'backend_supabase' ? (
            <SupabaseBackendVaultPanel onNotify={onNotify} />
          ) : (
            <div data-testid="store-asset-exporter-studio" className="space-y-5">
              {/* Top Action Bar & Sliders */}
              <div className="p-4 rounded-2xl bg-[#0b101b] border border-amber-500/35 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-amber-400" />
                    <span>
                      HTML5 &lt;canvas&gt; Multi-Platform Store Asset Resizer &amp; Steam Capsule
                      Compositor
                    </span>
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                    Generates exact production PNG/JPG binaries for Web PWA, Microsoft Store, Apple
                    App Store, Google Play &amp; Steamworks — 100% locally in-browser.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={batchDownloading}
                  data-testid="store-export-download-all-btn"
                  onClick={handleDownloadAllReady}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 hover:brightness-110 text-[#060911] font-mono text-xs font-black flex items-center gap-2 shadow-lg cursor-pointer transition"
                >
                  <Package className="w-4 h-4" />
                  <span>
                    {batchDownloading
                      ? 'Exporting 16 Store Assets...'
                      : `📦 Download All Ready Assets (${STORE_ASSET_EXPORT_PRESETS.length})`}
                  </span>
                </button>
              </div>

              {/* 3 Master Asset Dropzones */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
                {(
                  [
                    {
                      slot: 'appIcon' as BrandAssetSlotId,
                      title: '1. 1:1 Shield App Icon Master',
                      defaultPath: '/assets/app-icon.png',
                      previewUrl: assets.appIconUrl,
                    },
                    {
                      slot: 'wordmark' as BrandAssetSlotId,
                      title: '2. GRIDIRON MOGUL Wordmark Master',
                      defaultPath: '/assets/wordmark.png',
                      previewUrl: effectiveWordmarkUrl,
                    },
                    {
                      slot: 'keyArt' as BrandAssetSlotId,
                      title: '3. Wide Comic-Noir Key Art Backdrop',
                      defaultPath: '/assets/key-art.jpg',
                      previewUrl: assets.keyArtUrl,
                    },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.slot}
                    data-testid={`vault-master-dropzone-${item.slot}`}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files?.[0];
                      if (file) void handleFileInput(item.slot, file);
                    }}
                    className="rounded-xl bg-[#0b101b] border border-slate-800 hover:border-emerald-500/45 p-3.5 space-y-3 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-white">{item.title}</div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {assets.hasCustomOverride[item.slot]
                            ? 'IndexedDB Custom Override Active'
                            : `Auto-loaded: ${item.defaultPath}`}
                        </div>
                      </div>
                      {assets.hasCustomOverride[item.slot] && (
                        <button
                          type="button"
                          onClick={() => void resetAssetSlot(item.slot)}
                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
                          title="Reset to default /assets/ master"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="h-28 rounded-lg bg-[linear-gradient(45deg,#0f172a_25%,#1e293b_25%,#1e293b_50%,#0f172a_50%,#0f172a_75%,#1e293b_75%)] bg-[length:14px_14px] border border-slate-800 flex items-center justify-center overflow-hidden p-2">
                      <img
                        src={item.previewUrl}
                        alt={item.title}
                        className="max-h-full max-w-full object-contain rounded"
                      />
                    </div>

                    {item.slot === 'wordmark' && (
                      <label className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-950 border border-emerald-500/35 cursor-pointer">
                        <span className="text-[11px] font-mono text-emerald-300 font-bold flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>Auto-Strip White Background (True Transparency)</span>
                        </span>
                        <input
                          type="checkbox"
                          data-testid="vault-strip-wordmark-white-toggle"
                          checked={assets.stripWordmarkWhiteBg}
                          onChange={(e) => setStripWordmarkWhiteBg(e.target.checked)}
                          className="accent-emerald-500 w-4 h-4 cursor-pointer"
                        />
                      </label>
                    )}

                    <label className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Drag &amp; Drop or Replace Master Image</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => void handleFileInput(item.slot, e.target.files?.[0])}
                      />
                    </label>
                  </div>
                ))}
              </div>

              {/* 9-Scene Executive Art Suite (Auto-1280x720 WebP Loader — Stored Strictly in gridiron_mogul_brand_assets IDB) */}
              <div
                data-testid="vault-nine-scene-art-suite"
                className="p-4 rounded-2xl bg-[#0b101b] border border-cyan-500/35 space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-mono font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4" />
                      <span>14-Scene Comic-Noir Art Suite (Auto-1280×720 WebP · 0.82 Quality)</span>
                    </h4>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                      Drop any PNG/JPG/WebP into a scene slot to downscale &amp; store in{' '}
                      <code>gridiron_mogul_brand_assets</code> IndexedDB (never inside dynasty saves). Export lightweight .webp files directly for{' '}
                      <code>public/assets/</code>.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {SCENE_ASSET_SLOTS.map((scene) => {
                    const activeUrl = assets.sceneUrls[scene.slot];
                    const isCustom = assets.hasCustomSceneOverride[scene.slot];
                    return (
                      <div
                        key={scene.slot}
                        data-testid={`vault-scene-dropzone-${scene.slot}`}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const file = e.dataTransfer.files?.[0];
                          if (file) void handleSceneFileInput(scene.slot, file);
                        }}
                        className="rounded-xl bg-[#080d17] border border-slate-800 hover:border-cyan-400/50 p-3 flex flex-col justify-between gap-2.5 transition"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-white truncate">
                              {scene.title}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">
                              {scene.screenLabel}
                            </div>
                            <div className="text-[10px] font-mono text-emerald-300/90 truncate mt-0.5">
                              {isCustom ? 'Custom WebP Active (IDB)' : `/assets/${scene.filename}`}
                            </div>
                          </div>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => void resetSceneAssetSlot(scene.slot)}
                              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer shrink-0"
                              title="Reset to default /assets/ .webp"
                            >
                              <RotateCcw className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        <div className="h-24 rounded-lg bg-[#050811] border border-slate-800/90 overflow-hidden flex items-center justify-center relative">
                          <img
                            src={activeUrl}
                            alt={scene.title}
                            loading="lazy"
                            decoding="async"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                            className="w-full h-full object-cover"
                          />
                          <span className="pointer-events-none text-[10px] font-mono text-slate-500">
                            {scene.filename}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <label className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition whitespace-nowrap">
                            <Upload className="w-3 h-3 shrink-0" />
                            <span>Drop / Upload</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={(e) =>
                                void handleSceneFileInput(scene.slot, e.target.files?.[0])
                              }
                            />
                          </label>
                          <button
                            type="button"
                            data-testid={`vault-scene-download-${scene.slot}`}
                            disabled={sceneDownloadBusy === scene.slot}
                            onClick={() =>
                              void handleDownloadOptimizedSceneWebp(
                                scene.slot,
                                activeUrl,
                                scene.filename
                              )
                            }
                            className="py-1.5 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#060911] font-mono text-[10px] font-extrabold flex items-center gap-1 cursor-pointer transition whitespace-nowrap shrink-0"
                            title={`Download optimized 1280×720 WebP (${scene.filename})`}
                          >
                            <Download className="w-3 h-3 shrink-0" />
                            <span>⬇ .webp</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Steam Capsule Wordmark Placement Sliders */}
              <div className="p-4 rounded-xl bg-[#0b101b] border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-300 font-bold flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Wordmark Scale % (Steam Capsules)</span>
                    </span>
                    <span className="text-emerald-300 font-black">{wordmarkScalePct}%</span>
                  </div>
                  <input
                    type="range"
                    data-testid="vault-wordmark-scale-slider"
                    min={60}
                    max={120}
                    step={1}
                    value={wordmarkScalePct}
                    onChange={(e) => setWordmarkScalePct(Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-300 font-bold flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-amber-400" />
                      <span>Vertical Offset (Steam Capsules)</span>
                    </span>
                    <span className="text-amber-300 font-black">
                      {verticalOffsetPct > 0 ? `+${verticalOffsetPct}%` : `${verticalOffsetPct}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid="vault-wordmark-offset-slider"
                    min={-30}
                    max={30}
                    step={1}
                    value={verticalOffsetPct}
                    onChange={(e) => setVerticalOffsetPct(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* Section 1: Web PWA, Favicon & Microsoft Store */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-mono font-black uppercase tracking-wider text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>1. Web PWA, Browser Favicon &amp; Microsoft Store (5 Assets)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {webPwaPresets.map((preset) => (
                    <PresetPreviewCard
                      key={preset.id}
                      preset={preset}
                      imgs={loadedImages}
                      wordmarkScalePct={wordmarkScalePct}
                      verticalOffsetPct={verticalOffsetPct}
                      onDownload={handleDownloadPreset}
                    />
                  ))}
                </div>
              </div>

              {/* Section 2: Apple App Store & Google Play */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-mono font-black uppercase tracking-wider text-cyan-300">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>2. Apple App Store &amp; Google Play Console (2 Assets)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {mobilePresets.map((preset) => (
                    <PresetPreviewCard
                      key={preset.id}
                      preset={preset}
                      imgs={loadedImages}
                      wordmarkScalePct={wordmarkScalePct}
                      verticalOffsetPct={verticalOffsetPct}
                      onDownload={handleDownloadPreset}
                    />
                  ))}
                </div>
              </div>

              {/* Section 3: Steam Store & Library Capsules */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-mono font-black uppercase tracking-wider text-amber-300">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>3. Steam Store &amp; Library Capsules (9 Auto-Composited Assets)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {steamPresets.map((preset) => (
                    <PresetPreviewCard
                      key={preset.id}
                      preset={preset}
                      imgs={loadedImages}
                      wordmarkScalePct={wordmarkScalePct}
                      verticalOffsetPct={verticalOffsetPct}
                      onDownload={handleDownloadPreset}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  );
};
