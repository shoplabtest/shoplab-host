import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Flags = Record<string, boolean>;

export interface FlagsValue {
  flags: Flags;
  /** False until the first answer (or failure) of GET /flags. Readers that must not flicker wait for it. */
  ready: boolean;
}

/** Outside a provider there are no flags, so every reader uses its own default. */
const FlagsContext = createContext<FlagsValue>({ flags: {}, ready: true });

/** Reads the gateway's GET /flags once. If it cannot be reached the flags stay empty and readers use their defaults. */
export function FlagsProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<FlagsValue>({ flags: {}, ready: false });
  useEffect(() => {
    let current = true;
    fetch('/flags')
      .then((res) => (res.ok ? (res.json() as Promise<Flags>) : {}))
      .catch(() => ({}) as Flags)
      .then((flags) => current && setValue({ flags, ready: true }));
    return () => { current = false; };
  }, []);
  return <FlagsContext.Provider value={value}>{children}</FlagsContext.Provider>;
}

export const useFlags = () => useContext(FlagsContext);
