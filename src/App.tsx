import { useState } from 'react';
import { useStore } from './store';
import { Intro, Dashboard, Bot, Journal, Certs, Acts, KS } from './pages';
import { PROJECT } from './data';

export type Page = 'intro' | 'dashboard' | 'bot' | 'journal' | 'certs' | 'acts' | 'ks';

const NAV: { id: Page; icon: string; label: string }[] = [
  { id: 'intro', icon: '💡', label: 'Как это работает' },
  { id: 'bot', icon: '📱', label: 'Бот прораба' },
  { id: 'journal', icon: '📒', label: 'Журнал работ' },
  { id: 'certs', icon: '📄', label: 'Сертификаты' },
  { id: 'acts', icon: '✍️', label: 'Акты скрытых работ' },
  { id: 'ks', icon: '💰', label: 'КС-2 / КС-3' },
  { id: 'dashboard', icon: '📊', label: 'Панель руководителя' },
];

export const TOUR: { page: Page; title: string; text: string }[] = [
  { page: 'bot', title: 'Прораб отчитывается в Telegram', text: 'Нажмите на пример сообщения внизу телефона и отправьте его. Прорабу не нужно учить программы — он просто пишет боту.' },
  { page: 'journal', title: 'Запись появилась в журнале сама', text: 'Сообщение прораба уже в журнале работ: дата, вид работ, объём, оси, автор. Инженер ПТО ничего не перепечатывал.' },
  { page: 'certs', title: 'Сертификаты читает ИИ', text: 'Загрузите сертификат на гидроизоляцию — система сама прочитает материал, партию и ГОСТ и привяжет его к работе.' },
  { page: 'acts', title: 'Акт скрытых работ — в один клик', text: 'Выберите «Гидроизоляция» и нажмите «Сформировать акт». Все данные подставятся из журнала и сертификатов. Можно сразу распечатать.' },
  { page: 'ks', title: 'КС-2 и КС-3 посчитались сами', text: 'Объёмы из журнала умножены на цены сметы, добавлен НДС 12%. Готовые акты на оплату для заказчика.' },
  { page: 'dashboard', title: 'Руководитель видит всё', text: 'Готовность объекта, деньги, проблемы и последние события — на одном экране, с телефона или компьютера.' },
];

export default function App() {
  const [page, setPage] = useState<Page>('intro');
  const [tour, setTour] = useState<number | null>(null);
  const { toast, reset } = useStore();

  const go = (p: Page) => { setPage(p); window.scrollTo(0, 0); };
  const tourGo = (i: number | null) => {
    setTour(i);
    if (i !== null) go(TOUR[i].page);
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
          {NAV.map((n) => (
            <button key={n.id} className={'nav' + (page === n.id ? ' active' : '')} onClick={() => go(n.id)}>
              <span className="nav-ic">{n.icon}</span> <span className="nav-label">{n.label}</span>
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <div className="obj">🏗 {PROJECT.name}</div>
          <button className="link" onClick={() => { reset(); tourGo(null); go('intro'); }}>↺ Сбросить демо</button>
        </div>
      </aside>

      <main className="main">
        {tour !== null && (
          <div className="tour no-print">
            <div className="tour-step">Шаг {tour + 1} из {TOUR.length}</div>
            <div className="tour-body">
              <b>{TOUR[tour].title}</b>
              <span>{TOUR[tour].text}</span>
            </div>
            <div className="tour-btns">
              {tour > 0 && <button className="btn ghost" onClick={() => tourGo(tour - 1)}>← Назад</button>}
              {tour < TOUR.length - 1
                ? <button className="btn" onClick={() => tourGo(tour + 1)}>Дальше →</button>
                : <button className="btn" onClick={() => tourGo(null)}>Готово ✓</button>}
              <button className="x" title="Закрыть тур" onClick={() => setTour(null)}>✕</button>
            </div>
          </div>
        )}

        {page === 'intro' && <Intro startTour={() => tourGo(0)} />}
        {page === 'dashboard' && <Dashboard go={go} />}
        {page === 'bot' && <Bot />}
        {page === 'journal' && <Journal />}
        {page === 'certs' && <Certs />}
        {page === 'acts' && <Acts go={go} />}
        {page === 'ks' && <KS />}
      </main>

      {toast && <div className="toast no-print">{toast}</div>}
    </div>
  );
}
