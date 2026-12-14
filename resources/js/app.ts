import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

/**
 * Vue entry point, loaded by resources/views/app.blade.php through @vite().
 * Tailwind ships separately as resources/css/app.css in the same Vite input
 * list, so there is no CSS import here.
 */
/**
 * Recover automatically when a new production build replaces old lazy-loaded
 * route chunks while a browser tab is still open.
 */
const RELOAD_KEY = 'staynest.chunk-reload'

window.addEventListener('vite:preloadError', (event) => {
  if (sessionStorage.getItem(RELOAD_KEY) === '1') return
  sessionStorage.setItem(RELOAD_KEY, '1')
  event.preventDefault()
  window.location.reload()
})

router.onError((error, to) => {
  const message = error instanceof Error ? error.message : String(error)
  if (
    /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk/i.test(message) &&
    sessionStorage.getItem(RELOAD_KEY) !== '1'
  ) {
    sessionStorage.setItem(RELOAD_KEY, '1')
    window.location.assign(to.fullPath)
  }
})

router.afterEach(() => {
  sessionStorage.removeItem(RELOAD_KEY)
})

createApp(App).use(createPinia()).use(router).mount('#app')
