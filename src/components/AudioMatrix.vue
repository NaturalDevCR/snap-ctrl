<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { useZoneSourceSelection } from "@/composables/useZoneSourceSelection";
import { t } from "@/i18n";
import { useAuthStore } from "@/stores/auth";
import { useSnapcastStore, type Group } from "@/stores/snapcast";
import { getGroupDisplayName } from "@/utils/group-name";
import { getSourceIcon } from "@/utils/source-style";
import { getStreamName } from "@/utils/stream-name";
import { parsePlayState } from "@/utils/stream-status";

const props = defineProps<{ zones: Group[] }>();
const auth = useAuthStore();
const snapcast = useSnapcastStore();
const { selectSource } = useZoneSourceSelection();

const rowHeight = 76;
const rowGap = 10;
const colors = ["#3b82f6", "#a855f7", "#0d9488", "#d97706", "#e14e77", "#0891b2"];
const sources = computed(() =>
  snapcast.filteredStreams.map((stream, index) => ({
    id: stream.id,
    name: getStreamName(stream),
    icon: getSourceIcon(stream),
    state: parsePlayState(stream.status),
    color: colors[index % colors.length]!,
    row: index,
  })),
);
const sourcesById = computed(() => new Map(sources.value.map((source) => [source.id, source])));
const rows = computed(() =>
  props.zones.map((group) => ({
    group,
    name: getGroupDisplayName(
      { ...group, clients: auth.filterAllowedEntities("client", group.clients) },
      snapcast.filteredStreams,
    ),
    source: sourcesById.value.get(group.stream_id),
  })),
);
const canRoute = computed(() =>
  snapcast.isConnected &&
  auth.canShowAudioMatrix &&
  auth.audioMatrixOpen &&
  auth.hasFeaturePermission("canSelectStream"),
);
const pendingZones = reactive(new Set<string>());
const draggedSource = ref<string | null>(null);
const dropZone = ref<string | null>(null);

const wiringHeight = computed(() =>
  Math.max(sources.value.length, rows.value.length) * (rowHeight + rowGap) - rowGap,
);
function cable(sourceRow: number, zoneRow: number) {
  const from = sourceRow * (rowHeight + rowGap) + rowHeight / 2;
  const to = zoneRow * (rowHeight + rowGap) + rowHeight / 2;
  return `M 0 ${from} C 50 ${from}, 50 ${to}, 100 ${to}`;
}

function canChange(group: Group, streamId: string) {
  return (
    canRoute.value &&
    streamId !== group.stream_id &&
    sourcesById.value.has(streamId) &&
    !pendingZones.has(group.id)
  );
}

async function route(group: Group, streamId: string, zoneName: string) {
  if (!canChange(group, streamId)) return;
  pendingZones.add(group.id);
  try {
    await selectSource(group, streamId, zoneName, () =>
      canRoute.value && props.zones.some((zone) => zone.id === group.id),
    );
  } finally {
    pendingZones.delete(group.id);
  }
}

function changeSource(event: Event, group: Group, zoneName: string) {
  const select = event.target as HTMLSelectElement;
  const streamId = select.value;
  // The selector reflects the assigned source while confirmation is pending.
  select.value = sourcesById.value.has(group.stream_id) ? group.stream_id : "";
  void route(group, streamId, zoneName);
}

function startDrag(event: DragEvent, streamId: string) {
  if (!canRoute.value || !event.dataTransfer) return;
  event.dataTransfer.effectAllowed = "link";
  event.dataTransfer.setData("application/x-snapctrl-source", streamId);
  draggedSource.value = streamId;
}

function dragOver(event: DragEvent, group: Group) {
  if (!draggedSource.value || !canChange(group, draggedSource.value)) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "link";
  dropZone.value = group.id;
}

function dragLeave(event: DragEvent, groupId: string) {
  const target = event.currentTarget as HTMLElement;
  if (dropZone.value === groupId && !target.contains(event.relatedTarget as Node | null)) {
    dropZone.value = null;
  }
}

function endDrag() {
  draggedSource.value = null;
  dropZone.value = null;
}

function drop(event: DragEvent, group: Group, zoneName: string) {
  if (!draggedSource.value) return;
  event.preventDefault();
  const streamId = draggedSource.value;
  endDrag();
  void route(group, streamId, zoneName);
}
</script>

