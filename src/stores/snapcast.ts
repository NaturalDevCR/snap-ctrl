import { t } from "@/i18n";
import { defineStore } from "pinia";
import { ref, computed, watch } from "vue";
import { useAuthStore } from "./auth";
import { useSettingsStore } from "./settings";
import { useNotificationStore } from "./notification";
import { logger } from "@/utils/logger";
import { createSnapcastClient } from "@/services/snapcastClient";
import { cleanControllerName, RECORDED_METHODS } from "@/utils/activity";
import type {
  ActivityLogResult,
  Client,
  Group,
  ServerStatus,
  ServerStatusResult,
  SnapcastInboundMessage,
  Stream,
} from "@/types/snapcast-rpc";

export type { Client, Group, ServerStatus, Stream };

/** Default time to wait for a JSON-RPC response before giving up. */
export const DEFAULT_REQUEST_TIMEOUT_MS = 10_000;
export const DEFAULT_SNAPCAST_PORT = "1780";

export const useSnapcastStore = defineStore(
  "snapcast",
  () => {
    const pageAddress =
      window.location.host + window.location.pathname.replace(/\/$/, "");
    // In HA addon mode, connect() builds a relative WebSocket URL.
    const defaultHost =
      window.location.hostname === "localhost"
        ? `localhost:${DEFAULT_SNAPCAST_PORT}`
        : pageAddress;
    const host = ref(defaultHost);
    const isConnected = ref(false);
    const isConnecting = ref(false);
    const connectionError = ref<string | null>(null);
    const serverStatus = ref<ServerStatus | null>(null);
    const clients = ref<Client[]>([]);
    const groups = ref<Group[]>([]);
    const streams = ref<Stream[]>([]);
    // Older servers do not have Server.GetActivityLog.
    const activityLogSupported = ref(false);

    // Track the browser player's ID to hide its temporary group
    const browserPlayerId = ref<string | null>(
      localStorage.getItem("snapcast-client-id")
    );

    // Get auth store for permission checks
    const auth = useAuthStore();
    const settings = useSettingsStore();
    const notify = useNotificationStore();

    function notifyError(action: string, error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      notify.error(t("{action}: {message}", {action: t(action), message: t(message)}));
    }

    // Filtered entities based on permissions
    const filteredGroups = computed(() => {
      return auth.filterAllowedEntities("group", groups.value);
    });

    const filteredStreams = computed(() => {
      return auth.filterAllowedEntities("source", streams.value);
    });

    const filteredClients = computed(() => {
      return auth.filterAllowedEntities("client", clients.value);
    });

    const allClients = computed(() => {
      if (!serverStatus.value) return [];
      return serverStatus.value.server.groups.flatMap((group) => group.clients);
    });

    const connectedClients = computed(() => {
      return allClients.value.filter((client) => client.connected);
    });

    function setHost(newHost: string) {
      const cleanHost = newHost
        .replace(/^https?:\/\//, "")
        .replace(/^wss?:\/\//, "")
        .replace(/\/$/, "");
      if (cleanHost !== host.value) {
        // A live client's WebSocket URL is baked into its closure at
        // connect() time, so it would otherwise keep retrying the OLD
        // host forever while store.host already reports the new one —
        // a silent split-brain. Stop it here; the caller (setHost is
        // always followed by an explicit disconnect()/connect() pair in
        // this codebase) is responsible for reconnecting.
        if (client) {
          disconnect();
        }
      }
      host.value = cleanHost;
    }

    let client: ReturnType<typeof createSnapcastClient> | null = null;

    function buildWsUrl(address: string): string {
      if ((window as any).__HA_SNAPCAST_HOST__) {
        const base = new URL("./jsonrpc", window.location.href);
        base.protocol = base.protocol === "https:" ? "wss:" : "ws:";
        return base.toString();
      }
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      return `${protocol}//${address}/jsonrpc`;
    }

    function connect() {
      if (client) {
        client.disconnect();
      }
      // Older connection forms could save :1780 after the site's host or
      // path. Try the site too, while honoring a working explicit port.
      const legacySuffix = `:${DEFAULT_SNAPCAST_PORT}`;
      const legacyProxyAddresses = [
        `${pageAddress}${legacySuffix}`,
        `${pageAddress}/${legacySuffix}`,
        `${window.location.hostname}${legacySuffix}`,
      ];
      const fallbackUrl =
        !(window as any).__HA_SNAPCAST_HOST__ &&
        host.value !== pageAddress &&
        legacyProxyAddresses.includes(host.value)
          ? buildWsUrl(pageAddress)
          : undefined;
      const nextClient = createSnapcastClient({
        url: buildWsUrl(host.value),
        fallbackUrl,
      });
      client = nextClient;

      nextClient.onStatusChange((status, error) => {
        isConnecting.value = status === "connecting";
        isConnected.value = status === "connected";
        connectionError.value = error;
        if (status === "connected") {
          if (fallbackUrl && nextClient.getConnectedUrl() === fallbackUrl) {
            host.value = pageAddress;
          }
          getServerStatus().then(() => detectActivityLog());
        } else {
          activityLogSupported.value = false;
        }
      });

      nextClient.onEvent(handleMessage);
      nextClient.connect();
    }

    function disconnect() {
      client?.disconnect();
      client = null;
      isConnected.value = false;
      isConnecting.value = false;
      connectionError.value = null;
      activityLogSupported.value = false;
    }

    /** Check in the background; a failure only leaves the features hidden. */
    async function detectActivityLog() {
      const current = client;
      if (!current || !isConnected.value || activityLogSupported.value) return;
      if (!settings.activityLogEnabled && !settings.identifyDevice) return;
      let supported = false;
      try {
        const result = await getActivityLog(0, 1);
        supported = Array.isArray(result?.events);
      } catch {
        logger.debug("[SnapCtrl] Activity log is not available");
      }
      if (client === current && isConnected.value) {
        activityLogSupported.value = supported;
      }
    }

    watch(
      () => [settings.activityLogEnabled, settings.identifyDevice],
      () => detectActivityLog(),
    );

    /** Changes after the given event ID, oldest first. */
    function getActivityLog(
      afterId = 0,
      limit = 1000,
    ): Promise<ActivityLogResult> {
      return sendRequest("Server.GetActivityLog", { after_id: afterId, limit });
    }

    function sendRequest(
      method: string,
      params?: Record<string, unknown>,
      timeoutMs: number = DEFAULT_REQUEST_TIMEOUT_MS
    ): Promise<any> {
      if (!client) {
        return Promise.reject(new Error("WebSocket not connected"));
      }
      if (
        activityLogSupported.value &&
        settings.identifyDevice &&
        RECORDED_METHODS.has(method)
      ) {
        const name = cleanControllerName(settings.deviceName);
        if (name) params = { ...params, controller_name: name };
      }
      return client.request(method, params, timeoutMs);
    }

    function handleMessage(data: SnapcastInboundMessage) {
      if (!("method" in data)) return;
      switch (data.method) {
        case "Server.OnUpdate":
          if (data.params?.server) {
            serverStatus.value = { server: data.params.server };
            updateLocalState();
          }
          break;
        case "Client.OnVolumeChanged":
          if (data.params?.id && data.params.volume) {
            const client = findClientById(data.params.id);
            if (client) {
              client.config.volume = data.params.volume;
            }
          }
          break;
        case "Client.OnLatencyChanged":
          if (data.params?.id && data.params.latency !== undefined) {
            const client = findClientById(data.params.id);
            if (client) client.config.latency = data.params.latency;
          }
          break;
        case "Client.OnNameChanged":
          if (data.params?.id && data.params.name !== undefined) {
            const client = findClientById(data.params.id);
            if (client) client.config.name = data.params.name;
          }
          break;
        case "Client.OnConnect":
        case "Client.OnDisconnect": {
          if (!data.params?.client) break;
          const newClient = data.params.client;
          const existing = findClientById(newClient.id);
          if (existing) {
            existing.connected = newClient.connected;
            existing.lastSeen = newClient.lastSeen;
            existing.config = newClient.config;
          } else if (data.method === "Client.OnConnect") {
            // Unknown client (brand new, or server regrouped it) — the
            // notification doesn't carry group placement, so refresh the
            // full status to make it appear without a manual reload.
            getServerStatus();
          }
          break;
        }
        case "Group.OnMute":
          if (data.params?.id && data.params.mute !== undefined) {
            const group = groups.value.find((g) => g.id === data.params.id);
            if (group) group.muted = data.params.mute;
          }
          break;
        case "Group.OnStreamChanged":
          if (data.params?.id && data.params.stream_id !== undefined) {
            const group = groups.value.find((g) => g.id === data.params.id);
            if (group) group.stream_id = data.params.stream_id;
          }
          break;
        case "Group.OnNameChanged":
          if (data.params?.id && data.params.name !== undefined) {
            const group = groups.value.find((g) => g.id === data.params.id);
            if (group) group.name = data.params.name;
          }
          break;
        case "Stream.OnUpdate":
          if (data.params?.stream) {
            const updatedStream = data.params.stream;
            const index = streams.value.findIndex(
              (s) => s.id === updatedStream.id
            );
            if (index !== -1) {
              streams.value[index] = updatedStream;
            } else {
              streams.value.push(updatedStream);
            }
          }
          break;
        case "Stream.OnProperties":
          break;
      }
    }

    function updateLocalState() {
      if (serverStatus.value) {
        groups.value = serverStatus.value.server.groups;
        streams.value = serverStatus.value.server.streams;
        clients.value = allClients.value;
      }
    }

    /**
     * Apply the full server status returned by mutating RPCs
     * (Server.DeleteClient, Group.SetClients). Snapserver does NOT send
     * Server.OnUpdate back to the session that made the request, so the
     * response payload is the only way to stay in sync without a reload.
     */
    function applyServerResult(result: ServerStatusResult | undefined) {
      if (result?.server?.groups) {
        serverStatus.value = { server: result.server };
        updateLocalState();
      }
    }

    async function getServerStatus() {
      try {
        const result = await sendRequest("Server.GetStatus");
        serverStatus.value = result;
        updateLocalState();
      } catch (error) {
        console.error("Failed to get server status:", error);
      }
    }

    // A dragged slider fires `@input` continuously — dozens of events per
    // second on touch devices. Sending Client.SetVolume for every one of
    // them floods the server needlessly (worse with several devices/clients
    // being dragged at once). The optimistic local write still happens on
    // every call so the UI never lags; only the network dispatch is
    // throttled per client, trailing-edge, so the final released value is
    // always the one actually sent.
    const VOLUME_DISPATCH_THROTTLE_MS = 120;
    const pendingVolumeDispatch = new Map<
      string,
      {
        timer: ReturnType<typeof setTimeout> | null;
        lastSentAt: number;
        previous: { percent: number; muted: boolean } | null;
      }
    >();

    async function setClientVolume(
      clientId: string,
      volume: number,
      mute = false
    ) {
      // Check permission
      if (!auth.hasFeaturePermission("canAdjustVolumes")) {
        console.warn("Permission denied: Cannot adjust volumes");
        return;
      }
      if (!auth.isEntityAllowed("client", clientId)) {
        console.warn("Permission denied: Client not allowed");
        return;
      }

      const cl = findClientById(clientId);
      if (cl) {
        // Optimization: Don't send request if values are identical
        if (
          cl.config.volume.percent === volume &&
          cl.config.volume.muted === mute
        ) {
          return;
        }
      }

      const clampedVolume = Math.max(0, Math.min(100, volume));
      const clampedMute = !!mute;

      let state = pendingVolumeDispatch.get(clientId);
      if (!state) {
        state = {
          timer: null,
          lastSentAt: 0,
          previous: cl ? { ...cl.config.volume } : null,
        };
        pendingVolumeDispatch.set(clientId, state);
      }

      // Optimistic update to remove UI lag — always instant, every call.
      if (cl) {
        cl.config.volume.percent = clampedVolume;
        cl.config.volume.muted = clampedMute;
      }

      const dispatch = async () => {
        const s = pendingVolumeDispatch.get(clientId);
        const previous = s?.previous ?? null;
        pendingVolumeDispatch.delete(clientId);
        try {
          await sendRequest("Client.SetVolume", {
            id: clientId,
            volume: { percent: clampedVolume, muted: clampedMute },
          });

          // PER-SOURCE VOLUME: Save new volume if enabled for the client's group
          const group = groups.value.find((g) =>
            g.clients.some((c) => c.id === clientId)
          );
          if (
            group &&
            settings.isPerSourceVolumeEnabled(group.id) &&
            group.stream_id
          ) {
            settings.saveClientVolume(clientId, group.stream_id, clampedVolume);
          }
        } catch (error) {
          console.error("Failed to set client volume:", error);
          // Revert on failure
          const c = findClientById(clientId);
          if (c && previous) {
            c.config.volume = previous;
          }
          notifyError("Volume change", error);
        }
      };

      if (state.timer) {
        clearTimeout(state.timer);
        state.timer = null;
      }

      const elapsed = Date.now() - state.lastSentAt;
      if (elapsed >= VOLUME_DISPATCH_THROTTLE_MS) {
        state.lastSentAt = Date.now();
        await dispatch();
      } else {
        state.timer = setTimeout(() => {
          const s = pendingVolumeDispatch.get(clientId);
          if (s) s.lastSentAt = Date.now();
          dispatch();
        }, VOLUME_DISPATCH_THROTTLE_MS - elapsed);
      }
    }

    async function setClientName(clientId: string, name: string) {
      // Check permission
      if (!auth.hasFeaturePermission("canRenameClients")) {
        console.warn("Permission denied: Cannot rename clients");
        return;
      }
      if (!auth.isEntityAllowed("client", clientId)) {
        console.warn("Permission denied: Client not allowed");
        return;
      }

      // Optimistic update
      const cl = findClientById(clientId);
      const prev = cl ? cl.config.name : null;
      if (cl) cl.config.name = name;
      try {
        await sendRequest("Client.SetName", {
          id: clientId,
          name,
        });
      } catch (error) {
        console.error("Failed to set client name:", error);
        if (cl && prev !== null) cl.config.name = prev;
        notifyError("Rename speaker", error);
      }
    }

    /**
     * Set client latency in milliseconds using optimistic update.
     */
    async function setClientLatency(clientId: string, latencyMs: number) {
      const cl = findClientById(clientId);
      const prev = cl ? cl.config.latency : null;
      if (cl) cl.config.latency = latencyMs;
      try {
        await sendRequest("Client.SetLatency", {
          id: clientId,
          latency: latencyMs,
        });
      } catch (error) {
        console.error("Failed to set client latency:", error);
        if (cl && prev !== null) cl.config.latency = prev;
      }
    }

    async function setGroupMute(groupId: string, mute: boolean) {
      // Check permission
      if (!auth.hasFeaturePermission("canAdjustVolumes")) {
        console.warn("Permission denied: Cannot adjust volumes");
        return;
      }
      if (!auth.isEntityAllowed("group", groupId)) {
        console.warn("Permission denied: Group not allowed");
        return;
      }

      const g = groups.value.find((g) => g.id === groupId);
      const prev = g ? g.muted : null;
      if (g) g.muted = mute;
      try {
        await sendRequest("Group.SetMute", {
          id: groupId,
          mute,
        });
      } catch (error) {
        console.error("Failed to set group mute:", error);
        if (g && prev !== null) g.muted = prev;
      }
    }

    async function setGroupStream(groupId: string, streamId: string) {
      const g = groups.value.find((g) => g.id === groupId);
      const prev = g ? g.stream_id : null;
      if (!g) return;

      const isEnabled = settings.isPerSourceVolumeEnabled(groupId);
      logger.debug(
        `[SnapCtrl] Switching Group ${g.name} stream: ${prev} -> ${streamId}. PSV Enabled: ${isEnabled}`
      );

      // Optimistic update
      g.stream_id = streamId;

      try {
        await sendRequest("Group.SetStream", {
          id: groupId,
          stream_id: streamId,
        });

        // PER-SOURCE VOLUME
        if (isEnabled) {
          const groupClients = g.clients;

          await Promise.all(
            groupClients.map(async (client) => {
              if (!client.connected) return;

              const savedVolume = settings.getClientVolume(client.id, streamId);
              
              if (savedVolume !== undefined) {
                // Restore saved volume
                logger.debug(
                  `[SnapCtrl] Restoring volume: Client=${client.id}, Vol=${savedVolume}%`
                );
                await setClientVolume(
                  client.id,
                  savedVolume,
                  client.config.volume.muted
                );
              } else {
                // FORK: No saved volume for this stream, save current volume as new baseline
                logger.debug(
                  `[SnapCtrl] Forking volume: Client=${client.id}, Stream=${streamId}, Vol=${client.config.volume.percent}%`
                );
                settings.saveClientVolume(
                  client.id,
                  streamId,
                  client.config.volume.percent
                );
              }
            })
          );
        }
      } catch (error) {
        console.error("Failed to set group stream:", error);
        if (g && prev !== null) g.stream_id = prev;
        notifyError("Switch source", error);
      }
    }

    /**
     * Set the list of client ids for a group using Group.SetClients.
     * Optimistically updates local group structure order to match provided ids.
     */
    async function setGroupClients(groupId: string, clientIds: string[]) {
      const g = groups.value.find((g) => g.id === groupId);
      const prevClients = g ? [...g.clients] : null;
      if (g) {
        // Optimistically reorder/filter clients
        const idToClient = new Map(g.clients.map((c) => [c.id, c]));
        g.clients = clientIds
          .map((id) => idToClient.get(id))
          .filter(Boolean) as Client[];
      }
      try {
        const result = await sendRequest("Group.SetClients", {
          id: groupId,
          clients: clientIds,
        });
        applyServerResult(result);
      } catch (error) {
        console.error("Failed to set group clients:", error);
        if (g && prevClients) g.clients = prevClients;
        notifyError("Update zone speakers", error);
      }
    }

    async function setGroupName(groupId: string, name: string) {
      // Check permission
      if (!auth.hasFeaturePermission("canRenameGroups")) {
        console.warn("Permission denied: Cannot rename groups");
        return;
      }
      if (!auth.isEntityAllowed("group", groupId)) {
        console.warn("Permission denied: Group not allowed");
        return;
      }

      const g = groups.value.find((g) => g.id === groupId);
      const prev = g ? g.name : null;
      if (g) g.name = name;
      try {
        await sendRequest("Group.SetName", {
          id: groupId,
          name,
        });
      } catch (error) {
        console.error("Failed to set group name:", error);
        if (g && prev !== null) g.name = prev;
      }
    }

    /**
     * Delete a client from the server.
     * This will automatically clean up any empty groups.
     * Used primarily for cleaning up browser player orphaned groups.
     */
    async function deleteClient(clientId: string) {
      try {
        const result = await sendRequest("Server.DeleteClient", {
          id: clientId,
        });
        applyServerResult(result);
        logger.debug(`Client ${clientId} deleted successfully`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (/not found|no such client/i.test(message)) {
          // The client is already gone on the server (deleted by another
          // session or a previous cleanup attempt). Treat as success and
          // refresh so any stale local entry disappears.
          logger.debug(`Client ${clientId} already deleted on server`);
          getServerStatus();
          return;
        }
        console.error("Failed to delete client:", error);
        notifyError("Delete speaker", error);
        throw error;
      }
    }

    /**
     * Set group volume additively for linked clients.
     * Adjusts all linked clients by the same delta from their reference volumes.
     * Example: If group volume changes -1%, each client volume changes -1%.
     * @param groupId - ID of the group
     * @param groupVolume - Target group volume percentage (0-100)
     * @param linkedClientIds - IDs of clients to adjust
     * @param referenceVolumes - Reference volumes (baseline) for each client
     */
    async function setGroupVolumeProportional(
      groupId: string,
      groupVolume: number,
      linkedClientIds: string[],
      referenceVolumes: Record<string, number>
    ) {
      const group = groups.value.find((g) => g.id === groupId);
      if (!group) return;

      // Get linked clients
      const linkedClients = group.clients.filter((c) =>
        linkedClientIds.includes(c.id)
      );

      if (linkedClients.length === 0) return;

      // Calculate average reference volume (the "100%" baseline for the group)
      const refVolumes = linkedClients
        .map(
          (client) =>
            referenceVolumes[client.id] ?? client.config.volume.percent
        )
        .filter((v) => v !== undefined);

      if (refVolumes.length === 0) return;

      const avgRefVolume =
        refVolumes.reduce((sum, v) => sum + v, 0) / refVolumes.length;

      // Calculate delta from baseline
      // If avgRefVolume was 70% and groupVolume is now 69%, delta = -1%
      const delta = groupVolume - avgRefVolume;

      // Apply the same delta to each linked client
      const promises = linkedClients.map((client) => {
        const refVolume =
          referenceVolumes[client.id] ?? client.config.volume.percent;

        // Add delta to reference volume
        // Example: client ref 80%, delta -1% → newVolume = 79%
        const newVolume = Math.round(
          Math.min(100, Math.max(0, refVolume + delta))
        );

        return setClientVolume(
          client.id,
          newVolume,
          client.config.volume.muted
        );
      });

      // Execute all volume changes concurrently
      await Promise.all(promises);
    }

    /**
     * Find a client by id across all groups and return a live reference.
     */
    function findClientById(clientId: string): Client | null {
      for (const g of groups.value) {
        const cl = g.clients.find((c) => c.id === clientId);
        if (cl) return cl;
      }
      return null;
    }

    function setBrowserPlayerId(id: string | null) {
      browserPlayerId.value = id;
    }

    return {
      host,
      pageAddress,
      browserPlayerId,
      isConnected,
      isConnecting,
      connectionError,
      serverStatus,
      clients,
      groups,
      streams,
      activityLogSupported,
      getActivityLog,
      filteredGroups,
      filteredStreams,
      filteredClients,
      allClients,
      connectedClients,
      setHost,
      connect,
      disconnect,
      getServerStatus,
      setClientVolume,
      setClientName,
      setClientLatency,
      setGroupMute,
      setGroupStream,
      setGroupClients,
      setGroupName,
      deleteClient,
      setGroupVolumeProportional,
      findClientById,
      setBrowserPlayerId,
    };
  },
  {
    persist: {
      key: "snapcast-store",
      pick: ["host"],
    },
  }
);
