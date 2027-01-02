import { useEffect } from 'react';
import { useSession } from '../store/StoreProvider';
import { useAdmin } from './AdminContext';

/** Sent when a practical has been added or changed on this page. */
export const PRACTICALS_CHANGED = 'vlab:practicals-changed';

/** Brings practicals added from PDFs into every student's library (read-only public route). */
export function LocalTeachingSync() {
  const { client } = useAdmin();
  const set = useSession((s) => s.setAuthoredTeaching);
  useEffect(() => {
    const load = client?.publishedPracticals;
    if (!load) return;
    let active = true;
    const reload = async () => {
      try {
        const found = await load();
        if (active) set(found);
      } catch {
        // Keep what is already shown; the 45 handbook practicals never depend on this request.
      }
    };
    void reload();
    window.addEventListener('focus', reload);
    window.addEventListener(PRACTICALS_CHANGED, reload);
    return () => {
      active = false;
      window.removeEventListener('focus', reload);
      window.removeEventListener(PRACTICALS_CHANGED, reload);
    };
  }, [client, set]);
  return null;
}
