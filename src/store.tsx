import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  INITIAL_ACTS, INITIAL_CERTS, INITIAL_DRAWINGS, INITIAL_ENTRIES, INITIAL_PRESCRIPTIONS, INITIAL_REQUESTS,
  FIRST_ACT_NUMBER, FOREMEN, WORKS,
  type Act, type ActStatus, type Cert, type Drawing, type Entry, type MatRequest, type Prescription, type ReqStatus,
} from './data';

export type Role = 'pto' | 'tech' | 'director';
export const ROLES: Record<Role, string> = { pto: 'Инженер ПТО', tech: 'Технадзор заказчика', director: 'Директор' };

type State = {
  entries: Entry[];
  certs: Cert[];
  acts: Act[];
  requests: MatRequest[];
  prescriptions: Prescription[];
  drawings: Drawing[];
  role: Role;
};

const KEY = 'pto-demo-v2';
const initial = (): State => ({
  entries: INITIAL_ENTRIES, certs: INITIAL_CERTS, acts: INITIAL_ACTS, requests: INITIAL_REQUESTS,
  prescriptions: INITIAL_PRESCRIPTIONS, drawings: INITIAL_DRAWINGS, role: 'pto',
});

type Ctx = State & {
  addEntry: (e: Omit<Entry, 'id'>) => string;
  updateLastEntry: (patch: Partial<Entry>) => void;
  addCert: (c: Omit<Cert, 'id'>) => void;
  addAct: (workId: string) => Act;
  setActStatus: (id: string, status: ActStatus, comment?: string) => void;
  addRequest: (r: Omit<MatRequest, 'id' | 'status'>) => void;
  setRequestStatus: (id: string, s: ReqStatus) => void;
  setPrescription: (id: string, s: Prescription['status']) => void;
  ackDrawing: (id: string, who?: string) => void;
  setRole: (r: Role) => void;
  reset: (silent?: boolean) => void;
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
      if (raw) return { ...initial(), ...JSON.parse(raw) };
    } catch { /* ignore */ }
    return initial();
  });
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<number>(0);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(state)); }, [state]);

  const notify = (t: string) => {
    setToast(t);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 3800);
  };

  const nextActNumber = FIRST_ACT_NUMBER + state.acts.length;

  const value: Ctx = {
    ...state,
    toast,
    notify,
    nextActNumber,
    addEntry: (e) => { const id = uid(); setState((s) => ({ ...s, entries: [...s.entries, { ...e, id }] })); return id; },
    updateLastEntry: (patch) => setState((s) => ({ ...s, entries: s.entries.map((e, i) => (i === s.entries.length - 1 ? { ...e, ...patch } : e)) })),
    addCert: (c) => setState((s) => ({ ...s, certs: [...s.certs, { ...c, id: uid() }] })),
    addAct: (workId) => {
      const covered = new Set(state.acts.flatMap((a) => a.entryIds));
      const entryIds = state.entries.filter((e) => e.workId === workId && !covered.has(e.id)).map((e) => e.id);
      const act: Act = { id: uid(), number: nextActNumber, workId, date: new Date().toISOString(), entryIds, status: 'draft' };
      setState((s) => ({ ...s, acts: [...s.acts, act] }));
      return act;
    },
    setActStatus: (id, status, comment) => setState((s) => ({
      ...s,
      acts: s.acts.map((a) => (a.id === id ? { ...a, status, comment, signedAt: status === 'signed' ? new Date().toISOString() : a.signedAt } : a)),
    })),
    addRequest: (r) => setState((s) => ({ ...s, requests: [...s.requests, { ...r, id: uid(), status: 'new' }] })),
    setRequestStatus: (id, st) => setState((s) => ({ ...s, requests: s.requests.map((r) => (r.id === id ? { ...r, status: st } : r)) })),
    setPrescription: (id, st) => setState((s) => ({ ...s, prescriptions: s.prescriptions.map((p) => (p.id === id ? { ...p, status: st } : p)) })),
    ackDrawing: (id, who) => setState((s) => ({
      ...s,
      drawings: s.drawings.map((d) => {
        if (d.id !== id) return d;
        const ack = [...new Set([...d.ack, ...(who ? [who] : FOREMEN)])];
        return { ...d, ack, status: ack.length >= FOREMEN.length ? 'В производство работ' : d.status };
      }),
    })),
    setRole: (role) => setState((s) => ({ ...s, role })),
    reset: (silent) => { setState(initial()); if (!silent) notify('Демо сброшено к начальным данным'); },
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
