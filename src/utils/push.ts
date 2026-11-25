import { callFunction } from "./pocketbase";

export type PushState = "unavailable" | "install" | "off" | "on" | "blocked";

const SIGN_OUT_WAIT_MS = 3000;

const isSupported = () =>
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

// An iPhone or iPad offers push only to the app added to the Home Screen.
const needsHomeScreen = () => {
  const appleTouch =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installed =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return appleTouch && !installed;
};

let keyRequest: Promise<string> | null = null;

// Empty when the backend has no keys.
export const getPushKey = () => {
  keyRequest ??= Promise.resolve()
    .then(() =>
      callFunction("/push/key", { method: "POST", requestKey: "push-key" })
    )
    .then((response: { key?: string }) => response.key ?? "")
    .catch(() => {
      keyRequest = null;
      return "";
    });
  return keyRequest;
};

const decodeKey = (key: string) => {
  const base64 = (key + "=".repeat((4 - (key.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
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

const save = (subscription: PushSubscription) =>
  callFunction("/push/subscribe", {
    method: "POST",
    body: subscription.toJSON(),
    requestKey: "push-subscribe"
  });

export const readPushState = async (key: string): Promise<PushState> => {
  if (!key) return "unavailable";
  if (!isSupported()) return needsHomeScreen() ? "install" : "unavailable";
  const worker = await registration();
  if (!worker) return "unavailable";
  if (Notification.permission === "denied") return "blocked";
  const subscription = await worker.pushManager.getSubscription();
  return subscription && Notification.permission === "granted" ? "on" : "off";
};

// Asks permission first, within the tap that called it, as Safari requires.
export const turnOnPush = async (key: string): Promise<PushState> => {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return permission === "denied" ? "blocked" : "off";
  }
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
  return "on";
};

// The phone's subscription goes first, so it lapses even if the backend is unreachable.
export const turnOffPush = async () => {
  const subscription = await currentSubscription();
  if (!subscription) return;
  const { endpoint } = subscription;
  await subscription.unsubscribe();
  await callFunction("/push/unsubscribe", {
    method: "POST",
    body: { endpoint },
    requestKey: "push-unsubscribe"
  });
};

// A subscription can change under the app; saving it again keeps it current.
export const resyncPush = async () => {
  const subscription = await currentSubscription();
  if (subscription) await save(subscription);
};

// So the next person on a shared phone does not get this account's maps.
export const releasePush = () =>
  Promise.race([
    turnOffPush().catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, SIGN_OUT_WAIT_MS))
  ]);
