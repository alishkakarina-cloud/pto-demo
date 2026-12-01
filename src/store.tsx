import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { INITIAL_ACTS, INITIAL_CERTS, INITIAL_ENTRIES, FIRST_ACT_NUMBER, WORKS, type Act, type Cert, type Entry } from './data';

type State = { entries: Entry[]; certs: Cert[]; acts: Act[] };
const KEY = 'pto-demo-v1';
const initial = (): State => ({ entries: INITIAL_ENTRIES, certs: INITIAL_CERTS, acts: INITIAL_ACTS });

type Ctx = State & {
  addEntry: (e: Omit<Entry, 'id'>) => void;
  addCert: (c: Omit<Cert, 'id'>) => void;
  addAct: (workId: string) => Act;
  reset: () => void;
  toast: string | null;
  notify: (t: string) => void;
  doneThisPeriod: (workId: string) => number;
  hasCert: (workId: string) => boolean;
  nextActNumber: number;
};

const C = createContext<Ctx>(null!);
const uid = () => Math.random().toString(36).slice(2, 9);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    return initial();
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)); }, [state]);

  const notify = (t: string) => {
    setToast(t);
    window.clearTimeout((notify as any)._t);
    (notify as any)._t = window.setTimeout(() => setToast(null), 3500);
  };

  const nextActNumber = FIRST_ACT_NUMBER + state.acts.length;

  const value: Ctx = {
    ...state,
    toast,
    notify,
    nextActNumber,
    addEntry: (e) => setState((s) => ({ ...s, entries: [...s.entries, { ...e, id: uid() }] })),
    addCert: (c) => setState((s) => ({ ...s, certs: [...s.certs, { ...c, id: uid() }] })),
    addAct: (workId) => {
      const covered = new Set(state.acts.flatMap((a) => a.entryIds));
      const entryIds = state.entries.filter((e) => e.workId === workId && !covered.has(e.id)).map((e) => e.id);
      const act: Act = { id: uid(), number: nextActNumber, workId, date: new Date().toISOString(), entryIds };
      setState((s) => ({ ...s, acts: [...s.acts, act] }));
      return act;
    },
    reset: () => { setState(initial()); notify('Демо сброшено к начальным данным'); },
    doneThisPeriod: (workId) => state.entries.filter((e) => e.workId === workId).reduce((a, e) => a + e.qty, 0),
    hasCert: (workId) => {
      const w = WORKS.find((x) => x.id === workId);
      if (!w?.material) return true;
      return state.certs.some((c) => c.workId === workId);
    },
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}

export const useStore = () => useContext(C);
