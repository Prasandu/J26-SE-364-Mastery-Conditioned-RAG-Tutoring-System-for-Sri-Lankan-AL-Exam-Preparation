import { useEffect } from 'react';
import type { LabAuth } from '../auth/labAuth';
import { forgetPractice, keepPractice, restorePractice } from './practiceStorage';
import { useSessionStore } from './StoreProvider';

/** Mounted only once the sign-in state is known, so work is never shown to another student. */
export function PracticeKeeper({ auth }: { auth: LabAuth }) {
  const store = useSessionStore();
  useEffect(() => {
    const storage = window.sessionStorage;
    const state = auth.getState();
    const user = state.status === 'signed_in' ? state.userId : '';
    restorePractice(store, storage, user);
    const stop = keepPractice(store, storage, user);
    return () => {
      stop();
      if (auth.getState().status === 'signed_out') forgetPractice(storage);
    };
  }, [auth, store]);
  return null;
}
