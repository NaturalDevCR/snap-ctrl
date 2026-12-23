<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from "vue";
import { countLabel, t } from "@/i18n";
import { useAuthStore } from "@/stores/auth";
import { useSettingsStore } from "@/stores/settings";
import { getClientDisplayName } from "@/utils/client-name";
import { useSnapcastStore, type Client, type Group } from "@/stores/snapcast";
import { useZoneOrder } from "@/composables/useZoneOrder";
import { useVisibleZoneMute } from "@/composables/useVisibleZoneMute";
import { getGroupDisplayName } from "@/utils/group-name";
import { getStreamName } from "@/utils/stream-name";
import { parsePlayState } from "@/utils/stream-status";
import AudioMatrix from "@/components/AudioMatrix.vue";
import ConnectionPanel from "@/components/ConnectionPanel.vue";
import GroupFilterModal from "@/components/GroupFilterModal.vue";
import FocusZoneDetail from "./FocusZoneDetail.vue";
import pkg from "../../../package.json";

defineProps<{ showingPermissionsSetup: boolean }>();
const emit = defineEmits<{
  settings: [];
  "server-info": [];
  "create-group": [];
  "group-settings": [group: Group];
  "client-details": [client: Client];
  "client-settings": [client: Client];
  "player-target": [element: HTMLElement | null];
}>();

const auth = useAuthStore();
const settings = useSettingsStore();
const snapcast = useSnapcastStore();

const query = ref("");
const selectedId = ref<string | null>(null);
const detailOpen = ref(false);
const listening = ref(false);
const managingZones = ref(false);
const refreshing = ref(false);
const playerHost = useTemplateRef<HTMLElement>("playerHost");
const detail = useTemplateRef<HTMLElement>("detail");
const zoneList = useTemplateRef<HTMLElement>("zoneList");
const searchInput = useTemplateRef<HTMLInputElement>("searchInput");
watch(playerHost, (element) => emit("player-target", element), {
  flush: "post",
});
watch(
  () => snapcast.host,
  () => {
    selectedId.value = null;
    query.value = "";
    detailOpen.value = false;
  },
);

const view = computed(() => {
  if (auth.canShowAudioMatrix && auth.audioMatrixOpen) return "matrix";
  if (auth.permissions.showBrowserPlayer && listening.value) return "listen";
  return "zones";
});

function openView(value: "zones" | "listen" | "matrix") {
  listening.value = value === "listen";
  auth.audioMatrixOpen = value === "matrix";
  if (value === "zones") detailOpen.value = false;
}

const allowedGroups = computed(() => snapcast.filteredGroups);
const { sortedZones } = useZoneOrder(allowedGroups, {
  hiddenZoneIds: computed(() => settings.hiddenGroups),
  showEmptyZones: computed(() => settings.showEmptyGroups),
  browserPlayerId: computed(() => snapcast.browserPlayerId),
});
const zones = computed(() => {
  const sources = new Map(
    snapcast.streams.map((source) => [source.id, source]),
  );
  return sortedZones.value.map((group) => {
    const source = sources.get(group.stream_id);
    const state = group.muted
      ? ("muted" as const)
      : parsePlayState(source?.status ?? "");
    const name = getGroupDisplayName(group, snapcast.streams);
    const sourceName = getStreamName(source);
    const speakers = auth.filterAllowedEntities("client", group.clients);
    return { group, name, sourceName, state, speakers };
  });
});
const statusLabel = {
  playing: "Playing",
  idle: "Idle",
  muted: "Muted",
  unavailable: "Unavailable",
} as const;
const playingCount = computed(
  () => zones.value.filter((zone) => zone.state === "playing").length,
);
const matches = computed(() => {
  const search = query.value.trim().toLocaleLowerCase(settings.locale);
  if (!search) return zones.value;
  return zones.value.filter((zone) =>
    [
      zone.name,
      zone.sourceName,
      ...zone.speakers.map(getClientDisplayName),
    ].some((name) => name.toLocaleLowerCase(settings.locale).includes(search)),
  );
});
const selected = computed(
  () =>
    matches.value.find(({ group }) => group.id === selectedId.value) ??
    matches.value[0],
);
watch(
  matches,
  (results) => {
    if (results.some(({ group }) => group.id === selectedId.value)) return;
    if (selectedId.value !== null) detailOpen.value = false;
    selectedId.value = results[0]?.group.id ?? null;
  },
  { immediate: true },
);
const { canAdjustVolume, allMuted, toggleMuteAll } = useVisibleZoneMute(() =>
  matches.value.map(({ group }) => group),
);

