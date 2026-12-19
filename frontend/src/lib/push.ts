import axios from 'axios';
import { supabase } from './supabase';

export type PushKind = 'letter' | 'craving_added' | 'craving_fulfilled' | 'qa_answered' | 'qa_revealed' | 'partner_joined';
export type PushPrefs = Record<PushKind, boolean>;
export type PushSupport = 'supported' | 'ios-needs-install' | 'unsupported';

export const PUSH_KINDS: PushKind[] = ['letter', 'craving_added', 'craving_fulfilled', 'qa_answered', 'qa_revealed', 'partner_joined'];

const backend = () => import.meta.env.VITE_BACKEND_URL;

// Stored in localStorage. This key is listed in pages/CookiePolicy.tsx.
const PROMPT_KEY = 'duove-push-prompt-dismissed';

// Re-sends the subscription once per page load, so the server row stays current.
let resynced = false;

export function pushSupport(): PushSupport {
  if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) return 'supported';
  const ua = navigator.userAgent;
  const isIos = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return isIos && !standalone ? 'ios-needs-install' : 'unsupported';
}

export function pushPermission(): NotificationPermission | 'unsupported' {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

async function authHeaders() {
  const token = (await supabase.auth.getSession()).data.session?.access_token;
  return { Authorization: `Bearer ${token}` };
}

// Service worker ready, but give up after 10s so the UI never spins forever.
function readyRegistration(): Promise<ServiceWorkerRegistration> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Duove is still getting ready. Try again in a moment.")), 10_000);
  });
  return Promise.race([navigator.serviceWorker.ready, timeout]).finally(() => clearTimeout(timer));
}

// Converts the base64url VAPID key into the bytes pushManager.subscribe expects.
function urlBase64ToUint8Array(base64: string) {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function saveSubscription(sub: PushSubscription) {
  const json = sub.toJSON();
  const keys = json.keys;
  if (!json.endpoint || !keys?.p256dh || !keys.auth) throw new Error("Couldn't read this device's push details. Try again.");
  await axios.post(`${backend()}/push/subscribe`, { endpoint: json.endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } }, { headers: await authHeaders() });
}

export async function isSubscribed(): Promise<boolean> {
  if (pushSupport() !== 'supported' || pushPermission() !== 'granted') return false;
  const reg = await readyRegistration();
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return false;
  if (!resynced) {
    resynced = true;
    saveSubscription(sub).catch(() => {});
  }
  return true;
}

// The public VAPID key comes from the backend (the same secret the sender signs with), so it can't drift from
// it or go missing from a build. VITE_VAPID_PUBLIC_KEY, when a build has it, saves that request.
async function vapidKey(): Promise<string | null> {
  const built = import.meta.env.VITE_VAPID_PUBLIC_KEY;
  if (built) return built;
  try {
    const res = await axios.get<{ publicKey?: string }>(`${backend()}/push/key`, { headers: await authHeaders() });
    return res.data.publicKey || null;
  } catch {
    return null;
  }
}

// Must be called from a tap: the browser only shows the permission prompt for a user gesture.
export async function enablePush(): Promise<void> {
  if (pushSupport() !== 'supported') throw new Error("This browser can't receive notifications.");
  // Ask first, before any network wait: Safari only shows the prompt straight after the tap
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error("Notifications are blocked for Duove. Allow them in your browser's site settings.");

  const key = await vapidKey();
  if (!key) throw new Error("Notifications aren't set up yet. Try again later.");

  const reg = await readyRegistration();
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) }));

  try {
    await saveSubscription(sub);
  } catch {
    throw new Error("Couldn't turn on notifications. Check your connection and try again.");
  }
}

// getRegistration, not ready: with no service worker (dev server) ready never settles, and sign-out waits on this
export async function disablePush(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  try {
    await axios.post(`${backend()}/push/unsubscribe`, { endpoint: sub.endpoint }, { headers: await authHeaders() });
  } catch {
    // the device should still stop receiving pushes even if the server call fails
  }
  await sub.unsubscribe();
}

// Before signing out: a shared laptop shouldn't keep getting the last person's notifications.
// Never blocks sign-out for more than 3s, and never fails it.
export async function forgetPushOnSignOut(): Promise<void> {
  await Promise.race([disablePush().catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
}

export async function getPushPrefs(): Promise<PushPrefs> {
  const res = await axios.get<PushPrefs>(`${backend()}/push/prefs`, { headers: await authHeaders() });
  return res.data;
}

export async function savePushPrefs(p: Partial<PushPrefs>): Promise<PushPrefs> {
  const res = await axios.put<PushPrefs>(`${backend()}/push/prefs`, p, { headers: await authHeaders() });
  return res.data;
}

export function pushPromptDismissed(): boolean {
  try {
    return localStorage.getItem(PROMPT_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissPushPrompt(): void {
  try {
    localStorage.setItem(PROMPT_KEY, '1');
  } catch {
    // storage blocked: the prompt may show again, which is harmless
  }
}
