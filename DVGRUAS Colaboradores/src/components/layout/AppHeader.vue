<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import HeaderUserMenu from "./HeaderUserMenu.vue";
import { formatearFechaHoraUsuario } from "@/config/usuarios";
import { serviciosService } from "@/services/api";
import { useAuth } from "@/stores/auth";
import {
  cargarNotificaciones,
  refrescarNotificaciones,
  useNotificacionesState,
} from "@/stores/notificaciones";

const emit = defineEmits(["toggle-sidebar"]);
const router = useRouter();
const { user, logout } = useAuth();

const userMenuOpen = ref(false);
const userMenuRef = ref(null);
const notifMenuOpen = ref(false);
const notifMenuRef = ref(null);
const isDark = ref(false);
const notificacionesState = useNotificacionesState();
let notificacionesTimer = null;
const noLeidas = computed(() => notificacionesState.contador.no_leidas);
const recientes = computed(() => notificacionesState.recientes);

const searchRef = ref(null);
const searchQuery = ref("");
const suggestions = ref([]);
const suggestionsOpen = ref(false);
const loadingSuggestions = ref(false);
const activeSuggestion = ref(-1);
let suggestionsTimer = null;
let suggestionsRequest = 0;

function toggleUserMenu() {
  userMenuOpen.value = !userMenuOpen.value;
  if (userMenuOpen.value) notifMenuOpen.value = false;
}

function toggleNotifMenu() {
  notifMenuOpen.value = !notifMenuOpen.value;
  if (notifMenuOpen.value) {
    userMenuOpen.value = false;
    refrescarNotificaciones();
  }
}

function irANotificaciones() {
  notifMenuOpen.value = false;
  router.push({ name: 'notifications' });
}

