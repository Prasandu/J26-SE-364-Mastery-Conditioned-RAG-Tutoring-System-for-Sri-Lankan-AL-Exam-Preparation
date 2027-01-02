import { createContext, useContext, useState, type ReactNode } from 'react';
import { useStore } from 'zustand';
import type { LabAuth } from '../auth/labAuth';
import { selectEngineAdapter } from '../engine/select';
import { createSessionStore, type SessionStore, type SessionStoreState } from './sessionStore';

const StoreContext = createContext<SessionStore | null>(null);

export function StoreProvider({
  children,
  store,
  auth,
}: {
  children: ReactNode;
  store?: SessionStore;
  auth?: LabAuth;
}) {
  const [value] = useState(
    () => store ?? createSessionStore({ adapter: selectEngineAdapter(import.meta.env, auth) }),
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

/** The store itself, for code that subscribes outside rendering. */
export function useSessionStore(): SessionStore {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useSessionStore must be used inside <StoreProvider>');
  return store;
}

export function useSession<T>(selector: (s: SessionStoreState) => T): T {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useSession must be used inside <StoreProvider>');
  return useStore(store, selector);
}
