<template>
  <AppDialog
    :open="isOpen"
    :title="t('Server Information')"
    title-icon="mdi-server"
    @close="close"
  >
    <div
      v-if="serverInfo && serverInfo.server && serverInfo.server.server"
      class="space-y-6"
    >
      <!-- Server Status Header -->
      <div class="flex items-center gap-4 pb-4 border-b border-[var(--border)]">
        <div
          class="w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0"
        >
          <span class="mdi mdi-raspberry-pi text-3xl"></span>
        </div>
        <div class="min-w-0">
          <h4 class="font-bold text-xl text-[var(--text-primary)] truncate">
            {{ serverInfo.server.server.host.name || "Snapserver" }}
          </h4>
          <p class="text-sm text-[var(--text-tertiary)] font-mono truncate">
            {{ serverInfo.server.server.host.ip }}
          </p>
        </div>
      </div>

      <!-- Info Grid -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label
            class="block text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-1"
          >
            {{ t("IP Address") }}
          </label>
          <p class="text-sm font-medium text-[var(--text-primary)] font-mono">
            {{ displayIp }}
          </p>
        </div>

        <div>
          <label
            class="block text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-1"
          >
            {{ t("Version") }}
          </label>
          <p class="text-sm font-medium text-[var(--text-primary)]">
            v{{ serverInfo.server.server.snapserver.version }}
          </p>
        </div>

        <div>
          <label
            class="block text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-1"
          >
            {{ t("Protocol") }}
          </label>
          <p class="text-sm font-medium text-[var(--text-primary)]">
            v{{ serverInfo.server.server.snapserver.protocolVersion }}
          </p>
        </div>

        <div>
          <label
            class="block text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-1"
          >
            {{ t("OS") }}
          </label>
          <p class="text-sm font-medium text-[var(--text-primary)]">
            {{ serverInfo.server.server.host.os }}
          </p>
        </div>

        <div>
          <label
            class="block text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-1"
          >
            {{ t("Arch") }}
          </label>
          <p class="text-sm font-medium text-[var(--text-primary)]">
            {{ serverInfo.server.server.host.arch }}
          </p>
        </div>

        <div>
          <label
            class="block text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider mb-1"
          >
            {{ t("MAC Address") }}
          </label>
          <p class="text-sm font-medium text-[var(--text-primary)] font-mono">
            {{ serverInfo.server.server.host.mac }}
          </p>
        </div>
      </div>

      <!-- Stats -->
      <div
        class="bg-[var(--surface-2)] rounded-lg p-4 grid grid-cols-3 gap-2 text-center"
      >
        <div>
          <div class="text-lg font-bold text-blue-600 dark:text-blue-400">
            {{ groupsCount }}
          </div>
          <div class="text-xs text-[var(--text-tertiary)]">
            {{ t("Zones") }}
          </div>
        </div>
        <div>
          <div class="text-lg font-bold text-blue-600 dark:text-blue-400">
            {{ clientsCount }}
          </div>
          <div class="text-xs text-[var(--text-tertiary)]">
            {{ t("Speakers") }}
          </div>
        </div>
        <div>
          <div class="text-lg font-bold text-blue-600 dark:text-blue-400">
            {{ streamsCount }}
          </div>
          <div class="text-xs text-[var(--text-tertiary)]">
            {{ t("Sources") }}
          </div>
        </div>
      </div>

      <button
        v-if="canShowActivity"
        type="button"
        class="w-full min-h-11 flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] hover:bg-[var(--surface-3)] transition-colors"
        @click="showActivity"
      >
        <span
          class="flex items-center gap-2 font-medium text-[var(--text-primary)]"
        >
          <span class="mdi mdi-history text-lg" aria-hidden="true"></span>
          {{ t("Activity") }}
        </span>
        <span
          class="mdi mdi-chevron-right text-[var(--text-tertiary)]"
          aria-hidden="true"
        ></span>
      </button>
    </div>
    <div
      v-else
      class="flex flex-col items-center justify-center py-8 text-[var(--text-tertiary)]"
    >
      <span class="mdi mdi-loading mdi-spin text-3xl mb-2"></span>
      <p>{{ t("Loading server info...") }}</p>
    </div>

    <template #footer>
      <div class="w-full flex justify-end">
        <button
          class="px-4 py-2 min-h-11 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg shadow-sm transition-colors"
          @click="close"
        >
          {{ t("Close") }}
        </button>
      </div>
    </template>
  </AppDialog>
</template>

<script setup lang="ts">
import { t } from "@/i18n";
import { computed } from "vue";
import { useSnapcastStore } from "@/stores/snapcast";
import { useSettingsStore } from "@/stores/settings";
import { useAuthStore } from "@/stores/auth";
import AppDialog from "@/components/AppDialog.vue";

const props = defineProps<{
  isOpen: boolean;
}>();

const emit = defineEmits<{
  (e: "close"): void;
  (e: "activity"): void;
}>();

const snapcast = useSnapcastStore();
const settings = useSettingsStore();
const auth = useAuthStore();
const canShowActivity = computed(
  () =>
    settings.activityLogEnabled &&
    snapcast.activityLogSupported &&
    auth.canShowActivityLog,
);

const serverInfo = computed(() => snapcast.serverStatus);
const groupsCount = computed(() => snapcast.groups.length);
const clientsCount = computed(() => snapcast.allClients.length);
const streamsCount = computed(() => snapcast.streams.length);

const displayIp = computed(() => {
  // First try to use the IP reported by the server
  const reportedIp = serverInfo.value?.server?.server?.host?.ip;
  if (reportedIp && reportedIp.trim() !== "") return reportedIp;

  // Fallback: use the host we connected to (stripping port)
  // If we are on localhost/127.0.0.1, this might just be "localhost"
  const connectedHost = snapcast.host.split(":")[0];
  return connectedHost;
});

function showActivity() {
  emit("close");
  emit("activity");
}

function close() {
  emit("close");
}
</script>
