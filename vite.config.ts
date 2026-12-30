import { defineConfig } from 'vite';
import { dropMemosPlugin } from './scripts/drop-memos.mjs';
import { filesPlugin } from './scripts/files-plugin.mjs';

export default defineConfig({
  base: './',
  plugins: [dropMemosPlugin(), filesPlugin()],
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
});
