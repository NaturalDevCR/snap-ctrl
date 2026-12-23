<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue";
import { t } from "@/i18n";
import AppDialog from "@/components/AppDialog.vue";
import { useAuthStore } from "@/stores/auth";
import { useSettingsStore } from "@/stores/settings";
import { useSnapcastStore } from "@/stores/snapcast";
import type { ActivityEvent } from "@/types/snapcast-rpc";
import { describeUserAgent, mergeVolumeSteps } from "@/utils/activity";
import { getClientDisplayName } from "@/utils/client-name";
import { getGroupDisplayName } from "@/utils/group-name";
import { getStreamName } from "@/utils/stream-name";

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();

const POLL_MS = 5000;
const MAX_EVENTS = 1000;
const PAGE_SIZE = 50;

const auth = useAuthStore();
const settings = useSettingsStore();
const snapcast = useSnapcastStore();

const events = ref<ActivityEvent[]>([]);
const loaded = ref(false);
const failed = ref(false);
const visibleCount = ref(PAGE_SIZE);
let cursor = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
// Identifies the current opening, so late responses are ignored.
let session = 0;

async function load(current: number) {
  try {
    const from = cursor;
    let result = await snapcast.getActivityLog(from, MAX_EVENTS);
    if (current !== session) return;
    // IDs can restart after an unclean shutdown, and a reconnect clears the
    // cursor while a request is in flight. Both need the full history.
    const restarted = from > 0 && (result.latest_id ?? 0) < from;
    const full = restarted || cursor !== from || from === 0;
    if (full && from > 0) {
      result = await snapcast.getActivityLog(0, MAX_EVENTS);
      if (current !== session) return;
    }
    events.value = (
      full ? result.events : [...events.value, ...result.events]
    ).slice(-MAX_EVENTS);
    cursor = events.value[events.value.length - 1]?.id ?? 0;
    loaded.value = true;
    failed.value = false;
  } catch {
    if (current !== session) return;
    failed.value = true;
  }
  timer = setTimeout(() => load(current), POLL_MS);
}

function stop() {
  session++;
  clearTimeout(timer);
}

watch(
  () => props.open,
  (open) => {
    stop();
    if (!open) return;
    events.value = [];
    loaded.value = false;
    failed.value = false;
    visibleCount.value = PAGE_SIZE;
    cursor = 0;
    load(session);
  },
  { immediate: true },
);
watch(
  () => snapcast.isConnected,
  (connected) => {
    if (!connected) cursor = 0;
  },
);
onUnmounted(stop);

function isClientVisible(id: string): boolean {
  if (!auth.isEntityAllowed("client", id)) return false;
  const group = snapcast.groups.find((g) => g.clients.some((c) => c.id === id));
  // Without a known zone, only unrestricted users pass this check.
  return auth.isEntityAllowed("group", group?.id ?? "");
}

function clientName(id: string): string {
  const client = snapcast.findClientById(id);
  return client ? getClientDisplayName(client) : id;
}

function targetName(event: ActivityEvent): string {
  if (event.target_type === "client") return clientName(event.target_id);
  const group = snapcast.groups.find((g) => g.id === event.target_id);
  return group ? getGroupDisplayName(group, snapcast.streams) : event.target_id;
}

function actorName({ actor }: ActivityEvent): string {
  if (!actor) return t("Unknown device");
  if (actor.controller_name) return actor.controller_name;
  if (actor.client_id) return clientName(actor.client_id);
  return (
    actor.username ||
    (actor.user_agent && describeUserAgent(actor.user_agent)) ||
    actor.ip ||
    t("Unknown device")
  );
}

const labels: Record<string, string> = {
  "Client.SetVolume": "Volume and mute",
  "Client.ReportVolume": "Volume and mute",
  "Client.SetName": "Name",
  "Client.SetLatency": "Latency",
  "Group.SetMute": "Mute",
  "Group.SetStream": "Source",
  "Group.SetName": "Name",
  "Group.SetClients": "Zone speakers",
  "Server.DeleteClient": "Speaker removed",
};

function formatValue(method: string, value: unknown): string {
  if (method === "Server.DeleteClient") return "";
  if (Array.isArray(value)) {
    return value.map(String).filter(isClientVisible).map(clientName).join(", ") || "—";
  }
  if (value && typeof value === "object") {
    const { percent, muted } = value as { percent?: number; muted?: boolean };
    if (percent === undefined) return "—";
    return muted ? t("{percent}%, muted", { percent }) : `${percent}%`;
  }
  if (typeof value === "boolean") return value ? t("Muted") : t("Sound on");
  if (value === null || value === undefined || value === "") return "—";
  if (method === "Client.SetLatency") return `${value} ms`;
  if (method === "Group.SetStream") {
    const stream = snapcast.streams.find((s) => s.id === value);
    return stream ? getStreamName(stream) : String(value);
  }
  return String(value);
}

const rows = computed(() =>
  mergeVolumeSteps(
    events.value.filter((event) =>
      event.target_type === "client"
        ? isClientVisible(event.target_id)
        : auth.isEntityAllowed("group", event.target_id),
    ),
  ).reverse(),
);

const visibleRows = computed(() =>
  rows.value.slice(0, visibleCount.value).map((event) => ({
    id: event.id,
    target: targetName(event),
    label: t(labels[event.method] ?? event.method),
    before: formatValue(event.method, event.before),
    after: formatValue(event.method, event.after),
    actor: actorName(event),
    ip: event.actor?.ip,
    time: new Date(event.timestamp_ms).toLocaleString(
      settings.locale === "es" ? "es-CR" : undefined,
    ),
  })),
);
</script>

<template>
  <AppDialog
    :open="props.open"
    :title="t('Activity')"
    title-icon="mdi-history"
    size="lg"
    @close="emit('close')"
  >
    <p class="mb-4 text-xs text-[var(--text-tertiary)]">
      {{ t("Device names are reported by each app and are not verified.") }}
    </p>
    <p
      v-if="failed"
      class="mb-4 text-sm text-[var(--text-secondary)]"
      role="status"
    >
      {{
        loaded
          ? t("Could not update the activity log. Trying again...")
          : t("Could not load the activity log.")
      }}
    </p>
    <p
      v-else-if="!loaded"
      class="py-8 text-center text-sm text-[var(--text-tertiary)]"
      role="status"
    >
      {{ t("Loading activity...") }}
    </p>
    <p
      v-if="loaded && !rows.length"
      class="py-8 text-center text-sm text-[var(--text-tertiary)]"
    >
      {{ t("No activity yet") }}
    </p>
    <ul class="divide-y divide-[var(--border)]">
      <li v-for="row in visibleRows" :key="row.id" class="py-3 break-words">
        <p class="font-medium text-[var(--text-primary)]">{{ row.target }}</p>
        <p class="text-sm text-[var(--text-secondary)]">
          {{ row.label
          }}<template v-if="row.after"
            >: {{ row.before }} → {{ row.after }}</template
          >
        </p>
        <p class="mt-1 text-xs text-[var(--text-tertiary)]">
          {{ row.actor
          }}<template v-if="row.ip && row.ip !== row.actor">
            · {{ row.ip }}</template
          >
          · {{ row.time }}
        </p>
      </li>
    </ul>
    <button
      v-if="rows.length > visibleCount"
      type="button"
      class="mt-3 w-full min-h-11 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--text-primary)] font-medium transition-colors"
      @click="visibleCount += PAGE_SIZE"
    >
      {{ t("Show more") }}
    </button>
  </AppDialog>
</template>
