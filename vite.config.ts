import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const publicPortraitsDir = path.resolve(__dirname, 'public/portraits');
  const publicBannersDir = path.resolve(__dirname, 'public/banners');
  const availableFemaleExecPortraits = fs.existsSync(publicPortraitsDir)
    ? fs
        .readdirSync(publicPortraitsDir)
        .filter((f) => /^exec_f_\d+\.webp$/i.test(f))
        .sort()
        .map((f) => `/portraits/${f}`)
    : [];
  const availablePublicBanners = fs.existsSync(publicBannersDir)
    ? fs
        .readdirSync(publicBannersDir)
        .filter((f) => /\.webp$/i.test(f))
        .sort()
        .map((f) => `/banners/${f}`)
    : [];

  return {
    define: {
      __AVAILABLE_FEMALE_EXEC_PORTRAITS__: JSON.stringify(availableFemaleExecPortraits),
      __AVAILABLE_PUBLIC_BANNERS__: JSON.stringify(availablePublicBanners),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
