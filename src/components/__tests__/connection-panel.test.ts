// @vitest-environment-options {"url":"https://snap.example.test/"}
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick, type App } from "vue";
import { createPinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";
import ConnectionPanel from "@/components/ConnectionPanel.vue";
import { useSnapcastStore } from "@/stores/snapcast";

let app: App;
let panel: HTMLElement;

class FakeWebSocket extends EventTarget {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSED = 3;
  static instances: FakeWebSocket[] = [];
  readyState = FakeWebSocket.CONNECTING;
  onopen: (() => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;

  constructor(readonly url: string) {
    super();
    FakeWebSocket.instances.push(this);
  }

  open() {
    this.readyState = FakeWebSocket.OPEN;
    this.onopen?.();
  }

  close() {
    this.readyState = FakeWebSocket.CLOSED;
    this.onclose?.(new CloseEvent("close"));
  }

  send(request: string) {
    const { id } = JSON.parse(request);
    const result = { server: { groups: [], streams: [], server: {} } };
    this.dispatchEvent(new MessageEvent("message", {
      data: JSON.stringify({ jsonrpc: "2.0", id, result }),
    }));
  }
}

function socketUrls() {
  return FakeWebSocket.instances.map((socket) => socket.url);
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  FakeWebSocket.instances = [];
  vi.stubGlobal("WebSocket", FakeWebSocket);
});

afterEach(() => {
  useSnapcastStore().disconnect();
  app.unmount();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function mountPanel() {
  const pinia = createPinia().use(piniaPluginPersistedstate);
  app = createApp(ConnectionPanel, { showingPermissionsSetup: false });
  app.use(pinia);
  panel = document.createElement("div");
  app.mount(panel);
}

async function submitHost() {
  panel.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
  await nextTick();
}

describe("connection panel behind a reverse proxy", () => {
  it.each(["/", "/audio/"])("keeps the site's address on retry from %s", async (path) => {
    window.history.replaceState(null, "", path);
    mountPanel();
    useSnapcastStore().connectionError = "WebSocket connection error";
    const address = `snap.example.test${path.slice(0, -1)}`;

    await submitHost();

    expect(socketUrls()).toEqual([`wss://${address}/jsonrpc`]);
    expect(useSnapcastStore().host).toBe(address);
  });

  it("offers the site's address when the browser has saved port 1780", async () => {
    localStorage.setItem("snapcast-store", JSON.stringify({ host: "snap.example.test:1780" }));
    mountPanel();
    expect(panel.querySelector("input")?.value).toBe("snap.example.test:1780");

    const proxySuggestion = Array.from(panel.querySelectorAll("button")).find(
      (button) => button.textContent?.trim() === "snap.example.test",
    );
    expect(proxySuggestion).toBeDefined();
    proxySuggestion!.click();
    await submitHost();

    expect(socketUrls()).toEqual(["wss://snap.example.test/jsonrpc"]);
    expect(JSON.parse(localStorage.getItem("snapcast-store")!)).toEqual({ host: "snap.example.test" });
  });

  it.each([
    ["/", "snap.example.test:1780", "snap.example.test"],
    ["/audio/", "snap.example.test/audio:1780", "snap.example.test/audio"],
    ["/audio/", "snap.example.test/audio/:1780", "snap.example.test/audio"],
    ["/audio/", "snap.example.test:1780", "snap.example.test/audio"],
  ])("automatically repairs the saved address at %s when it is %s", async (path, savedHost, address) => {
    vi.useFakeTimers();
    window.history.replaceState(null, "", path);
    const savedAuth = JSON.stringify({ permissions: { canAdjustVolumes: false } });
    const savedSettings = JSON.stringify({ theme: "light", interfaceMode: "focus" });
    localStorage.setItem("snapcast-store", JSON.stringify({ host: savedHost }));
    localStorage.setItem("snapcast-auth", savedAuth);
    localStorage.setItem("snapcast-settings", savedSettings);
    mountPanel();

    const store = useSnapcastStore();
    store.connect();
    expect(socketUrls()).toEqual([`wss://${savedHost}/jsonrpc`]);
    FakeWebSocket.instances[0]!.close();
    vi.advanceTimersByTime(1000);

    expect(socketUrls()).toEqual([`wss://${savedHost}/jsonrpc`, `wss://${address}/jsonrpc`]);
    expect(store.host).toBe(savedHost);
    FakeWebSocket.instances[1]!.open();
    await nextTick();

    expect(store.isConnected).toBe(true);
    expect(JSON.parse(localStorage.getItem("snapcast-store")!)).toEqual({ host: address });
    expect(localStorage.getItem("snapcast-auth")).toBe(savedAuth);
    expect(localStorage.getItem("snapcast-settings")).toBe(savedSettings);

    FakeWebSocket.instances[1]!.close();
    vi.advanceTimersByTime(1000);
    expect(socketUrls().at(-1)).toBe(`wss://${address}/jsonrpc`);
  });

  it("continues trying the saved port when the site's WebSocket also fails", async () => {
    vi.useFakeTimers();
    const savedHost = "snap.example.test:1780";
    const savedUrl = `wss://${savedHost}/jsonrpc`;
    localStorage.setItem("snapcast-store", JSON.stringify({ host: savedHost }));
    mountPanel();
    const store = useSnapcastStore();
    store.connect();

    FakeWebSocket.instances[0]!.close();
    vi.advanceTimersByTime(1000);
    FakeWebSocket.instances[1]!.close();
    vi.advanceTimersByTime(2000);

    expect(socketUrls()).toEqual([savedUrl, "wss://snap.example.test/jsonrpc", savedUrl]);
    FakeWebSocket.instances[2]!.open();
    await nextTick();
    expect(store.isConnected).toBe(true);
    expect(store.host).toBe(savedHost);
    expect(JSON.parse(localStorage.getItem("snapcast-store")!)).toEqual({ host: savedHost });
  });

  it.each([
    ["snapcast.local", "snapcast.local:1780"],
    ["snap.example.test:8443", "snap.example.test:8443"],
    ["https://proxy.example.test/audio/", "proxy.example.test/audio"],
  ])("uses the expected port and path for %s", async (input, address) => {
    mountPanel();
    const host = panel.querySelector("input")!;
    host.value = input;
    host.dispatchEvent(new Event("input"));

    await submitHost();

    expect(socketUrls()).toEqual([`wss://${address}/jsonrpc`]);
  });
});
