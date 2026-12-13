import { defineConfig } from 'vite'
import laravel from 'laravel-vite-plugin'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

/**
 * Single build for the Laravel + Vue application.
 *
 * `resources/js/app.ts` boots the Vue SPA that Laravel serves from
 * `resources/views/app.blade.php`; `resources/css/app.css` carries Tailwind.
 * In dev, `/api` is proxied to `php artisan serve` on port 8000.
 */
export default defineConfig({
  plugins: [
    laravel({
      input: ['resources/css/app.css', 'resources/js/app.ts'],
      refresh: true,
    }),
    vue(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./resources/js', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    host: true,
    watch: {
      ignored: ['**/storage/framework/views/**'],
    },
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true },
    },
  },
})