function resumenMensaje(mensaje) {
  const texto = String(mensaje ?? '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return texto.length > 110 ? `${texto.slice(0, 110)}…` : texto;
}

function onDocumentClick(event) {
  if (userMenuRef.value && !userMenuRef.value.contains(event.target)) {
    userMenuOpen.value = false;
  }

  if (notifMenuRef.value && !notifMenuRef.value.contains(event.target)) {
    notifMenuOpen.value = false;
  }

  if (searchRef.value && !searchRef.value.contains(event.target)) {
    closeSuggestions();
  }
}

function closeSuggestions() {
  suggestionsOpen.value = false;
  activeSuggestion.value = -1;
}

function clearSuggestionsTimer() {
  if (suggestionsTimer) {
    clearTimeout(suggestionsTimer);
    suggestionsTimer = null;
  }
}

function onSearchInput() {
  clearSuggestionsTimer();
  activeSuggestion.value = -1;

  const texto = searchQuery.value.trim();

  if (!texto) {
    suggestionsRequest += 1;
    suggestions.value = [];
    loadingSuggestions.value = false;
    closeSuggestions();
    return;
  }

  loadingSuggestions.value = true;
  suggestionsOpen.value = true;
  suggestionsTimer = setTimeout(() => loadSuggestions(texto), 250);
}

async function loadSuggestions(texto) {
  const numero = ++suggestionsRequest;
  const consulta = String(texto ?? "").trim();

  if (!consulta) return;

  try {
    const datos = await serviciosService.sugerencias(consulta, 8);

    if (numero !== suggestionsRequest || consulta !== searchQuery.value.trim()) {
      return;
    }

    suggestions.value = Array.isArray(datos) ? datos : [];
    suggestionsOpen.value = true;
  } catch {
    if (numero === suggestionsRequest) {
      suggestions.value = [];
      suggestionsOpen.value = true;
    }
  } finally {
    if (numero === suggestionsRequest) loadingSuggestions.value = false;
  }
}

function onSearchFocus() {
  if (!searchQuery.value.trim()) return;

  suggestionsOpen.value = true;

  if (!suggestions.value.length && !loadingSuggestions.value) {
    onSearchInput();
  }
}

function goToSearch(texto) {
  const termino = String(texto ?? "").trim();

  if (!termino) return;

  closeSuggestions();
  router.push({ path: "/buscar", query: { q: termino } });
}

function goToSuggestion(item) {
  const termino = String(
    item?.expediente || item?.matricula || item?.cliente || searchQuery.value,
  ).trim();

  if (!termino) return;

  searchQuery.value = termino;
  goToSearch(termino);
}

function onSearchKeydown(event) {
  if (event.key === "Escape") {
    closeSuggestions();
    return;
  }

  if (!suggestions.value.length) {
    if (event.key === "ArrowDown" && searchQuery.value.trim()) {
      event.preventDefault();
      suggestionsOpen.value = true;
    }
    return;
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();
    suggestionsOpen.value = true;
    activeSuggestion.value =
      (activeSuggestion.value + 1) % suggestions.value.length;
    return;
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();
    suggestionsOpen.value = true;
    activeSuggestion.value =
      activeSuggestion.value <= 0
        ? suggestions.value.length - 1
        : activeSuggestion.value - 1;
    return;
  }

  if (event.key === "Enter") {
    event.preventDefault();

    if (
      suggestionsOpen.value &&
      activeSuggestion.value >= 0 &&
      suggestions.value[activeSuggestion.value]
    ) {
      goToSuggestion(suggestions.value[activeSuggestion.value]);
      return;
    }

    goToSearch(searchQuery.value);
  }
}

function toggleDarkMode() {
  isDark.value = !isDark.value;
  document.body.classList.toggle("dark-only", isDark.value);
  document.body.classList.toggle("light", !isDark.value);
  localStorage.setItem("mode", isDark.value ? "dark-only" : "light");
}

async function handleUserAction(action) {
  userMenuOpen.value = false;

  if (action === 'logout') {
    await logout();
    await router.replace({ name: 'login' });
  }
}

onMounted(() => {
  isDark.value = localStorage.getItem("mode") === "dark-only";
  document.body.classList.toggle("dark-only", isDark.value);
  document.body.classList.toggle("light", !isDark.value);
  document.addEventListener("click", onDocumentClick);

  cargarNotificaciones({ silencioso: true });
  notificacionesTimer = setInterval(() => {
    refrescarNotificaciones();
  }, 30000);
});

onBeforeUnmount(() => {
  clearSuggestionsTimer();
  suggestionsRequest += 1;
  document.removeEventListener("click", onDocumentClick);

  if (notificacionesTimer) {
    clearInterval(notificacionesTimer);
    notificacionesTimer = null;
  }
});
</script>

<template>
  <header class="page-header row">
    <div class="logo-wrapper d-flex align-items-center col-auto">
      <RouterLink to="/" aria-label="Ir al panel">
        <img
          class="light-logo img-fluid dv-header-logo"
          src="/assets/images/logo/logo-dv-light.webp"
          alt="DV Grúas"
        />
        <img
          class="dark-logo img-fluid dv-header-logo"
          src="/assets/images/logo/logo-dv-black.webp"
          alt="DV Grúas"
        />
      </RouterLink>
      <a
        class="close-btn toggle-sidebar"
        href="javascript:void(0)"
        aria-label="Mostrar u ocultar menú"
        @click.prevent="emit('toggle-sidebar')"
      >
        <svg class="svg-color">
          <use href="/assets/svg/iconly-sprite.svg#Category"></use>
        </svg>
      </a>
    </div>

    <div class="page-main-header col">
      <div class="header-left">
        <div
          ref="searchRef"
          class="form-group-header d-lg-block d-none dv-header-search"
        >
          <form
            class="Typeahead Typeahead--twitterUsers mb-0"
            role="search"
            @submit.prevent="goToSearch(searchQuery)"
          >
            <div class="u-posRelative d-flex align-items-center">
              <input
                v-model="searchQuery"
                class="demo-input py-0 Typeahead-input form-control-plaintext w-100"
                type="text"
                placeholder="Buscar expediente, cliente o matrícula..."
                name="q"
                autocomplete="off"
                role="combobox"
                aria-label="Buscar servicios por expediente, cliente o matrícula"
                aria-autocomplete="list"
                aria-controls="dv-header-search-suggestions"
                :aria-expanded="
                  suggestionsOpen && Boolean(searchQuery.trim())
                "
                @input="onSearchInput"
                @focus="onSearchFocus"
                @keydown="onSearchKeydown"
              />
              <button
                class="dv-header-search__submit"
                type="submit"
                title="Buscar"
                aria-label="Buscar"
              >
                <i class="search-bg iconly-Search icli" aria-hidden="true"></i>
              </button>

              <div
                v-if="suggestionsOpen && searchQuery.trim()"
                id="dv-header-search-suggestions"
                class="dv-header-search__dropdown"
                role="listbox"
              >
                <div
                  v-if="loadingSuggestions"
                  class="dv-header-search__state"
                >
                  Buscando...
                </div>

                <template v-else-if="suggestions.length">
                  <button
                    v-for="(item, indice) in suggestions"
                    :key="item.id_servicio || item.id || indice"
                    class="dv-header-search__item"
                    :class="{ 'is-active': indice === activeSuggestion }"
                    type="button"
                    role="option"
                    :aria-selected="indice === activeSuggestion"
                    @mouseenter="activeSuggestion = indice"
                    @click="goToSuggestion(item)"
                  >
                    <span class="dv-header-search__expediente">
                      {{ item.expediente || item.matricula || "—" }}
                    </span>
                    <span class="dv-header-search__meta">
                      {{ item.cliente || "—" }} · {{ item.matricula || "—" }}
                    </span>
                  </button>
                </template>

                <div v-else class="dv-header-search__state">
                  Sin resultados
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div class="nav-right">
        <ul class="header-right">
          <li>
            <a
              class="dark-mode"
              href="javascript:void(0)"
              :class="{ active: isDark }"
              aria-label="Cambiar modo claro/oscuro"
              @click.prevent="toggleDarkMode"
              style="visibility: hidden"
            >
              <svg>
                <use href="/assets/svg/iconly-sprite.svg#moondark"></use>
              </svg>
            </a>
          </li>

          <li ref="notifMenuRef" class="custom-dropdown dv-notificaciones-header">
            <a
              href="javascript:void(0)"
              class="dv-notificaciones-btn"
              :class="{ active: notifMenuOpen }"
              role="button"
              :aria-label="`Notificaciones${noLeidas > 0 ? `: ${noLeidas} sin leer` : ''}`"
              :aria-expanded="notifMenuOpen"
              @click.prevent.stop="toggleNotifMenu"
            >
              <svg>
                <use href="/assets/svg/iconly-sprite.svg#notification"></use>
              </svg>
            </a>
            <span
              v-if="noLeidas > 0"
              class="badge rounded-pill badge-primary dv-notificaciones-badge"
            >
              {{ noLeidas > 99 ? "99+" : noLeidas }}
            </span>

            <div
              v-if="notifMenuOpen"
              class="custom-menu notification-dropdown show py-0 overflow-hidden dv-notificaciones-dropdown"
            >
              <h3 class="title bg-primary-light dropdown-title">
                Notificaciones
                <RouterLink
                  to="/notificaciones"
                  class="font-primary"
                  @click="notifMenuOpen = false"
                >
                  Ver todas
                </RouterLink>
              </h3>

              <ul class="activity-timeline">
                <li
                  v-if="notificacionesState.cargando && recientes.length === 0"
                  class="dv-notificaciones-vacio"
                >
                  Cargando notificaciones...
                </li>
                <li
                  v-else-if="recientes.length === 0"
                  class="dv-notificaciones-vacio"
                >
                  No hay notificaciones sin leer.
                </li>
                <li v-for="item in recientes" :key="item.id">
                  <button
                    class="dv-notificacion-item"
                    type="button"
                    @click="irANotificaciones"
                  >
                    <span
                      class="dv-notificacion-dot"
                      :class="item.tipo === 'ALERT' ? 'is-alert' : 'is-info'"
                      aria-hidden="true"
                    ></span>
                    <span class="dv-notificacion-body">
                      <span class="dv-notificacion-meta">
                        {{ formatearFechaHoraUsuario(item.fecha_creacion) }}
                      </span>
                      <strong>{{ item.titulo }}</strong>
                      <span class="dv-notificacion-texto">
                        {{ resumenMensaje(item.mensaje) }}
                      </span>
                    </span>
                  </button>
                </li>
              </ul>
            </div>
          </li>

          <li ref="userMenuRef" class="profile-nav custom-dropdown">
            <div
              class="user-wrap dv-cursor-pointer"
              role="button"
              tabindex="0"
              @click.stop="toggleUserMenu"
              @keydown.enter="toggleUserMenu"
            >
              <div class="user-img">
                <img
                  src="/assets/images/avatars/user-def-avatar.webp"
                  alt="Avatar del colaborador"
                  width="38"
                  height="38"
                />
              </div>
              <div class="user-content">
                <h6>{{ user?.name || "Colaborador" }}</h6>
                <p class="mb-0">
                  {{ user?.role || "DV Grúas" }}
                  <i class="fa-solid fa-chevron-down"></i>
                </p>
              </div>
            </div>

            <HeaderUserMenu
              v-if="userMenuOpen"
              @action="handleUserAction"
              @select="userMenuOpen = false"
            />
          </li>
        </ul>
      </div>
    </div>
  </header>
</template>
