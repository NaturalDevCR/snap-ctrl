import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useSettingsStore } from "@/stores/settings";
import { getClientDisplayName, getConfiguredHostId } from "@/utils/client-name";
import { getGroupDisplayName } from "@/utils/group-name";

function client(id: string, name = "", instance = 1, os = "Debian") {
  return { id, host: { name: "raspberrypi", mac: "00:21:6a:7d:74:fc", os }, config: { name, instance } };
}

beforeEach(() => {
  localStorage.clear();
  setActivePinia(createPinia());
});

describe("speaker names", () => {
  it("uses the configured ID without its instance suffix", () => {
    expect(getClientDisplayName(client("Kitchen"))).toBe("Kitchen");
    expect(getClientDisplayName(client("Kitchen#2", "", 2))).toBe("Kitchen");
    expect(getConfiguredHostId(client("Room#2"))).toBe("Room#2");
  });

  it("prefers a saved name", () => {
    expect(getClientDisplayName(client("Kitchen", "Cocina"))).toBe("Cocina");
  });

  it.each([
    client("00:21:6a:7d:74:fc"),
    client("00:21:6a:7d:74:fc#2", "", 2),
    client("6E0CDB10-8D9B-4B1C-9E0A-5F7C0A3E9D11"),
    client("9774d56d682e549c"),
    client("R58M123ABC", "", 1, "Android 14"),
  ])("keeps the hostname for generated ID $id", (c) => {
    expect(getClientDisplayName(c)).toBe("raspberrypi");
  });

  it("uses the hostname when disabled, including on servers that send the ID", () => {
    useSettingsStore().useHostIdName = false;
    expect(getClientDisplayName(client("Kitchen"))).toBe("raspberrypi");
    expect(getClientDisplayName(client("Kitchen#2", "Kitchen", 2))).toBe("raspberrypi");
    expect(getClientDisplayName(client("Kitchen", "Cocina"))).toBe("Cocina");
    expect(getGroupDisplayName({ id: "g", clients: [client("Kitchen", "Kitchen")] })).toBe("1 Speakers");
  });
});
