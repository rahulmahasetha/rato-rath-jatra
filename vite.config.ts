import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `--mode single` packs the whole game into one HTML file that can be shared or opened anywhere.
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    // Relative paths, so the build works from any folder, including GitHub Pages.
    base: './',
    plugins: single ? [viteSingleFile()] : [],
    build: {
      target: 'es2022',
      outDir: single ? 'dist-single' : 'dist',
      assetsInlineLimit: single ? Number.MAX_SAFE_INTEGER : 4096,
      chunkSizeWarningLimit: 1500,
    },
  };
});
