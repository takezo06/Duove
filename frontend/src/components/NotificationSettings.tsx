import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Badge, BadgeBar, secondaryButton, toggleRow, toggleRowOff, toggleRowOn } from './Card';
import {
  disablePush,
  enablePush,
  getPushPrefs,
  isSubscribed,
  pushPermission,
  pushSupport,
  savePushPrefs,
  type PushKind,
  type PushPrefs,
} from '../lib/push';

// Per-event switches, in the order people meet them
const EVENTS: { kind: PushKind; label: string }[] = [
  { kind: 'letter', label: 'Letters' },
  { kind: 'craving_added', label: 'New cravings' },
  { kind: 'craving_fulfilled', label: 'Cravings fulfilled' },
  { kind: 'qa_answered', label: "Partner answered today's question" },
  { kind: 'qa_revealed', label: 'Answers revealed' },
  { kind: 'partner_joined', label: 'Partner joined' },
];

// A row switch: the same toggleRow pattern as the cookie settings and the contraception share toggle.
// The state is also written as a Badge, so it never rests on colour alone.
function SwitchRow({ label, on, disabled, busy, onToggle }: {
  label: string;
  on: boolean | undefined;
  disabled: boolean;
  busy: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on === true}
      disabled={disabled}
      onClick={onToggle}
      className={`${toggleRow} ${on ? toggleRowOn : toggleRowOff} flex items-center justify-between gap-3 disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      <span className={`font-semibold text-white transition ${on ? '' : 'group-hover:text-rose-400'}`}>{label}</span>
      <span className="flex items-center gap-2 shrink-0">
        {busy && <Loader2 className="w-4 h-4 text-neutral-400 animate-spin" aria-hidden />}
        {on === undefined ? <BadgeBar /> : <Badge tone="neutral">{on ? 'On' : 'Off'}</Badge>}
      </span>
    </button>
  );
}

export function NotificationSettings() {
  const support = pushSupport();
  const [permission, setPermission] = useState(pushPermission);
  const [on, setOn] = useState<boolean | undefined>(undefined);
  const [prefs, setPrefs] = useState<PushPrefs | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prefError, setPrefError] = useState<string | null>(null);

  useEffect(() => {
    if (support !== 'supported') return;
    let live = true;
    Promise.all([isSubscribed(), getPushPrefs()])
      .then(([subscribed, saved]) => {
        if (!live) return;
        setLoadFailed(false);
        setOn(subscribed);
        setPrefs(saved);
      })
      .catch(() => {
        if (live) setLoadFailed(true);
      });
    return () => {
      live = false;
    };
  }, [support, attempt]);

  if (support === 'unsupported' || permission === 'unsupported') {
    return <p className="mt-4 text-neutral-200">This browser can't show notifications.</p>;
  }
  if (support === 'ios-needs-install') {
    return (
      <p className="mt-4 text-neutral-200">
        To get notifications on iPhone, add Duove to your Home Screen: tap Share, then Add to Home Screen, then open Duove from there.
      </p>
    );
  }
  if (permission === 'denied') {
    return (
      <p className="mt-4 text-neutral-200">
        Notifications are blocked for Duove in this browser. To allow them, open this site's settings (the icon beside the address bar), set
        Notifications to Allow, then come back and turn them on here.
      </p>
    );
  }

  const toggleDevice = async () => {
    if (on === undefined || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (on) await disablePush();
      else await enablePush();
      setOn(!on);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Notifications didn't change. Try again.");
    } finally {
      setBusy(false);
      setPermission(pushPermission());
    }
  };

  const togglePref = async (kind: PushKind) => {
    if (!prefs) return;
    const next = !prefs[kind];
    setPrefs({ ...prefs, [kind]: next });
    setPrefError(null);
    try {
      await savePushPrefs({ [kind]: next });
    } catch {
      setPrefs((p) => (p ? { ...p, [kind]: !next } : p));
      setPrefError("That setting didn't save. Try again.");
    }
  };

  return (
    <div className="mt-4 space-y-3">
      <SwitchRow
        label="Notifications on this device"
        on={on}
        disabled={on === undefined || busy}
        busy={busy}
        onToggle={toggleDevice}
      />
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}

      {loadFailed && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-rose-300">Your notification settings didn't load. Try again.</p>
          <button type="button" onClick={() => setAttempt((a) => a + 1)} className={secondaryButton}>
            Try again
          </button>
        </div>
      )}

      {on && prefs && (
        <>
          <ul className="space-y-2">
            {EVENTS.map(({ kind, label }) => (
              <li key={kind}>
                <SwitchRow label={label} on={prefs[kind]} disabled={false} busy={false} onToggle={() => togglePref(kind)} />
              </li>
            ))}
          </ul>
          {prefError && <p role="alert" className="text-sm text-rose-300">{prefError}</p>}
          <p className="text-sm text-neutral-400">Notifications never show what was written, only who did what.</p>
        </>
      )}
    </div>
  );
}
