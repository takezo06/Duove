import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { primaryButton, secondaryButton, surface } from './Card';
import { useRelationship } from '../hooks/useShared';
import { dismissPushPrompt, enablePush, isSubscribed, pushPermission, pushPromptDismissed, pushSupport } from '../lib/push';

// An in-context ask for notifications. Shown only where permission has not been asked yet, the
// device is not subscribed and the person has not said "Not now". It never asks on its own: a tap on "Turn on" does.
export function PushPrompt({ context }: { context: 'letter-sent' | 'notifications' }) {
  const partnerName = useRelationship().data?.partner?.display_name || 'your partner';

  // Checked once on mount: support, permission and the dismissal don't change while the card is up
  const [eligible] = useState(
    () => pushSupport() === 'supported' && pushPermission() === 'default' && !pushPromptDismissed(),
  );
  // undefined until the device has been checked; true hides the card
  const [subscribed, setSubscribed] = useState<boolean | undefined>(undefined);
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eligible) return;
    let live = true;
    isSubscribed()
      .then((yes) => {
        if (live) setSubscribed(yes);
      })
      .catch(() => {
        // Can't tell whether this device is subscribed, so stay quiet
        if (live) setSubscribed(true);
      });
    return () => {
      live = false;
    };
  }, [eligible]);

  if (!eligible || subscribed !== false || dismissed) return null;

  const turnOn = async () => {
    setBusy(true);
    setError(null);
    try {
      await enablePush();
      setSubscribed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Notifications didn't turn on. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const notNow = () => {
    dismissPushPrompt();
    setDismissed(true);
  };

  const title =
    context === 'letter-sent'
      ? `Want to know when ${partnerName} writes back?`
      : `Want a heads-up when something from ${partnerName} lands?`;

  return (
    <section className={`${surface} p-5 md:p-6`}>
      <h2 className="text-lg font-semibold text-white leading-snug">{title}</h2>
      <p className="text-sm text-neutral-400 mt-1">
        Notifications say who did what, never what was written. You can change each one later in your Profile.
      </p>
      {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={turnOn} disabled={busy} className={primaryButton}>
          {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
          {busy ? 'Turning on...' : 'Turn on'}
        </button>
        <button type="button" onClick={notNow} disabled={busy} className={secondaryButton}>
          Not now
        </button>
      </div>
    </section>
  );
}
