import { isAppleMobile, isInstalled } from "./install";
import { callFunction, getUser } from "./pocketbase";
import { safeStorage } from "./safeStorage";

export type PushState = "unavailable" | "install" | "off" | "on" | "blocked";
type ShownState = PushState | "checking";

// The account this device's subscription was saved for.
const OWNER_KEY = "mm-push-owner";

const isSupported = () =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

let keyRequest: Promise<string> | null = null;

// An iPhone or iPad offers push only to the app on the Home Screen.
export const needsHomeScreenForPush = () =>
  !isSupported() && isAppleMobile() && !isInstalled();

// Empty when the backend has no keys.
const getPushKey = () => {
  keyRequest ??= callFunction("/push/key", {
    method: "POST",
    requestKey: "push-key"
  })
    .then((response: { key?: string }) => response.key ?? "")
    .catch(() => {
      keyRequest = null;
      return "";
    });
  return keyRequest;
};

const decodeKey = (key: string) => {
  const base64 = key.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
};

const sameKey = (subscription: PushSubscription, key: string) => {
  const current = subscription.options?.applicationServerKey;
  if (!current) return true;
  const expected = decodeKey(key);
  const actual = new Uint8Array(current);
  return (
    actual.length === expected.length &&
    actual.every((byte, index) => byte === expected[index])
  );
};

const registration = () =>
  isSupported()
    ? navigator.serviceWorker.getRegistration()
    : Promise.resolve(undefined);

const currentSubscription = async () =>
  (await registration())?.pushManager.getSubscription() ?? null;

const save = async (subscription: PushSubscription) => {
  await callFunction("/push/subscribe", {
    method: "POST",
    body: subscription.toJSON(),
    requestKey: "push-subscribe"
  });
  safeStorage.set(OWNER_KEY, getUser("id") as string);
};

// Set at sign-in; the push state waits for it, so a new account never picks
// up a subscription that is about to be cancelled.
let earlierAccountReleased = Promise.resolve();

export const readPushState = async (): Promise<PushState> => {
  await earlierAccountReleased;
  const key = await getPushKey();
  if (!key) return "unavailable";
  if (!isSupported())
    return needsHomeScreenForPush() ? "install" : "unavailable";
  const worker = await registration();
  if (!worker) return "unavailable";
  if (Notification.permission === "denied") return "blocked";
  const subscription = await worker.pushManager.getSubscription();
  const isOn =
    subscription &&
    Notification.permission === "granted" &&
    sameKey(subscription, key) &&
    safeStorage.get(OWNER_KEY) === getUser("id");
  return isOn ? "on" : "off";
};

let resync: Promise<void> | null = null;

// A subscription can change under the app; saving it once a visit keeps it current.
const resyncPush = () => {
  resync ??= (async () => {
    const subscription = await currentSubscription();
    if (subscription) await save(subscription);
  })().catch(() => {
    resync = null;
  });
  return resync;
};

// One state for the device, shared by every card and switch that shows it.
let state: ShownState = "checking";
// Bumped by every change and every read, so only the newest one lands.
let version = 0;
const listeners = new Set<() => void>();

// Nothing is kept once the last card has gone: the next one reads afresh.
const show = <State extends ShownState>(next: State) => {
  if (listeners.size === 0) return next;
  version++;
  state = next;
  listeners.forEach((listener) => listener());
  return next;
};

export const refreshPushState = async () => {
  const read = ++version;
  const next = await readPushState().catch(() => "unavailable" as const);
  if (read !== version) return;
  show(next);
  if (next === "on") void resyncPush();
};

// Read again on return, as after allowing notifications in the settings.
const refreshWhenVisible = () => {
  if (document.visibilityState === "visible") void refreshPushState();
};

export const getPushState = () => state;

// The state is read when the first card mounts and forgotten when the last
// one goes, so the next account to sign in starts from a fresh read.
export const subscribePush = (listener: () => void) => {
  listeners.add(listener);
  if (listeners.size === 1) {
    document.addEventListener("visibilitychange", refreshWhenVisible);
    void refreshPushState();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    document.removeEventListener("visibilitychange", refreshWhenVisible);
    version++;
    state = "checking";
  };
};

// Asks permission first, within the tap that called it, as Safari requires.
export const turnOnPush = async (): Promise<PushState> => {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return show(permission === "denied" ? "blocked" : "off");
  }
  await earlierAccountReleased;
  const key = await getPushKey();
  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (subscription && !sameKey(subscription, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: decodeKey(key)
  });
  await save(subscription);
  return show("on");
};

// The phone's subscription goes first, so it lapses even if the backend is
// unreachable; the backend then forgets it at its next send.
export const turnOffPush = async () => {
  const subscription = await currentSubscription();
  if (!subscription) return;
  const { endpoint } = subscription;
  await subscription.unsubscribe();
  await callFunction("/push/unsubscribe", {
    method: "POST",
    body: { endpoint },
    requestKey: "push-unsubscribe"
  }).catch(() => {});
};

// A session that ended without signing out (an expired sign-in) leaves its
// subscription on the phone. When someone else signs in, cancelling it there
// stops the earlier account's maps reaching them; the backend forgets it at
// its next send.
export const releaseEarlierAccount = (userId: string) => {
  const owner = safeStorage.get(OWNER_KEY);
  if (!owner || owner === userId) return earlierAccountReleased;
  earlierAccountReleased = (async () => {
    await (await currentSubscription())?.unsubscribe();
    safeStorage.remove(OWNER_KEY);
  })().catch(() => {});
  return earlierAccountReleased;
};
