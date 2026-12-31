import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

/** Tailwind and the `~/*` alias, without React Router or a server build. */
export default defineConfig({
  plugins: [tailwindcss()],
  resolve: {
    tsconfigPaths: true,
  },
});
