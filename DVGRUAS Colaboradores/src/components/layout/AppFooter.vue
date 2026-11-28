<script setup>
import { getFooterConfig } from '@/config/footer';

const footer = getFooterConfig();
</script>

<template>
  <footer class="footer">
    <div class="container-fluid">
      <div class="row">
        <div class="col-md-6 footer-copyright">
          <p class="mb-0">{{ footer.copyright }}</p>
        </div>
        <div class="col-md-6">
          <p class="float-end mb-0">{{ footer.note }}</p>
        </div>
      </div>
    </div>
  </footer>
</template>
