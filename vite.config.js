import { defineConfig } from 'vite';
// base './' lets the built site work from any folder or hosting path
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 } });
