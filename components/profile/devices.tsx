'use client';

import { currentSubscription } from '@/components/notifications/browser';
import { handleBrowserRemoval } from '@/services/tracking/actions/notifications';
import { useEffect, useState, useTransition } from 'react';

type Device = { endpoint: string; name: string; added: string };

/** The browsers that receive this account's notifications. */
export default function Devices({ devices }: { devices: Device[] }) {
  const [current, setCurrent] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    currentSubscription()
      .then((subscription) => setCurrent(subscription?.endpoint))
      .catch((error) => console.error('Failed to recognise this browser', error));
  }, []);

  const turnOff = (endpoint: string) =>
    startTransition(async () => {
      try {
        await handleBrowserRemoval(endpoint);
        setFailed(false);
      } catch (error) {
        console.error('Failed to turn off notifications', error);
        setFailed(true);
      }
    });

  return (
    <section aria-labelledby="devices-heading">
      <h2 id="devices-heading">Your devices</h2>
      {devices.length === 0 ? (
        <p>No browser gets notifications yet. Turn them on from a donation you follow.</p>
      ) : (
        <ul>
          {devices.map(({ endpoint, name, added }) => (
            <li key={endpoint}>
              {name}
              {endpoint === current && ' (this browser)'}, added {added}{' '}
              <button
                type="button"
                disabled={pending}
                className="underline disabled:opacity-50"
                aria-label={`Turn off notifications on ${name}`}
                onClick={() => turnOff(endpoint)}
              >
                Turn off
              </button>
            </li>
          ))}
        </ul>
      )}
      {failed && <p role="alert">Notifications could not be turned off. Try again.</p>}
    </section>
  );
}
