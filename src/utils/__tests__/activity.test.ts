import { describe, expect, it } from "vitest";
import { cleanControllerName, describeUserAgent, mergeVolumeSteps } from "@/utils/activity";
import type { ActivityEvent } from "@/types/snapcast-rpc";

const size = (value: string) => new TextEncoder().encode(value).length;

describe("cleanControllerName", () => {
  it("returns names the server accepts", () => {
    expect(cleanControllerName("  Tablet cocina ")).toBe("Tablet cocina");
    expect(cleanControllerName("a\nb\u007f")).toBe("a b");
    expect(cleanControllerName(" \n ")).toBe("");
    expect(size(cleanControllerName("ñ".repeat(100)))).toBe(128);
    expect(size(cleanControllerName("🎵".repeat(100)))).toBe(128);
    expect(cleanControllerName("a\ud800")).toBe("a\ufffd");
  });
});

describe("describeUserAgent", () => {
  it("summarizes browsers and keeps other apps recognizable", () => {
    expect(describeUserAgent("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36")).toBe("Chrome on Android");
    expect(describeUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Safari/604.1")).toBe("Safari on iPhone");
    expect(describeUserAgent("HomeAssistant/2026.12 aiohttp")).toBe("HomeAssistant");
  });
});

describe("mergeVolumeSteps", () => {
  const step = (id: number, time: number, from: number, to: number, extra: Partial<ActivityEvent> = {}): ActivityEvent => ({
    id, timestamp_ms: time, method: "Client.SetVolume", target_type: "client", target_id: "a", actor: { ip: "1" },
    before: { percent: from, muted: false }, after: { percent: to, muted: false }, ...extra,
  });

  it("joins one drag and keeps its original value", () => {
    const merged = mergeVolumeSteps([step(1, 0, 10, 20), step(2, 100, 20, 30), step(3, 200, 30, 40)]);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ id: 3, before: { percent: 10 }, after: { percent: 40 } });
  });

  it("keeps other actors, targets, later changes and mute changes separate", () => {
    expect(mergeVolumeSteps([
      step(1, 0, 10, 20),
      step(2, 1, 20, 30, { actor: { ip: "2" } }),
      step(3, 2, 10, 20, { target_id: "b" }),
      step(4, 9000, 30, 40, { actor: { ip: "2" } }),
      step(5, 9001, 40, 40, { actor: { ip: "2" }, after: { percent: 40, muted: true } }),
    ])).toHaveLength(5);
  });
});
