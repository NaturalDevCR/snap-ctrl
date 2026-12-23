import { t } from "@/i18n";
import { getStreamName } from "./stream-name";
import { getClientLabel, type NamedClient } from "./client-name";

export interface GroupLike {
  id: string;
  name?: string | null;
  stream_id?: string;
  clients?: NamedClient[];
}

export interface StreamLike {
  id: string;
  uri?: unknown;
}

/**
 * Determine a group display name. Prefer the group's own name; otherwise
 * use the assigned stream's name; otherwise fall back to a description
 * based on its clients.
 */
export function getGroupDisplayName(
  group: GroupLike,
  streams: StreamLike[] = [],
): string {
  if (group.name && group.name.trim().length > 0) return group.name;

  const stream = streams.find((s) => s.id === group.stream_id);
  if (stream) {
    const streamName = getStreamName(stream);
    if (streamName) return streamName;
  }

  if (group.clients && group.clients.length > 0) {
    const first = group.clients[0];
    const name = first && getClientLabel(first);
    if (name) return t("{name} Zone", { name });
    return t("{count} Speakers", { count: group.clients.length });
  }

  return t("Zone {p0}", { p0: group.id.substring(0, 8) });
}