<template>
  <section
    class="audio-matrix"
    :aria-label="t('Audio matrix')"
    :style="{ '--matrix-row': `${rowHeight}px`, '--matrix-gap': `${rowGap}px` }"
  >
    <div class="matrix-sources">
      <h3>{{ t("Sources") }}</h3>
      <ul v-if="sources.length" class="matrix-list">
        <li
          v-for="source in sources"
          :key="source.id"
          class="matrix-row matrix-source"
          :class="{ 'matrix-source--dragging': draggedSource === source.id }"
          :style="{ '--cable': source.color }"
          :draggable="canRoute"
          :title="canRoute ? t('Drag to a zone to change its source') : undefined"
          @dragstart="startDrag($event, source.id)"
          @dragend="endDrag"
        >
          <span class="matrix-icon mdi" :class="source.icon" aria-hidden="true"></span>
          <div class="matrix-name">
            <strong :title="source.name">{{ source.name }}</strong>
            <span :class="{ 'matrix-playing': source.state === 'playing' }">
              {{ t(source.state === "playing" ? "Playing" : source.state === "idle" ? "Idle" : "Unavailable") }}
            </span>
          </div>
        </li>
      </ul>
      <p v-else class="matrix-empty">{{ t("No sources available") }}</p>
    </div>

    <div class="matrix-wiring" aria-hidden="true">
      <svg
        v-if="sources.length && rows.length"
        :viewBox="`0 0 100 ${wiringHeight}`"
        preserveAspectRatio="none"
        :style="{ height: `${wiringHeight}px` }"
      >
        <template v-for="(row, index) in rows" :key="row.group.id">
          <path
            v-if="row.source"
            :d="cable(row.source.row, index)"
            :stroke="row.source.color"
            :class="{ 'matrix-cable--playing': row.source.state === 'playing' && !row.group.muted }"
            vector-effect="non-scaling-stroke"
          />
        </template>
      </svg>
    </div>

    <div class="matrix-zones">
      <h3>{{ t("Zones") }}</h3>
      <ul v-if="rows.length" class="matrix-list">
        <li
          v-for="row in rows"
          :key="row.group.id"
          class="matrix-row matrix-zone"
          :class="{ 'matrix-zone--target': dropZone === row.group.id }"
          :style="row.source ? { '--cable': row.source.color } : undefined"
          @dragover="dragOver($event, row.group)"
          @dragleave="dragLeave($event, row.group.id)"
          @drop="drop($event, row.group, row.name)"
        >
          <span
            class="matrix-icon mdi"
            :class="row.group.muted ? 'mdi-volume-off' : 'mdi-speaker'"
            :title="row.group.muted ? t('Muted') : undefined"
            aria-hidden="true"
          ></span>
          <div class="matrix-name">
            <strong :title="row.name">{{ row.name }}</strong>
            <span v-if="row.group.muted">{{ t("Muted") }}</span>
          </div>
          <select
            :aria-label="t('Source for {p0}', { p0: row.name })"
            :value="row.source?.id ?? ''"
            :disabled="!canRoute || !sources.length"
            :aria-disabled="pendingZones.has(row.group.id) || undefined"
            @change="changeSource($event, row.group, row.name)"
          >
            <option v-if="!row.source" value="" disabled>{{ t("Source unavailable") }}</option>
            <option v-for="source in sources" :key="source.id" :value="source.id">
              {{ source.name }}
            </option>
          </select>
        </li>
      </ul>
      <p v-else class="matrix-empty">{{ t("No zones to show") }}</p>
    </div>
  </section>
</template>

<style scoped>
.audio-matrix {
  --matrix-heading: 36px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(36px, 15vw, 240px) minmax(0, 1.25fr);
  padding: clamp(12px, 2vw, 24px);
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 18px;
}
.audio-matrix h3 {
  height: var(--matrix-heading);
  padding-inline: 2px;
  color: var(--text-secondary);
  font-size: 0.875rem;
  font-weight: 700;
}
.matrix-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--matrix-gap);
  padding: 0;
  margin: 0;
  list-style: none;
}
.matrix-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  height: var(--matrix-row);
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface-1);
  color: var(--text-primary);
}
.matrix-source[draggable="true"] {
  cursor: grab;
}
.matrix-source--dragging,
.matrix-zone--target {
  border-color: var(--focus);
}
.matrix-source::after,
.matrix-zone::before {
  position: absolute;
  z-index: 1;
  top: 50%;
  width: 10px;
  height: 10px;
  border: 2px solid var(--surface-1);
  border-radius: 50%;
  background: var(--cable, var(--status-idle));
  content: "";
}
.matrix-source::after {
  right: 0;
  transform: translate(50%, -50%);
}
.matrix-zone::before {
  left: 0;
  transform: translate(-50%, -50%);
}
.matrix-icon {
  display: grid;
  flex: 0 0 36px;
  place-items: center;
  height: 36px;
  border-radius: 8px;
  background: var(--surface-2);
  color: var(--text-secondary);
  font-size: 20px;
}
.matrix-name {
  min-width: 0;
  flex: 1;
}
.matrix-name > * {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.matrix-name strong {
  font-size: 0.875rem;
}
.matrix-name span,
.matrix-empty {
  color: var(--text-secondary);
  font-size: 0.75rem;
}
.matrix-playing::before {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-inline-end: 5px;
  border-radius: 50%;
  background: var(--status-playing);
  vertical-align: 1px;
  content: "";
}
.matrix-zone select {
  width: min(48%, 14rem);
  min-width: 0;
  min-height: 44px;
  padding-inline: 8px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface-2);
  color: var(--text-primary);
  font-size: 0.8125rem;
  text-overflow: ellipsis;
}
.matrix-zone select:focus-visible {
  outline: 2px solid var(--focus);
}
.matrix-zone select:disabled {
  color: var(--text-secondary);
}
.matrix-wiring {
  padding-top: var(--matrix-heading);
  pointer-events: none;
}
.matrix-wiring svg {
  display: block;
  width: 100%;
}
.matrix-wiring path {
  fill: none;
  stroke-width: 2px;
  opacity: 0.55;
}
.matrix-wiring .matrix-cable--playing {
  stroke-width: 3px;
  opacity: 1;
}
@media (max-width: 640px) {
  .audio-matrix {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }
  .matrix-zones {
    grid-row: 1;
  }
  .matrix-wiring,
  .matrix-source::after,
  .matrix-zone::before {
    display: none;
  }
  .matrix-row {
    height: auto;
    min-height: 60px;
    padding: 7px 8px;
  }
}
</style>
