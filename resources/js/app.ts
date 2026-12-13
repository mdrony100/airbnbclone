import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

/**
 * Vue entry point, loaded by resources/views/app.blade.php through @vite().
 * Tailwind ships separately as resources/css/app.css in the same Vite input
 * list, so there is no CSS import here.
 */
createApp(App).use(createPinia()).use(router).mount('#app')
