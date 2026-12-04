<script setup lang="ts">
import { computed, ref } from "vue";
import { countLabel, t } from "@/i18n";
import { useZoneControls } from "@/composables/useZoneControls";
import type { Client, Group } from "@/stores/snapcast";
import EntityNote from "@/components/EntityNote.vue";
import SimpleVolumeSlider from "@/components/simple/SimpleVolumeSlider.vue";
import StudioSourcePicker from "@/components/studio/StudioSourcePicker.vue";

const props = defineProps<{ group: Group }>();
const emit = defineEmits<{
  "group-settings": [group: Group];
  "client-details": [client: Client];
  "client-settings": [client: Client];
}>();
const zone = useZoneControls(() => props.group);
const sourceOpen = ref(false);
const singleSpeaker = computed(() =>
  zone.speakers.value.length === 1 ? zone.speakers.value[0] : undefined,
);
const volume = computed(() =>
  zone.hasMasterVolume.value
    ? zone.masterVolume.value
    : singleSpeaker.value?.config.volume.percent,
);
const volumeMuted = computed(
  () =>
    props.group.muted ||
    (!zone.hasMasterVolume.value && singleSpeaker.value?.config.volume.muted),
);
const state = computed(() =>
  props.group.muted ? "muted" : zone.playState.value,
);
const zoneStatus = computed(() =>
  props.group.muted ? t("Muted") : zone.statusLabel.value,
);

function setVolume(value: number) {
  if (!zone.canAdjustVolume.value) return;
  if (zone.hasMasterVolume.value) zone.setMasterVolume(value);
  else if (singleSpeaker.value)
    zone.setSpeakerVolume(singleSpeaker.value, value);
}
</script>

