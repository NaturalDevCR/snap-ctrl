import { defineStore } from "pinia";
import { ref, watch } from "vue";
import { logger } from "@/utils/logger";

export interface GroupVolumeLink {
  linkedClientIds: string[];
  // Reference volumes (100% baseline) for each linked client
  // Key: clientId, Value: reference volume percentage
  referenceVolumes: Record<string, number>;
}

export type ClientSourceVolumes = Record<string, Record<string, number>>;
export type InterfaceMode = "classic" | "studio" | "focus";

export const useSettingsStore = defineStore(
  "settings",
  () => {
    const theme = ref<"light" | "dark">("dark");
    // Independent of the retired viewMode preference used by older releases.
    const interfaceMode = ref<InterfaceMode>("classic");
    const locale = ref<"en" | "es">("en");
    const studioPalette = ref<"midnight" | "ocean" | "aurora" | "ember">(
      "midnight",
    );

    function setInterfaceMode(mode: InterfaceMode) {
      interfaceMode.value = mode;
    }
    const autoConnect = ref(true);
    const showDisconnectedClients = ref(false);
    const showEmptyGroups = ref(true);
    const volumeStep = ref(1);
    // Optional features of newer Snapcast servers.
    const useHostIdName = ref(true);
    const activityLogEnabled = ref(true);
    const identifyDevice = ref(false);
    const deviceName = ref("");
    const hiddenGroups = ref<string[]>([]);
    // Group volume control links: which clients are linked to group volume
    const groupVolumeLinks = ref<Record<string, GroupVolumeLink>>({});

    // Per-source volume memory
    // List of group IDs that have per-source volume enabled
    const enabledPerSourceVolumeGroups = ref<string[]>([]);
    // client_id -> stream_id -> volume_percent
    const clientSourceVolumes = ref<ClientSourceVolumes>({});

    function isPerSourceVolumeEnabled(groupId: string): boolean {
      return enabledPerSourceVolumeGroups.value.includes(groupId);
    }

    function setPerSourceVolumeEnabled(groupId: string, enabled: boolean) {
      if (enabled) {
        if (!enabledPerSourceVolumeGroups.value.includes(groupId)) {
          enabledPerSourceVolumeGroups.value.push(groupId);
        }
      } else {
        enabledPerSourceVolumeGroups.value =
          enabledPerSourceVolumeGroups.value.filter((id) => id !== groupId);
      }
    }

    // Non-linear volume control settings
    const globalVolumeControlMode = ref<"linear" | "nonlinear">("linear");
    const globalVolumeExponent = ref(2.0);
    // Group-specific overrides: undefined/null means use global setting
    const groupVolumeControlConfig = ref<
      Record<
        string,
        { mode: "global" | "linear" | "nonlinear"; exponent?: number }
      >
    >({});

    /**
     * Get the effective volume control mode for a group.
     * If no group provided or group set to 'global', returns global mode.
     */
    function getVolumeControlMode(groupId?: string): "linear" | "nonlinear" {
      if (groupId && groupVolumeControlConfig.value[groupId]) {
        const config = groupVolumeControlConfig.value[groupId];
        if (config.mode !== "global") {
          return config.mode;
        }
      }
      return globalVolumeControlMode.value;
    }

    /**
     * Get the effective volume exponent for a group.
     * If linear mode, returns 1.
     * If non-linear:
     *   - If group has specific exponent, use it.
     *   - Otherwise use global exponent.
     */
    function getVolumeExponent(groupId?: string): number {
      const mode = getVolumeControlMode(groupId);
      if (mode === "linear") return 1;

      if (groupId && groupVolumeControlConfig.value[groupId]) {
        const config = groupVolumeControlConfig.value[groupId];
        if (config.exponent !== undefined && config.exponent !== null) {
          return config.exponent;
        }
      }
      return globalVolumeExponent.value;
    }

    function setGroupVolumeControlConfig(
      groupId: string,
      mode: "global" | "linear" | "nonlinear",
      exponent?: number,
    ) {
      if (!groupVolumeControlConfig.value[groupId]) {
        groupVolumeControlConfig.value[groupId] = { mode: "global" };
      }
      groupVolumeControlConfig.value[groupId].mode = mode;
      if (exponent !== undefined) {
        groupVolumeControlConfig.value[groupId].exponent = exponent;
      }
    }

    function saveClientVolume(
      clientId: string,
      streamId: string,
      volume: number,
    ) {
      logger.debug(
        `[Settings] saveClientVolume: Client=${clientId}, Stream=${streamId}, Vol=${volume}`,
      );
      if (!clientSourceVolumes.value[clientId]) {
        clientSourceVolumes.value[clientId] = {};
      }
      clientSourceVolumes.value[clientId][streamId] = volume;
    }

    function getClientVolume(
      clientId: string,
      streamId: string,
    ): number | undefined {
      return clientSourceVolumes.value[clientId]?.[streamId];
    }

    function setHiddenGroups(groups: string[]) {
      hiddenGroups.value = groups;
    }

    function setGroupVolumeLinks(
      groupId: string,
      linkedClientIds: string[],
      referenceVolumes: Record<string, number>,
    ) {
      groupVolumeLinks.value[groupId] = { linkedClientIds, referenceVolumes };
    }

    // Recently used Snapcast server addresses (most recent first). Lets
    // someone who connects to more than one Snapcast server from the same
    // browser (a laptop moving between home/vacation-house servers, a
    // tablet used to administer several installs) pick a known-good
    // address again instead of retyping host:port from memory.
    const MAX_RECENT_HOSTS = 5;
    const recentHosts = ref<string[]>([]);

    function addRecentHost(host: string) {
      const trimmed = host.trim();
      if (!trimmed) return;
      recentHosts.value = [
        trimmed,
        ...recentHosts.value.filter((h) => h !== trimmed),
      ].slice(0, MAX_RECENT_HOSTS);
    }

    function removeRecentHost(host: string) {
      recentHosts.value = recentHosts.value.filter((h) => h !== host);
    }

    // Custom group ordering
    const customGroupOrder = ref<string[]>([]);
    const zoneSortMode = ref<"custom" | "playing">("custom");

    function setCustomGroupOrder(order: string[]) {
      customGroupOrder.value = order;
    }

    // Note: reordering itself (move up/down, drag-and-drop) lives in
    // useZoneOrder.ts, which seeds an order from what's currently on
    // screen when customGroupOrder is still empty.

    function setTheme(newTheme: "light" | "dark") {
      theme.value = newTheme;
      // Apply theme immediately
      if (newTheme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }

    function toggleTheme() {
      const newTheme = theme.value === "light" ? "dark" : "light";
      setTheme(newTheme);
    }

    function setAutoConnect(value: boolean) {
      autoConnect.value = value;
    }

    function setShowDisconnectedClients(value: boolean) {
      showDisconnectedClients.value = value;
    }

    function setShowEmptyGroups(value: boolean) {
      showEmptyGroups.value = value;
    }

    function setVolumeStep(step: number) {
      volumeStep.value = Math.max(1, Math.min(20, step));
    }

    // Watch for theme changes to apply to document (for persistence rehydration)
    watch(theme, (newTheme) => {
      if (newTheme === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    });

    // Apply initial theme on mount
    if (theme.value === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }

    return {
      theme,
      interfaceMode,
      locale,
      studioPalette,
      setInterfaceMode,
      autoConnect,
      showDisconnectedClients,
      showEmptyGroups,
      volumeStep,
      useHostIdName,
      activityLogEnabled,
      identifyDevice,
      deviceName,
      hiddenGroups,
      groupVolumeLinks,
      setTheme,
      toggleTheme,
      setAutoConnect,
      setShowDisconnectedClients,
      setShowEmptyGroups,
      setVolumeStep,
      setHiddenGroups,
      setGroupVolumeLinks,
      customGroupOrder,
      zoneSortMode,
      setCustomGroupOrder,
      recentHosts,
      addRecentHost,
      removeRecentHost,
      clientSourceVolumes,
      enabledPerSourceVolumeGroups,
      isPerSourceVolumeEnabled,
      setPerSourceVolumeEnabled,
      saveClientVolume,
      getClientVolume,
      globalVolumeControlMode,
      globalVolumeExponent,
      groupVolumeControlConfig,
      getVolumeControlMode,
      getVolumeExponent,
      setGroupVolumeControlConfig,
    };
  },
  {
    persist: {
      key: "snapcast-settings",
      pick: [
        "theme",
        "interfaceMode",
        "locale",
        "studioPalette",
        "autoConnect",
        "showDisconnectedClients",
        "showEmptyGroups",
        "volumeStep",
        "useHostIdName",
        "activityLogEnabled",
        "identifyDevice",
        "deviceName",
        "hiddenGroups",
        "groupVolumeLinks",
        "customGroupOrder",
        "recentHosts",
        "enabledPerSourceVolumeGroups",
        "clientSourceVolumes",
        "globalVolumeControlMode",
        "globalVolumeExponent",
        "groupVolumeControlConfig",
      ],
      // No UI has ever exposed volumeStep, so a persisted 5 can only be the
      // pre-0.8.2 default, never a deliberate choice: move it to the new
      // default of 1 once, on load.
      afterHydrate(context) {
        if (context.store.volumeStep === 5) {
          context.store.volumeStep = 1;
        }
      },
    },
  },
);
