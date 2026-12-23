import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useSnapcastStore } from "@/stores/snapcast";
import { useSettingsStore } from "@/stores/settings";
import { useAuthStore } from "@/stores/auth";
import { useNotificationStore } from "@/stores/notification";

const fake = vi.hoisted(() => ({ request: vi.fn(), status: (_: string) => {} }));
vi.mock("@/services/snapcastClient", () => ({
  createSnapcastClient: () => ({
    connect: () => fake.status("connected"),
    disconnect: () => {},
    request: fake.request,
    onEvent: () => {},
    onStatusChange: (handler: (s: string, e: null) => void) => {
      fake.status = (s) => handler(s, null);
    },
    getConnectedUrl: () => null,
  }),
}));

function server(activity: () => Promise<unknown>) {
  fake.request.mockImplementation((method: string) =>
    method === "Server.GetActivityLog"
      ? activity()
      : Promise.resolve({ server: { groups: [], streams: [] } }),
  );
}
const calls = (method: string) => fake.request.mock.calls.filter(([m]) => m === method);
const settle = () => new Promise((resolve) => setTimeout(resolve));

beforeEach(() => {
  localStorage.clear();
  fake.request.mockReset();
  setActivePinia(createPinia());
});
afterEach(() => useSnapcastStore().disconnect());

describe("optional activity log support", () => {
  it("sends the device name only for recorded changes on supporting servers", async () => {
    server(async () => ({ events: [], has_more: false, oldest_id: null, latest_id: null }));
    const settings = useSettingsStore();
    settings.identifyDevice = true;
    settings.deviceName = "  Tablet\n";
    const store = useSnapcastStore();
    store.connect();
    await settle();
    expect(store.activityLogSupported).toBe(true);
    await store.setClientName("a", "A");
    expect(calls("Client.SetName")[0]![1]).toEqual({ id: "a", name: "A", controller_name: "Tablet" });
    expect(calls("Server.GetStatus")[0]![1]).toBeUndefined();

    settings.identifyDevice = false;
    await store.setClientName("a", "B");
    expect(calls("Client.SetName")[1]![1]).toEqual({ id: "a", name: "B" });

    fake.status("disconnected");
    expect(store.activityLogSupported).toBe(false);
  });

  it("works silently without support", async () => {
    server(() => Promise.reject(new Error("Method not found")));
    const settings = useSettingsStore();
    settings.identifyDevice = true;
    settings.deviceName = "Tablet";
    const store = useSnapcastStore();
    store.connect();
    await settle();
    expect(store.isConnected).toBe(true);
    expect(store.activityLogSupported).toBe(false);
    expect(useNotificationStore().notifications).toEqual([]);
    await store.setClientName("a", "A");
    expect(calls("Client.SetName")[0]![1]).toEqual({ id: "a", name: "A" });
  });

  it("does not wait for detection before sending changes", async () => {
    server(() => new Promise(() => {}));
    const store = useSnapcastStore();
    store.connect();
    await settle();
    await store.setClientName("a", "A");
    expect(calls("Client.SetName")).toHaveLength(1);
  });

  it("makes no request while both features are off and detects when enabled", async () => {
    server(async () => ({ events: [] }));
    const settings = useSettingsStore();
    settings.activityLogEnabled = false;
    const store = useSnapcastStore();
    store.connect();
    await settle();
    expect(calls("Server.GetActivityLog")).toHaveLength(0);
    settings.activityLogEnabled = true;
    await settle();
    expect(store.activityLogSupported).toBe(true);
  });
});

describe("activity log permission", () => {
  it("needs explicit permission only with a passcode", () => {
    const auth = useAuthStore();
    expect(auth.canShowActivityLog).toBe(true);
    auth.passcodeHash = "x";
    expect(auth.canShowActivityLog).toBe(false);
    auth.updatePermissions({ ...auth.permissions, showActivityLog: true });
    expect(auth.canShowActivityLog).toBe(true);
    auth.lock();
    expect(auth.canShowActivityLog).toBe(false);
  });
});
