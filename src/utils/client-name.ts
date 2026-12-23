import { getActivePinia } from "pinia";
import { useSettingsStore } from "@/stores/settings";

export interface NamedClient {
  id?: string;
  host?: { name?: string; mac?: string; os?: string };
  config?: { name?: string | null; instance?: number };
}

const GENERATED_ID =
  /^(?:[0-9a-f]{2}(?::[0-9a-f]{2}){5}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|[0-9a-f]{12,})$/i;

/**
 * The ID configured with `snapclient --hostID`, without its instance suffix.
 * Servers do not say whether an ID was configured, so IDs that look generated
 * are ignored. Android clients can report a serial number, which has no
 * recognizable format.
 */
export function getConfiguredHostId(client: NamedClient): string {
  let id = client.id?.trim() ?? "";
  const suffix = `#${client.config?.instance ?? 1}`;
  if ((client.config?.instance ?? 1) > 1 && id.endsWith(suffix)) {
    id = id.slice(0, -suffix.length);
  }
  if (!id || GENERATED_ID.test(id) || id === client.host?.mac) return "";
  if (/android/i.test(client.host?.os ?? "")) return "";
  return id;
}

/** A saved name or, when enabled, the configured ID. Empty if neither exists. */
export function getClientLabel(client: NamedClient): string {
  const name = client.config?.name?.trim() ?? "";
  const hostId = getConfiguredHostId(client);
  if (!getActivePinia() || useSettingsStore().useHostIdName) {
    return name || hostId;
  }
  // Newer servers report the configured ID as the name when none was saved.
  return name === hostId ? "" : name;
}

export function getClientDisplayName(client: NamedClient): string {
  return (
    getClientLabel(client) ||
    client.host?.name ||
    client.config?.name ||
    client.id ||
    ""
  );
}