<template>
  <article class="focus-card focus-zone-panel">
    <header class="focus-zone-header">
      <div>
        <p class="focus-status focus-detail-status" :data-state="state">
          <i aria-hidden="true"></i>{{ zoneStatus }}
        </p>
        <h2>{{ zone.zoneName.value }}</h2>
      </div>
      <button
        v-if="zone.showGroupSettings.value"
        type="button"
        class="focus-button"
        @click="emit('group-settings', group)"
      >
        <span class="mdi mdi-tune-variant" aria-hidden="true"></span
        >{{ t("Zone settings") }}
      </button>
    </header>

    <div class="focus-controls">
      <section class="focus-control" aria-labelledby="focus-source-title">
        <h3 id="focus-source-title">{{ t("Source") }}</h3>
        <div class="focus-source">
          <span
            class="focus-source-icon mdi"
            :class="zone.currentSourceIcon.value"
            aria-hidden="true"
          ></span>
          <strong>{{ zone.currentSourceName.value }}</strong>
        </div>
        <button
          v-if="zone.canChangeSource.value"
          type="button"
          class="focus-button focus-change-source"
          aria-haspopup="dialog"
          @click="sourceOpen = true"
        >
          {{ t("Change source") }}
          <span class="mdi mdi-chevron-right" aria-hidden="true"></span>
        </button>
      </section>

      <section class="focus-control" aria-labelledby="focus-volume-title">
        <div class="focus-control-heading">
          <h3 id="focus-volume-title">{{ t("Zone volume") }}</h3>
          <button
            type="button"
            class="focus-button"
            :disabled="!zone.canAdjustVolume.value"
            :aria-label="
              t(group.muted ? 'Unmute {p0}' : 'Mute {p0}', {
                p0: zone.zoneName.value,
              })
            "
            @click="zone.toggleZoneMute"
          >
            <span
              class="mdi"
              :class="group.muted ? 'mdi-volume-high' : 'mdi-volume-off'"
              aria-hidden="true"
            ></span>
            {{ t(group.muted ? "Unmute" : "Mute") }}
          </button>
        </div>
        <SimpleVolumeSlider
          v-if="volume !== undefined"
          :volume="volume"
          :muted="volumeMuted"
          :label="t('{p0} volume', { p0: zone.zoneName.value })"
          :exponent="zone.exponent.value"
          :step="zone.volumeStep.value"
          :disabled="!zone.canAdjustVolume.value"
          @update:volume="setVolume"
        />
        <p v-else class="focus-control-help">
          {{
            !zone.speakers.value.length
              ? zone.noSpeakersMessage.value
              : t(
                  zone.canLinkClients.value
                    ? "Adjust each speaker below, or link speakers to control them together."
                    : "Adjust each speaker below.",
                )
          }}
        </p>
        <p v-if="zone.hasMasterVolume.value" class="focus-control-help">
          {{ t("{count} linked", { count: zone.linkedClients.value.length }) }}
        </p>
      </section>
    </div>

    <EntityNote
      class="focus-zone-note"
      entity="group"
      :entity-id="group.id"
      :name="zone.zoneName.value"
    />
  </article>

  <section
    v-if="zone.speakers.value.length"
    class="focus-card focus-speakers"
    aria-labelledby="focus-speakers-title"
  >
    <header class="focus-speakers-header">
      <h3 id="focus-speakers-title">
        {{ countLabel(zone.speakers.value.length, "speaker", "speakers") }}
      </h3>
    </header>
    <ul class="focus-speaker-list">
      <li
        v-for="client in zone.speakers.value"
        :key="client.id"
        class="focus-speaker"
      >
        <div class="focus-speaker-heading">
          <button
            type="button"
            class="focus-speaker-name"
            :aria-label="
              t('{p0}: speaker info', { p0: zone.speakerName(client) })
            "
            @click="emit('client-details', client)"
          >
            <span
              class="focus-speaker-icon mdi mdi-speaker"
              aria-hidden="true"
            ></span>
            <span>
              <strong>{{ zone.speakerName(client) }}</strong>
              <small>{{ client.connected ? t("Online") : t("Offline") }}</small>
            </span>
          </button>

          <div class="focus-speaker-actions">
            <button
              v-if="zone.canLinkClients.value"
              type="button"
              class="focus-button focus-link"
              :aria-label="
                t('Link {p0} to zone volume', { p0: zone.speakerName(client) })
              "
              :aria-pressed="zone.isLinked(client)"
              @click="zone.toggleLink(client)"
            >
              <span class="mdi mdi-link-variant" aria-hidden="true"></span
              >{{ t(zone.isLinked(client) ? "Linked" : "Link") }}
            </button>
            <button
              type="button"
              class="focus-button focus-icon-button"
              :aria-label="
                t(client.config.volume.muted ? 'Unmute {p0}' : 'Mute {p0}', {
                  p0: zone.speakerName(client),
                })
              "
              :title="t(client.config.volume.muted ? 'Unmute' : 'Mute')"
              :disabled="!zone.canAdjustVolume.value"
              @click="zone.toggleSpeakerMute(client)"
            >
              <span
                class="mdi"
                :class="
                  client.config.volume.muted
                    ? 'mdi-volume-off'
                    : 'mdi-volume-high'
                "
                aria-hidden="true"
              ></span>
            </button>
            <button
              v-if="zone.showClientSettings.value"
              type="button"
              class="focus-button focus-icon-button"
              :aria-label="t('{p0} settings', { p0: zone.speakerName(client) })"
              :title="t('Speaker settings')"
              @click="emit('client-settings', client)"
            >
              <span class="mdi mdi-tune-variant" aria-hidden="true"></span>
            </button>
          </div>
        </div>

        <SimpleVolumeSlider
          size="md"
          :volume="client.config.volume.percent"
          :muted="client.config.volume.muted || group.muted"
          :label="t('{p0} volume', { p0: zone.speakerName(client) })"
          :exponent="zone.exponent.value"
          :step="zone.volumeStep.value"
          :disabled="!zone.canAdjustVolume.value"
          @update:volume="zone.setSpeakerVolume(client, $event)"
        />
        <EntityNote
          entity="client"
          :entity-id="client.id"
          :name="zone.speakerName(client)"
        />
      </li>
    </ul>
  </section>

  <StudioSourcePicker
    :open="sourceOpen"
    :group="group"
    @close="sourceOpen = false"
  />
</template>
