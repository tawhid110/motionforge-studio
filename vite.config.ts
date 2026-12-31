import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({command}) => {
  const base = command === 'build' ? process.env.VITE_BASE_PATH || './' : '/';
  const projectRoot = import.meta.dirname;
  return {
    base,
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
          const distDir = path.resolve(projectRoot, 'dist');
          const srcAssets = path.resolve(projectRoot, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'inject-pwa-precache-assets',
        apply: 'build',
        closeBundle(): void {
          const distDir = path.resolve(projectRoot, 'dist');
          const serviceWorkerPath = path.resolve(distDir, 'sw.js');
          const bundledAssetsPath = path.resolve(distDir, 'assets');
          if (!fs.existsSync(serviceWorkerPath) || !fs.existsSync(bundledAssetsPath)) {
            throw new Error('Could not generate the offline precache list: expected build output is missing.');
          }
          const bundledAssets = fs
            .readdirSync(bundledAssetsPath, {withFileTypes: true})
            .filter((entry) => entry.isFile() && /\.(?:css|js)$/.test(entry.name))
            .map((entry) => `./assets/${entry.name}`);
          const source = fs.readFileSync(serviceWorkerPath, 'utf8');
          const marker = 'const BUILD_ASSETS = [];';
          if (!source.includes(marker)) {
            throw new Error('Could not inject the offline precache list into public/sw.js.');
          }
          fs.writeFileSync(
            serviceWorkerPath,
            source.replace(marker, `const BUILD_ASSETS = ${JSON.stringify(bundledAssets)};`),
          );
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: [
        {find: '@', replacement: path.resolve(projectRoot, '.')},
        {find: /^three$/, replacement: path.resolve(projectRoot, 'node_modules/three/src/Three.js')},
      ],
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: (moduleId) => {
                  const normalizedId = moduleId.replaceAll('\\', '/');
                  const threePath = normalizedId.split('/node_modules/three/')[1] ?? '';
                  const folders = threePath.split('/').slice(0, -1);
                  return `three-${folders.slice(0, 3).join('-') || 'core'}`;
                },
                debugName: 'Three.js source modules',
                test: /[\\/]node_modules[\\/]three[\\/]/,
                minSize: 0,
              },
              {
                name: 'react',
                test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                minSize: 0,
              },
              {
                name: 'rendering',
                test: /[\\/]src[\\/]shared[\\/]rendering[\\/]/,
                minSize: 0,
              },
              {
                name: 'editor',
                test: /[\\/]src[\\/]features[\\/]editor[\\/]/,
                minSize: 0,
              },
            ],
          },
        },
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
