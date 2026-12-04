import { beforeEach, describe, expect, it } from "vitest";
import { createApp, nextTick } from "vue";
import { createPinia, setActivePinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";
import { useAuthStore } from "@/stores/auth";
import { useNotesStore } from "@/stores/notes";
import { useSettingsStore } from "@/stores/settings";

/** The same setup as main.ts, so stores hydrate from localStorage. */
function installPinia() {
  const pinia = createPinia();
  pinia.use(piniaPluginPersistedstate);
  createApp({}).use(pinia);
  setActivePinia(pinia);
}

function stored(key: string) {
  return JSON.parse(localStorage.getItem(key) ?? "{}");
}

beforeEach(() => {
  localStorage.clear();
});

describe("upgrading from a release with the Classic layout", () => {
  it("requires opting in to the matrix and persists that permission", async () => {
    localStorage.setItem("snapcast-auth", JSON.stringify({ permissions: { showGroupFilter: true } }));
    installPinia();
    const auth = useAuthStore();
    expect(auth.canShowAudioMatrix).toBe(false);
    auth.permissions.showAudioMatrix = true;
    await nextTick();
    installPinia();
    expect(useAuthStore().canShowAudioMatrix).toBe(true);
  });

  it("keeps the existing interface by default and persists the optional Studio choice", async () => {
    localStorage.setItem(
      "snapcast-settings",
      JSON.stringify({ theme: "light", viewMode: "simple" }),
    );
    installPinia();
    const settings = useSettingsStore();
    expect(settings.interfaceMode).toBe("classic");
    settings.setInterfaceMode("studio");
    await nextTick();
    expect(stored("snapcast-settings").interfaceMode).toBe("studio");
    installPinia();
    expect(useSettingsStore().interfaceMode).toBe("studio");
    expect(useSettingsStore().theme).toBe("light");
    useSettingsStore().setInterfaceMode("classic");
    await nextTick();
    expect(stored("snapcast-settings").interfaceMode).toBe("classic");
  });

  it("persists language and Studio palette independently of interface mode", async () => {
    installPinia();
    const settings = useSettingsStore();
    settings.locale = "es";
    settings.studioPalette = "aurora";
    settings.setInterfaceMode("classic");
    await nextTick();
    installPinia();
    expect(useSettingsStore().locale).toBe("es");
    expect(useSettingsStore().studioPalette).toBe("aurora");
    expect(useSettingsStore().interfaceMode).toBe("classic");
  });

  it("remembers Focus and keeps notes distinct by server, entity type and ID", async () => {
    installPinia();
    const settings = useSettingsStore();
    settings.setInterfaceMode("focus");
    const notes = useNotesStore();
    notes.setEntityNote("house:1780", "group", "id", "  Use after 8 am  ");
    notes.setEntityNote("house:1780", "client", "id", "Left speaker");
    notes.setEntityNote("studio:1780", "group", "id", "Mixer");
    await nextTick();

    installPinia();
    const restored = useNotesStore();
    expect(useSettingsStore().interfaceMode).toBe("focus");
    expect(restored.getEntityNote("house:1780", "group", "id")).toBe("Use after 8 am");
    expect(restored.getEntityNote("house:1780", "client", "id")).toBe("Left speaker");
    expect(restored.getEntityNote("studio:1780", "group", "id")).toBe("Mixer");
    restored.setEntityNote("house:1780", "group", "id", " ");
    await nextTick();

    installPinia();
    expect(useNotesStore().getEntityNote("house:1780", "group", "id")).toBe("");
    expect(useNotesStore().getEntityNote("house:1780", "client", "id")).toBe("Left speaker");
  });
  it("loads settings saved with a stale viewMode", async () => {
    localStorage.setItem(
      "snapcast-settings",
      JSON.stringify({ theme: "light", volumeStep: 10, viewMode: "classic" })
    );
    installPinia();

    const settings = useSettingsStore();

    expect(settings.theme).toBe("light");
    expect(settings.volumeStep).toBe(10);
    expect(settings).not.toHaveProperty("viewMode");

    settings.setVolumeStep(15);
    await nextTick();
    expect(stored("snapcast-settings").volumeStep).toBe(15);
    expect(stored("snapcast-settings")).not.toHaveProperty("viewMode");
  });

  it("migrates a persisted volumeStep of 5 (the old default) to the new default of 1", () => {
    localStorage.setItem("snapcast-settings", JSON.stringify({ volumeStep: 5 }));
    installPinia();

    expect(useSettingsStore().volumeStep).toBe(1);
  });

  it("leaves a persisted volumeStep untouched when it isn't the old default", () => {
    localStorage.setItem("snapcast-settings", JSON.stringify({ volumeStep: 10 }));
    installPinia();

    expect(useSettingsStore().volumeStep).toBe(10);
  });

  it("loads auth permissions saved with a stale canChangeView", () => {
    localStorage.setItem(
      "snapcast-auth",
      JSON.stringify({
        authEnabled: true,
        passcodeHash: "a".repeat(64),
        isLocked: true,
        permissions: { canAdjustVolumes: false, canChangeView: false, allowedGroups: ["g1"] },
      })
    );
    installPinia();

    const auth = useAuthStore();

    expect(auth.isAuthEnabled).toBe(true);
    expect(auth.isLocked).toBe(true);
    expect(auth.hasFeaturePermission("canAdjustVolumes")).toBe(false);
    expect(auth.isEntityAllowed("group", "g1")).toBe(true);
    expect(auth.isEntityAllowed("group", "g2")).toBe(false);
  });

  it("still allows permissions missing from the saved set", () => {
    localStorage.setItem(
      "snapcast-auth",
      JSON.stringify({
        passcodeHash: "a".repeat(64),
        permissions: { canChangeView: false },
      })
    );
    installPinia();

    expect(useAuthStore().hasFeaturePermission("canSelectStream")).toBe(true);
  });
});
