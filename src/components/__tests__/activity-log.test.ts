import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { createApp, h, nextTick, ref, type App } from "vue";
import ActivityLog from "@/components/ActivityLog.vue";
import ClientSettingsModal from "@/components/ClientSettingsModal.vue";
import { useSnapcastStore, type Client } from "@/stores/snapcast";
import { useAuthStore } from "@/stores/auth";

let app: App | undefined;
function client(id: string, name: string): Client {
  return {
    id, name: "", connected: true,
    host: { name: "pi", ip: "", mac: "", arch: "", os: "" },
    config: { instance: 1, latency: 0, name, volume: { muted: false, percent: 50 } },
    snapclient: { name: "Snapclient", version: "", protocolVersion: 2 }, lastSeen: { sec: 0, usec: 0 },
  };
}
const event = (id: number, extra: object) => ({
  id, timestamp_ms: id * 60000, method: "Client.SetVolume", target_type: "client", target_id: "a",
  actor: { ip: "192.0.2.5", controller_name: "Panel" }, before: { percent: 70, muted: false }, after: { percent: 45, muted: true }, ...extra,
});
const log = (events: object[], latest = events.length) => ({ events, has_more: false, oldest_id: 1, latest_id: latest });

function mount(component: any, props: () => object) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  app = createApp({ render: () => h(component, props()) });
  app.use(pinia);
  app.mount(host);
}
let pinia: ReturnType<typeof createPinia>;
const flush = async () => { await vi.advanceTimersByTimeAsync(0); await nextTick(); };

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  pinia = createPinia();
  setActivePinia(pinia);
  const store = useSnapcastStore();
  store.groups = [
    { id: "g1", name: "Downstairs", stream_id: "", muted: false, clients: [client("a", "Kitchen")] },
    { id: "g2", name: "Upstairs", stream_id: "", muted: false, clients: [client("b", "Bedroom")] },
  ];
});
afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("ActivityLog", () => {
  it("shows newest changes first, polls from the last ID and stops when closed", async () => {
    const get = vi.fn().mockResolvedValueOnce(log([event(1, {}), event(2, { method: "Group.SetMute", target_type: "group", target_id: "g1", before: false, after: true })]))
      .mockResolvedValue(log([], 2));
    useSnapcastStore().getActivityLog = get;
    const open = ref(true);
    mount(ActivityLog, () => ({ open: open.value }));
    await flush();
    const items = [...document.querySelectorAll("li")].map((li) => li.textContent);
    expect(items[0]).toContain("Downstairs");
    expect(items[1]).toContain("70% → 45%, muted");
    expect(items[1]).toContain("Panel");
    expect(items[1]).toContain("192.0.2.5");
    await vi.advanceTimersByTimeAsync(5000);
    expect(get).toHaveBeenLastCalledWith(2, 1000);
    expect(document.querySelectorAll("li")).toHaveLength(2);
    open.value = false;
    await nextTick();
    const count = get.mock.calls.length;
    await vi.advanceTimersByTimeAsync(20000);
    expect(get).toHaveBeenCalledTimes(count);
  });

  it("reloads the history when server IDs restart", async () => {
    useSnapcastStore().getActivityLog = vi.fn()
      .mockResolvedValueOnce(log([event(8, {})], 8))
      .mockResolvedValueOnce(log([], 1))
      .mockResolvedValue(log([event(1, { target_id: "b" })], 1));
    mount(ActivityLog, () => ({ open: true }));
    await flush();
    await vi.advanceTimersByTimeAsync(5000);
    expect(document.querySelectorAll("li")).toHaveLength(1);
    expect(document.querySelector("li")!.textContent).toContain("Bedroom");
  });

  it("respects zone restrictions in targets and member lists", async () => {
    const auth = useAuthStore();
    auth.passcodeHash = "x";
    auth.updatePermissions({ ...auth.permissions, showActivityLog: true, allowedGroups: ["g1"] });
    useSnapcastStore().getActivityLog = vi.fn().mockResolvedValue(log([
      event(1, { target_id: "b" }),
      event(2, { target_id: "deleted" }),
      event(3, { method: "Group.SetClients", target_type: "group", target_id: "g1", before: ["a", "b"], after: ["a"] }),
    ]));
    mount(ActivityLog, () => ({ open: true }));
    await flush();
    expect(document.querySelectorAll("li")).toHaveLength(1);
    expect(document.body.textContent).toContain("Kitchen → Kitchen");
    expect(document.body.textContent).not.toContain("Bedroom");
    expect(document.body.textContent).not.toContain("deleted");
  });

  it("recovers after a failed request", async () => {
    useSnapcastStore().getActivityLog = vi.fn().mockRejectedValueOnce(new Error("Request timeout")).mockResolvedValue(log([event(1, {})]));
    mount(ActivityLog, () => ({ open: true }));
    await flush();
    expect(document.body.textContent).toContain("Could not load the activity log.");
    await vi.advanceTimersByTimeAsync(5000);
    expect(document.querySelectorAll("li")).toHaveLength(1);
    expect(document.body.textContent).not.toContain("Could not");
  });
});

describe("speaker settings", () => {
  it("does not save an unchanged default name", async () => {
    const store = useSnapcastStore();
    store.setClientName = vi.fn();
    store.setClientLatency = vi.fn();
    const open = ref(false);
    mount(ClientSettingsModal, () => ({ open: open.value, client: store.groups[0]!.clients[0] }));
    open.value = true;
    await flush();
    const save = [...document.querySelectorAll("button")].find((b) => /Save/.test(b.textContent!))!;
    save.click();
    await flush();
    expect(store.setClientName).not.toHaveBeenCalled();
    expect(store.setClientLatency).toHaveBeenCalledWith("a", 0);
  });
});
