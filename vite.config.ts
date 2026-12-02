import { copyFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const root = resolve(import.meta.dirname, 'public');
const outDir = resolve(import.meta.dirname, 'dist');

function copyPwaAssets(): Plugin {
  return {
    name: 'copy-pwa-assets',
    async writeBundle() {
      await Promise.all(['sw.js', 'manifest.webmanifest', 'icon.png', 'icon-192.png']
        .map(file => copyFile(resolve(root, file), resolve(outDir, file))));
    },
  };
}

export default defineConfig({
  root,
  base: './',
  publicDir: false,
  plugins: [copyPwaAssets()],
  build: {
    outDir,
    modulePreload: { polyfill: false },
    emptyOutDir: true,
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: { app: resolve(root, 'index.html'), account: resolve(root, 'account.html') },
      output: {
        entryFileNames: '[name].js',
        assetFileNames: asset => asset.names.some(name => name.endsWith('.css')) ? 'style.css' : '[name][extname]',
      },
    },
  },
});
