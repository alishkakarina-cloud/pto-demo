import { useState } from 'react';
import { useStore, ROLES, type Role } from './store';
import { Intro, Dashboard, Bot, Journals, Certs, Acts, Requests, Prescriptions, Drawings, Registry, Smeta, KS } from './pages';
import { PROJECT, FOREMEN } from './data';
import { Tour } from './tour';

export type Page = 'intro' | 'dashboard' | 'bot' | 'journals' | 'requests' | 'certs' | 'acts' | 'registry' | 'drawings' | 'prescriptions' | 'smeta' | 'ks';

const NAV: { group: string; items: { id: Page; icon: string; label: string }[] }[] = [
  { group: '', items: [{ id: 'intro', icon: '💡', label: 'Как это работает' }, { id: 'dashboard', icon: '📊', label: 'Панель директора' }] },
  { group: 'Стройка', items: [
    { id: 'bot', icon: '📱', label: 'Бот прораба' },
    { id: 'journals', icon: '📒', label: 'Журналы работ' },
    { id: 'requests', icon: '🧾', label: 'Заявки на материалы' },
    { id: 'prescriptions', icon: '⚠️', label: 'Предписания' },
  ] },
  { group: 'Документы', items: [
    { id: 'certs', icon: '📄', label: 'Сертификаты' },
    { id: 'acts', icon: '✍️', label: 'Акты скрытых работ' },
    { id: 'registry', icon: '🗃', label: 'Реестр ИД' },
    { id: 'drawings', icon: '📐', label: 'Проектная документация' },
  ] },
  { group: 'Деньги', items: [
    { id: 'smeta', icon: '📈', label: 'Смета и объёмы' },
    { id: 'ks', icon: '💰', label: 'КС-2 / КС-3' },
  ] },
];

export default function App() {
  const [page, setPage] = useState<Page>('intro');
  const [tour, setTour] = useState<number | null>(null);
  const store = useStore();
  const { toast, reset, role, setRole, acts, requests, prescriptions, drawings } = store;

  const go = (p: Page) => { setPage(p); window.scrollTo(0, 0); };
  const startTour = () => { reset(true); setTour(0); };

  const counters: Partial<Record<Page, number>> = {
    acts: role === 'tech' ? acts.filter((a) => a.status === 'sent').length : acts.filter((a) => a.status === 'rejected').length,
    requests: requests.filter((r) => r.status === 'new').length,
    prescriptions: prescriptions.filter((p) => p.status === 'open').length,
    drawings: drawings.filter((d) => d.ack.length < FOREMEN.length).length,
  };

  return (
    <div className="app">
      <aside className="side no-print">
        <div className="logo">
          <div className="logo-mark">ПТО</div>
          <div>
            <div className="logo-title">Цифровой ПТО</div>
            <div className="logo-sub">демо-версия</div>
          </div>
        </div>
        <nav>
          {NAV.map((g) => (
            <div key={g.group} className="nav-group">
              {g.group && <div className="nav-gt">{g.group}</div>}
              {g.items.map((n) => (
                <button key={n.id} className={'nav' + (page === n.id ? ' active' : '')} onClick={() => go(n.id)}>
                  <span className="nav-ic">{n.icon}</span> <span className="nav-label">{n.label}</span>
                  {!!counters[n.id] && <span className="nav-count">{counters[n.id]}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <button className="tour-btn" onClick={startTour}>🎓 Обучение</button>
          <button className="link" onClick={() => { reset(); setTour(null); go('intro'); }}>↺ Сбросить демо</button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar no-print">
          <div className="tb-obj">🏗 <b>{PROJECT.short}</b><span className="muted"> · г. Бишкек</span></div>
          <div className="roles" data-tour="role-switch">
            <span className="muted">Вы вошли как:</span>
            {(Object.keys(ROLES) as Role[]).map((r) => (
              <button key={r} className={role === r ? 'on' : ''} onClick={() => { setRole(r); if (r === 'tech') go('acts'); if (r === 'director') go('dashboard'); }}>{ROLES[r]}</button>
            ))}
          </div>
        </header>

        {page === 'intro' && <Intro startTour={startTour} />}
        {page === 'dashboard' && <Dashboard go={go} />}
        {page === 'bot' && <Bot />}
        {page === 'journals' && <Journals />}
        {page === 'requests' && <Requests />}
        {page === 'certs' && <Certs />}
        {page === 'acts' && <Acts go={go} />}
        {page === 'registry' && <Registry />}
        {page === 'drawings' && <Drawings />}
        {page === 'prescriptions' && <Prescriptions />}
        {page === 'smeta' && <Smeta />}
        {page === 'ks' && <KS />}
      </main>

      {tour !== null && <Tour index={tour} setIndex={setTour} go={go} />}
      {toast && <div className="toast no-print">{toast}</div>}
    </div>
  );
}
