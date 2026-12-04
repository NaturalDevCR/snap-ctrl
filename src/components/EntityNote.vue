<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from "vue";
import { t } from "@/i18n";
import { useAuthStore } from "@/stores/auth";
import { useNotesStore, type NoteEntity } from "@/stores/notes";
import { useSnapcastStore } from "@/stores/snapcast";

const props = defineProps<{
  entity: NoteEntity;
  entityId: string;
  name: string;
}>();
const auth = useAuthStore();
const notes = useNotesStore();
const snapcast = useSnapcastStore();

const visible = computed(
  () => !auth.isLocked && auth.isEntityAllowed(props.entity, props.entityId),
);
const editable = computed(
  () =>
    visible.value &&
    (props.entity === "group"
      ? auth.permissions.showGroupSettings
      : auth.permissions.showClientSettings),
);
const note = computed(() =>
  notes.getEntityNote(snapcast.host, props.entity, props.entityId),
);
const editing = ref(false);
const draft = ref("");
const saveFailed = ref(false);
const editor = useTemplateRef<HTMLTextAreaElement>("editor");
const editButton = useTemplateRef<HTMLButtonElement>("editButton");

watch(
  [() => snapcast.host, () => props.entity, () => props.entityId, editable],
  () => {
    editing.value = false;
  },
  { flush: "sync" },
);

async function edit() {
  draft.value = note.value;
  saveFailed.value = false;
  editing.value = true;
  await nextTick();
  editor.value?.focus();
}

async function closeEditor() {
  editing.value = false;
  await nextTick();
  editButton.value?.focus();
}

function save() {
  if (!editable.value || !editing.value) return;
  try {
    notes.setEntityNote(
      snapcast.host,
      props.entity,
      props.entityId,
      draft.value,
    );
  } catch {
    saveFailed.value = true;
    return;
  }
  void closeEditor();
}
</script>

<template>
  <div v-if="visible && (editable || note)" class="entity-note">
    <template v-if="editing">
      <label class="block text-sm font-semibold">
        {{ t("Notes") }}
        <textarea
          ref="editor"
          v-model="draft"
          :aria-label="t('Notes for {name}', { name })"
          rows="3"
          maxlength="2000"
          class="mt-2 block w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--surface-1)] px-3 py-2 text-sm font-normal"
        ></textarea>
      </label>
      <p class="mt-2 text-xs text-[var(--text-tertiary)]">
        {{ t("Saved in this browser.") }}
      </p>
      <p
        v-if="saveFailed"
        class="mt-2 text-sm text-[var(--status-attention)]"
        role="alert"
      >
        {{ t("Could not save the note in this browser.") }}
      </p>
      <div class="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" class="entity-note-button" @click="closeEditor">
          {{ t("Cancel") }}
        </button>
        <button
          type="button"
          class="entity-note-button entity-note-save"
          @click="save"
        >
          {{ t("Save note") }}
        </button>
      </div>
    </template>
    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-x-3">
        <span v-if="note" class="text-sm font-semibold">{{ t("Notes") }}</span>
        <button
          v-if="editable"
          ref="editButton"
          type="button"
          class="entity-note-button"
          :aria-label="
            t(note ? 'Edit notes for {name}' : 'Add notes for {name}', { name })
          "
          @click="edit"
        >
          <span class="mdi mdi-pencil-outline" aria-hidden="true"></span>
          {{ t(note ? "Edit note" : "Add note") }}
        </button>
      </div>
      <p
        v-if="note"
        class="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm text-[var(--text-secondary)]"
      >
        {{ note }}
      </p>
    </template>
  </div>
</template>

<style scoped>
.entity-note-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding-inline: 9px;
  border-radius: 8px;
  color: var(--text-secondary);
  font-size: 0.875rem;
  font-weight: 600;
}
.entity-note-button:hover,
.entity-note-save {
  background: var(--surface-2);
  color: var(--text-primary);
}
.entity-note-save:hover {
  background: var(--surface-3);
}
</style>
