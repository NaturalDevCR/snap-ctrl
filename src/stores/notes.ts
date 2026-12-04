import { defineStore } from "pinia";
import { onScopeDispose, shallowRef, triggerRef } from "vue";

export type NoteEntity = "group" | "client";
const prefix = "snapctrl-note:";

function noteKey(host: string, entity: NoteEntity, id: string) {
  return prefix + JSON.stringify([host, entity, id]);
}

export const useNotesStore = defineStore("notes", () => {
  const storage = shallowRef(window.localStorage);

  function syncNotes(event: StorageEvent) {
    if (
      event.storageArea === storage.value &&
      (!event.key || event.key.startsWith(prefix))
    ) {
      triggerRef(storage);
    }
  }
  window.addEventListener("storage", syncNotes);
  onScopeDispose(() => window.removeEventListener("storage", syncNotes));

  function getEntityNote(host: string, entity: NoteEntity, id: string) {
    return storage.value.getItem(noteKey(host, entity, id)) ?? "";
  }

  function setEntityNote(
    host: string,
    entity: NoteEntity,
    id: string,
    note: string,
  ) {
    const key = noteKey(host, entity, id);
    const content = note.trim();
    if (content) storage.value.setItem(key, content);
    else storage.value.removeItem(key);
    triggerRef(storage);
  }

  return { getEntityNote, setEntityNote };
});
