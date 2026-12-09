<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import HeaderUserMenu from "./HeaderUserMenu.vue";
import { useAuth } from "@/stores/auth";

const emit = defineEmits(["toggle-sidebar"]);
const router = useRouter();
const { user, logout } = useAuth();

const userMenuOpen = ref(false);
const userMenuRef = ref(null);
const isDark = ref(false);

function toggleUserMenu() {
  userMenuOpen.value = !userMenuOpen.value;
}

function onDocumentClick(event) {
  if (userMenuRef.value && !userMenuRef.value.contains(event.target)) {
    userMenuOpen.value = false;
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
});

onBeforeUnmount(() => {
  document.removeEventListener("click", onDocumentClick);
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
        <div class="form-group-header d-lg-block d-none">
          <div class="Typeahead Typeahead--twitterUsers">
            <div class="u-posRelative d-flex align-items-center">
              <input
                class="demo-input py-0 Typeahead-input form-control-plaintext w-100"
                type="text"
                placeholder="Buscar expediente, cliente..."
                name="q"
              />
              <i class="search-bg iconly-Search icli"></i>
            </div>
          </div>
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
