import { t } from "@/i18n";
import type { ActivityEvent } from "@/types/snapcast-rpc";

const CONTROLLER_NAME_MAX_BYTES = 128;
const MERGE_WINDOW_MS = 5000;

/** Methods that record `controller_name` in the activity log. */
export const RECORDED_METHODS = new Set([
  "Client.SetVolume",
  "Client.SetName",
  "Client.SetLatency",
  "Group.SetMute",
  "Group.SetStream",
  "Group.SetName",
  "Group.SetClients",
  "Server.DeleteClient",
]);

/**
 * Make a device name acceptable to Snapserver. The server rejects the whole
 * change when the name is invalid, so an unusable name becomes empty.
 */
export function cleanControllerName(name: string): string {
  const encoder = new TextEncoder();
  // Encoding also replaces unpaired surrogates, which are not valid UTF-8.
  const valid = new TextDecoder()
    .decode(encoder.encode(name))
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim();
  let result = "";
  let bytes = 0;
  for (const char of valid) {
    bytes += encoder.encode(char).length;
    if (bytes > CONTROLLER_NAME_MAX_BYTES) break;
    result += char;
  }
  return result.trim();
}

/** Short browser and system name from a User-Agent header. */
export function describeUserAgent(userAgent: string): string {
  const find = (names: [RegExp, string][]) =>
    names.find(([pattern]) => pattern.test(userAgent))?.[1];
  const browser = find([
    [/Edg(e|A|iOS)?\//, "Edge"],
    [/OPR\//, "Opera"],
    [/SamsungBrowser\//, "Samsung Internet"],
    [/Firefox\/|FxiOS\//, "Firefox"],
    [/Chrome\/|CriOS\//, "Chrome"],
    [/Safari\//, "Safari"],
  ]);
  const system = find([
    [/iPhone/, "iPhone"],
    [/iPad/, "iPad"],
    [/Android/, "Android"],
    [/Windows/, "Windows"],
    [/Mac OS X|Macintosh/, "Mac"],
    [/CrOS/, "ChromeOS"],
    [/Linux/, "Linux"],
  ]);
  if (browser && system) {
    return t("{browser} on {system}", { browser, system });
  }
  return browser ?? userAgent.split(/[\s/]/)[0] ?? "";
}

function volume(value: unknown): { percent?: number; muted?: boolean } {
  return value && typeof value === "object" ? value : {};
}

/** Combine the many volume steps of one slider drag. Expects oldest first. */
export function mergeVolumeSteps(events: ActivityEvent[]): ActivityEvent[] {
  const merged: ActivityEvent[] = [];
  const lastByTarget = new Map<string, number>();
  for (const event of events) {
    const index = lastByTarget.get(event.target_id);
    const previous = index === undefined ? undefined : merged[index];
    if (
      index !== undefined &&
      previous &&
      previous.method === event.method &&
      /^Client\.(Set|Report)Volume$/.test(event.method) &&
      event.timestamp_ms - previous.timestamp_ms <= MERGE_WINDOW_MS &&
      volume(previous.before).muted === volume(event.after).muted &&
      volume(previous.after).muted === volume(event.after).muted &&
      JSON.stringify(previous.actor) === JSON.stringify(event.actor)
    ) {
      merged[index] = { ...event, before: previous.before };
    } else {
      lastByTarget.set(event.target_id, merged.push(event) - 1);
    }
  }
  return merged;
}
