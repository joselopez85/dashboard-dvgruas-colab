import { createApp } from 'vue';
import App from './App.vue';
import router from './router';

// Paleta y configuración de gráficos de la plantilla.
import './config/theme';
// Estilos propios: deben cargarse después de los CSS de Admiro.
import './styles/theme.css';
import './styles/app.css';

const app = createApp(App);

app.use(router);

app.mount('#app');