async function selectZone(id: string) {
  selectedId.value = id;
  detailOpen.value = true;
  await nextTick();
  detail.value?.focus({
    preventScroll: !window.matchMedia("(max-width: 767px)").matches,
  });
}

async function backToZones() {
  detailOpen.value = false;
  await nextTick();
  const current = zoneList.value?.querySelector<HTMLButtonElement>(
    'button[aria-current="true"]',
  );
  (current ?? searchInput.value)?.focus();
}

async function refresh() {
  refreshing.value = true;
  try {
    await snapcast.getServerStatus();
  } finally {
    refreshing.value = false;
  }
}
</script>

<template>
  <div class="focus-app">
    <a href="#focus-content" class="focus-skip">{{ t("Skip to content") }}</a>
    <header class="focus-header">
      <div class="focus-frame focus-bar">
        <div class="focus-brand">
          <img :src="'./pwa-192x192.png'" alt="" width="36" height="36" />
          <span>SnapCtrl</span>
          <small>Focus</small>
        </div>

        <div class="focus-header-actions">
          <button
            type="button"
            class="focus-connection"
            :class="{ 'focus-online': snapcast.isConnected }"
            :aria-label="
              snapcast.isConnected
                ? t('Connected: server information')
                : t('Connection settings')
            "
            @click="
              snapcast.isConnected ? emit('server-info') : emit('settings')
            "
          >
            <i aria-hidden="true"></i>
            <span>{{
              snapcast.isConnected
                ? t("Connected")
                : snapcast.isConnecting
                  ? t("Connecting")
                  : t("Offline")
            }}</span>
          </button>
          <button
            type="button"
            class="focus-button focus-settings"
            @click="emit('settings')"
            :aria-label="t('Application settings')"
          >
            <span class="mdi mdi-tune-variant" aria-hidden="true"></span>
            <span>{{ t("Settings") }}</span>
          </button>
        </div>
      </div>
    </header>

    <main id="focus-content" class="focus-frame focus-main" tabindex="-1">
      <ConnectionPanel
        v-if="!snapcast.isConnected && !snapcast.isConnecting"
        :showing-permissions-setup="showingPermissionsSetup"
      />
      <section
        v-else-if="snapcast.isConnecting"
        class="focus-card focus-empty"
        role="status"
      >
        <h1>{{ t("Connecting to Snapcast") }}</h1>
        <p>{{ t("Waiting for your server…") }}</p>
      </section>
      <template v-else>
        <nav
          v-if="auth.canShowAudioMatrix || auth.permissions.showBrowserPlayer"
          class="focus-nav"
          :aria-label="t('Audio views')"
        >
          <button
            type="button"
            :aria-current="view === 'zones' ? 'page' : undefined"
            @click="openView('zones')"
          >
            <span class="mdi mdi-speaker-multiple" aria-hidden="true"></span
            >{{ t("Zones") }}
          </button>
          <button
            v-if="auth.canShowAudioMatrix"
            type="button"
            :aria-current="view === 'matrix' ? 'page' : undefined"
            @click="openView('matrix')"
          >
            <span class="mdi mdi-view-grid-outline" aria-hidden="true"></span
            >{{ t("Audio matrix") }}
          </button>
          <button
            v-if="auth.permissions.showBrowserPlayer"
            type="button"
            :aria-current="view === 'listen' ? 'page' : undefined"
            @click="openView('listen')"
          >
            <span class="mdi mdi-headphones" aria-hidden="true"></span
            >{{ t("Listen") }}
          </button>
        </nav>

        <div
          v-show="view === 'zones'"
          class="focus-workspace"
          :class="{ 'focus-show-detail': detailOpen && selected }"
        >
          <section
            class="focus-card focus-zones"
            aria-labelledby="focus-zones-title"
          >
            <header class="focus-list-header">
              <div>
                <h1 id="focus-zones-title">{{ t("Your zones") }}</h1>
                <p>
                  {{ countLabel(zones.length, "zone", "zones")
                  }}<span aria-hidden="true"> · </span
                  >{{ t("{count} playing", { count: playingCount }) }}
                </p>
              </div>
              <button
                v-if="auth.permissions.showCreateGroup"
                type="button"
                class="focus-button"
                @click="emit('create-group')"
              >
                <span class="mdi mdi-plus" aria-hidden="true"></span
                >{{ t("New zone") }}
              </button>
            </header>
            <div class="focus-list-tools">
              <label class="focus-search">
                <span class="mdi mdi-magnify" aria-hidden="true"></span>
                <input
                  ref="searchInput"
                  v-model="query"
                  type="search"
                  :aria-label="t('Search zones')"
                  :placeholder="t('Search zones…')"
                />
              </label>
              <select
                v-model="settings.zoneSortMode"
                class="focus-sort"
                :aria-label="t('Sort zones')"
              >
                <option value="custom">{{ t("Saved order") }}</option>
                <option value="playing">{{ t("Playing first") }}</option>
              </select>
            </div>
            <ul
              v-if="matches.length"
              ref="zoneList"
              class="focus-zone-list custom-scrollbar"
            >
              <li
                v-for="{ group, name, sourceName, state } in matches"
                :key="group.id"
              >
                <button
                  type="button"
                  class="focus-zone-item"
                  :aria-current="
                    selected?.group.id === group.id ? 'true' : undefined
                  "
                  @click="selectZone(group.id)"
                >
                  <span
                    class="focus-zone-icon mdi"
                    :class="
                      state === 'muted' ? 'mdi-volume-off' : 'mdi-speaker'
                    "
                    aria-hidden="true"
                  ></span>
                  <span class="focus-zone-copy">
                    <strong>{{ name }}</strong>
                    <small
                      ><span class="focus-status" :data-state="state">{{
                        t(statusLabel[state])
                      }}</span
                      ><span aria-hidden="true"> · </span
                      >{{ sourceName }}</small
                    >
                  </span>
                  <span
                    class="focus-chevron mdi mdi-chevron-right"
                    aria-hidden="true"
                  ></span>
                </button>
              </li>
            </ul>
            <p v-else class="focus-list-empty" role="status">
              {{
                query.trim() ? t("No matching zones") : t("No zones to show")
              }}
            </p>
            <footer class="focus-list-footer">
              <button
                v-if="auth.permissions.showGroupFilter"
                type="button"
                class="focus-text-button"
                @click="managingZones = true"
              >
                {{ t("Manage zones") }}
              </button>
              <button
                type="button"
                class="focus-text-button"
                :disabled="refreshing"
                @click="refresh"
              >
                <span
                  class="mdi mdi-refresh"
                  :class="{ 'mdi-spin': refreshing }"
                  aria-hidden="true"
                ></span
                >{{ t("Refresh") }}
              </button>
              <button
                v-if="canAdjustVolume && matches.length > 1"
                type="button"
                class="focus-text-button"
                @click="toggleMuteAll"
              >
                {{ allMuted ? t("Unmute all") : t("Mute all") }}
              </button>
            </footer>
          </section>

          <section
            ref="detail"
            class="focus-detail"
            tabindex="-1"
            :aria-label="selected?.name"
          >
            <button
              type="button"
              class="focus-button focus-back"
              @click="backToZones"
            >
              <span class="mdi mdi-arrow-left" aria-hidden="true"></span
              >{{ t("Back to zones") }}
            </button>
            <FocusZoneDetail
              v-if="selected"
              :key="selected.group.id"
              :group="selected.group"
              @group-settings="emit('group-settings', $event)"
              @client-details="emit('client-details', $event)"
              @client-settings="emit('client-settings', $event)"
            />
            <div v-else class="focus-card focus-empty">
              <span class="mdi mdi-speaker-multiple" aria-hidden="true"></span>
              <p>
                {{
                  query.trim()
                    ? t("Try another search or filter.")
                    : t(
                        "Connect speakers to Snapcast, or check your zone visibility settings.",
                      )
                }}
              </p>
            </div>
          </section>
        </div>

        <section v-if="view === 'matrix'" class="focus-card focus-destination">
          <h1>{{ t("Audio matrix") }}</h1>
          <AudioMatrix :zones="sortedZones" />
        </section>

        <section
          v-if="auth.permissions.showBrowserPlayer"
          v-show="view === 'listen'"
          class="focus-card focus-destination focus-listen"
        >
          <h1>{{ t("Listen on this device") }}</h1>
          <div ref="playerHost" class="focus-player-host"></div>
        </section>
      </template>
      <footer class="focus-footer">
        <span>SnapCtrl v{{ pkg.version }}</span>
        <a
          href="https://github.com/NaturalDevCR/snap-ctrl"
          target="_blank"
          rel="noopener noreferrer"
          >NaturalDevCR</a
        >
      </footer>
    </main>
    <GroupFilterModal
      :open="managingZones && auth.permissions.showGroupFilter"
      @close="managingZones = false"
    />
  </div>
</template>
