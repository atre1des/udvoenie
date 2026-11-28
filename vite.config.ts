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
    emptyOutDir: true,
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        entryFileNames: 'app.js',
        assetFileNames: asset => asset.names.some(name => name.endsWith('.css')) ? 'style.css' : '[name][extname]',
      },
    },
  },
});
