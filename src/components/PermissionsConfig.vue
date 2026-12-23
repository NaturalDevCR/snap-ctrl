<template>
  <div
    class="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-[var(--scrim)] backdrop-blur-sm"
    @click.self="$emit('cancel')"
  >
    <div
      ref="panelRef"
      tabindex="-1"
      class="bg-[var(--surface-1)] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90dvh] overflow-hidden border border-[var(--border)] transform transition-all outline-none"
      @click.stop
    >
      <div
        class="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between"
      >
        <h3 class="text-lg font-bold text-[var(--text-primary)]">
          {{ t("Configure Permissions") }}
        </h3>
        <button
          @click="$emit('cancel')"
          :aria-label="t('Close')"
          class="w-11 h-11 -mr-2 flex items-center justify-center rounded-full text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] hover:bg-[var(--surface-2)] transition-colors"
        >
          <span class="mdi mdi-close text-xl"></span>
        </button>
      </div>

      <div
        class="p-6 space-y-6 overflow-y-auto custom-scrollbar max-h-[calc(90dvh-140px)]"
      >
        <!-- Feature Permissions -->
        <div>
          <h4
            class="text-sm font-semibold text-[var(--text-secondary)] mb-3 flex items-center gap-2"
          >
            <span class="mdi mdi-shield-check-outline"></span>
            {{ t("Feature Permissions") }}
          </h4>
          <div class="space-y-3">
            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Allow Volume Adjustments")
              }}</span>
              <div class="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  v-model="localPermissions.canAdjustVolumes"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>

            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Allow Renaming Zones")
              }}</span>
              <div class="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  v-model="localPermissions.canRenameGroups"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>

            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Allow Renaming Speakers")
              }}</span>
              <div class="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  v-model="localPermissions.canRenameClients"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>

            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Allow Source Selection")
              }}</span>
              <div class="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  v-model="localPermissions.canSelectStream"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>

            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Allow Per-Source Volume Config")
              }}</span>
              <div class="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  v-model="localPermissions.canConfigurePSV"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>

            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Allow Speaker Assignment")
              }}</span>
              <div class="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  v-model="localPermissions.canAssignClients"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>

            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Allow Speaker Linking")
              }}</span>
              <div class="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  v-model="localPermissions.canLinkClients"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>
          </div>
        </div>

        <!-- UI Visibility Permissions -->
        <div>
          <h4
            class="text-sm font-semibold text-[var(--text-secondary)] mb-3 flex items-center gap-2"
          >
            <span class="mdi mdi-eye-outline"></span>
            {{ t("UI Visibility") }}
          </h4>
          <div class="space-y-3">
            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Show Zone Settings")
              }}</span>
              <div class="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  v-model="localPermissions.showGroupSettings"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>

            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Show Speaker Settings")
              }}</span>
              <div class="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  v-model="localPermissions.showClientSettings"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>

            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Show Manage Zones")
              }}</span>
              <div class="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  v-model="localPermissions.showGroupFilter"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>

            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Show Add Zone")
              }}</span>
              <div class="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  v-model="localPermissions.showCreateGroup"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>

            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Show Browser Player")
              }}</span>
              <div class="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  v-model="localPermissions.showBrowserPlayer"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>

            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Allow the audio matrix")
              }}</span>
              <div class="relative inline-flex items-center">
                <input
                  v-model="localPermissions.showAudioMatrix"
                  type="checkbox"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>

            <label
              class="flex items-center justify-between p-3 bg-[var(--surface-2)] rounded-lg border border-[var(--border)] cursor-pointer hover:bg-[var(--surface-3)] transition-colors"
            >
              <span class="font-medium text-[var(--text-primary)]">{{
                t("Allow the activity log")
              }}</span>
              <div class="relative inline-flex items-center">
                <input
                  v-model="localPermissions.showActivityLog"
                  type="checkbox"
                  class="sr-only"
                />
                <div class="app-toggle"></div>
              </div>
            </label>
          </div>
        </div>

        <!-- Entity Restrictions -->
        <div>
          <h4
            class="text-sm font-semibold text-[var(--text-secondary)] mb-3 flex items-center gap-2"
          >
            <span class="mdi mdi-filter-outline"></span>
            {{ t("Access Restrictions") }}
          </h4>
          <p class="text-xs text-[var(--text-tertiary)] mb-4">
            {{
              t(
                "Leave empty to allow all. Select specific items to restrict access.",
              )
            }}
          </p>

          <div class="space-y-4">
            <!-- Allowed Groups -->
            <div>
              <label
                class="block text-sm font-medium text-[var(--text-secondary)] mb-2"
              >
                {{ t("Allowed Zones") }}
                <span class="text-xs text-[var(--text-tertiary)]"
                  >({{
                    localPermissions.allowedGroups.length || t("All")
                  }})</span
                >
              </label>
              <div
                class="max-h-32 overflow-y-auto custom-scrollbar space-y-1 p-2 bg-[var(--surface-2)] rounded-lg border border-[var(--border)]"
              >
                <label
                  v-for="group in availableGroups"
                  :key="group.id"
                  class="flex items-center gap-2 p-2 min-h-11 hover:bg-[var(--surface-1)] rounded cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    :value="group.id"
                    v-model="localPermissions.allowedGroups"
                    class="w-4 h-4 text-blue-600 bg-[var(--surface-2)] border-[var(--toggle-off)] rounded focus:ring-blue-500 dark:focus:ring-blue-600 ring-offset-[var(--surface-2)] focus:ring-2"
                  />
                  <span class="text-sm text-[var(--text-primary)]">{{
                    getGroupName(group)
                  }}</span>
                </label>
                <div
                  v-if="availableGroups.length === 0"
                  class="text-sm text-[var(--text-tertiary)] text-center py-2"
                >
                  {{ t("No zones available") }}
                </div>
              </div>
            </div>

            <!-- Allowed Sources -->
            <div>
              <label
                class="block text-sm font-medium text-[var(--text-secondary)] mb-2"
              >
                {{ t("Allowed Sources") }}
                <span class="text-xs text-[var(--text-tertiary)]"
                  >({{
                    localPermissions.allowedSources.length || t("All")
                  }})</span
                >
              </label>
              <div
                class="max-h-32 overflow-y-auto custom-scrollbar space-y-1 p-2 bg-[var(--surface-2)] rounded-lg border border-[var(--border)]"
              >
                <label
                  v-for="source in availableSources"
                  :key="source.id"
                  class="flex items-center gap-2 p-2 min-h-11 hover:bg-[var(--surface-1)] rounded cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    :value="source.id"
                    v-model="localPermissions.allowedSources"
                    class="w-4 h-4 text-blue-600 bg-[var(--surface-2)] border-[var(--toggle-off)] rounded focus:ring-blue-500 dark:focus:ring-blue-600 ring-offset-[var(--surface-2)] focus:ring-2"
                  />
                  <span class="text-sm text-[var(--text-primary)]">{{
                    getSourceName(source)
                  }}</span>
                </label>
                <div
                  v-if="availableSources.length === 0"
                  class="text-sm text-[var(--text-tertiary)] text-center py-2"
                >
                  {{ t("No sources available") }}
                </div>
              </div>
            </div>

            <!-- Allowed Clients -->
            <div>
              <label
                class="block text-sm font-medium text-[var(--text-secondary)] mb-2"
              >
                {{ t("Allowed Speakers") }}
                <span class="text-xs text-[var(--text-tertiary)]"
                  >({{
                    localPermissions.allowedClients.length || t("All")
                  }})</span
                >
              </label>
              <div
                class="max-h-32 overflow-y-auto custom-scrollbar space-y-1 p-2 bg-[var(--surface-2)] rounded-lg border border-[var(--border)]"
              >
                <label
                  v-for="client in availableClients"
                  :key="client.id"
                  class="flex items-center gap-2 p-2 min-h-11 hover:bg-[var(--surface-1)] rounded cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    :value="client.id"
                    v-model="localPermissions.allowedClients"
                    class="w-4 h-4 text-blue-600 bg-[var(--surface-2)] border-[var(--toggle-off)] rounded focus:ring-blue-500 dark:focus:ring-blue-600 ring-offset-[var(--surface-2)] focus:ring-2"
                  />
                  <span class="text-sm text-[var(--text-primary)]">{{
                    client.name
                  }}</span>
                </label>
                <div
                  v-if="availableClients.length === 0"
                  class="text-sm text-[var(--text-tertiary)] text-center py-2"
                >
                  {{ t("No speakers available") }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        class="px-6 py-4 bg-[var(--surface-2)] border-t border-[var(--border)] flex justify-end gap-3"
      >
        <button
          class="px-4 min-h-11 text-[var(--text-secondary)] font-medium hover:bg-[var(--surface-3)] rounded-lg transition-colors"
          @click="$emit('cancel')"
        >
          {{ t("Cancel") }}
        </button>
        <button
          class="px-4 min-h-11 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg shadow-sm transition-colors"
          @click="handleSave"
        >
          {{ t("Save Permissions") }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { t } from "@/i18n";
import { getClientDisplayName } from "@/utils/client-name";
import { ref, computed } from "vue";
import { useSnapcastStore } from "@/stores/snapcast";
import type { AuthPermissions } from "@/stores/auth";
import { getStreamName } from "@/utils/stream-name";
import { getGroupDisplayName } from "@/utils/group-name";
import { useEscapeToClose } from "@/composables/useEscapeToClose";
import { useFocusTrap } from "@/composables/useFocusTrap";

const props = defineProps<{
  initialPermissions: AuthPermissions;
}>();

const emit = defineEmits<{
  save: [permissions: AuthPermissions];
  cancel: [];
}>();

// Unlike most modals here, this one is created/destroyed by the parent's
// v-if rather than toggling an internal `open` prop — its whole mounted
// lifetime is "open", so it just registers for as long as it exists.
useEscapeToClose(
  () => true,
  () => emit("cancel"),
);

const panelRef = ref<HTMLElement | null>(null);
useFocusTrap(panelRef, () => true);

const snapcast = useSnapcastStore();

const localPermissions = ref<AuthPermissions>({
  ...props.initialPermissions,
});

// Make these computed so they update reactively when snapcast data changes
const availableGroups = computed(() => {
  return snapcast.groups.map((g) => ({
    id: g.id,
    name: g.name,
  }));
});

const availableSources = computed(() => {
  return snapcast.streams.map((s) => ({
    id: s.id,
    uri: s.uri,
  }));
});

const availableClients = computed(() => {
  return snapcast.clients.map((c) => ({
    id: c.id,
    name: getClientDisplayName(c),
  }));
});

function getSourceName(source: { uri: unknown; id: string }): string {
  return getStreamName(source);
}

function getGroupName(group: { id: string; name: string }): string {
  const fullGroup = snapcast.groups.find((g) => g.id === group.id);
  if (!fullGroup) return t("Zone {p0}", { p0: group.id.substring(0, 8) });
  return getGroupDisplayName(fullGroup, snapcast.streams);
}

function handleSave() {
  emit("save", localPermissions.value);
}
</script>
