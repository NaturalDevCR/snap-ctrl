<script setup lang="ts">
import { t } from "@/i18n";
import { useAuthStore } from "@/stores/auth";
import { useSettingsStore } from "@/stores/settings";

const auth = useAuthStore();
const settings = useSettingsStore();
</script>

<template>
  <div class="zone-view-controls">
    <select v-model="settings.zoneSortMode" :aria-label="t('Sort zones')">
      <option value="custom">{{ t("Saved order") }}</option>
      <option value="playing">{{ t("Playing first") }}</option>
    </select>
    <button
      v-if="auth.canShowAudioMatrix"
      type="button"
      :aria-label="t('Audio matrix')"
      :aria-pressed="auth.audioMatrixOpen"
      @click="auth.audioMatrixOpen = !auth.audioMatrixOpen"
    >
      {{ t("Audio matrix") }}
    </button>
  </div>
</template>

<style scoped>
.zone-view-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.zone-view-controls > * {
  min-height: 44px;
  padding-inline: 12px;
  border: 1px solid var(--border);
  border-radius: var(--zone-view-control-radius, 999px);
  background: var(--surface-1);
  color: var(--text-secondary);
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}
.zone-view-controls > :hover {
  background: var(--surface-2);
  color: var(--text-primary);
}
.zone-view-controls > :focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}
.zone-view-controls [aria-pressed="true"] {
  border-color: var(--focus);
  background: color-mix(in srgb, var(--focus) 14%, var(--surface-1));
  color: var(--text-primary);
}
</style>
