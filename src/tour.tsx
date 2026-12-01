// Интерактивное обучение: подсвечивает нужную кнопку и ждёт, пока человек её нажмёт.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useStore, type Role } from './store';
import type { Page } from './App';

type Ctx = ReturnType<typeof useStore>;
type Snap = { entries: number; requests: number; reqNew: number; certs: number; acts: number };
const snap = (c: Ctx): Snap => ({ entries: c.entries.length, requests: c.requests.length, reqNew: c.requests.filter((r) => r.status === 'new').length, certs: c.certs.length, acts: c.acts.length });
const q = (t: string) => document.querySelector(`[data-tour="${t}"]`);

export type Step = {
  page?: Page;
  target?: string;
  role?: Role;
  chapter: string;
  title: string;
  text: string;
  todo?: string; // что нажать
  done?: (c: Ctx, base: Snap) => boolean;
};

export const STEPS: Step[] = [
  { page: 'intro', chapter: 'Знакомство', title: 'Добро пожаловать в «Цифровой ПТО»', text: 'За 5 минут вы пройдёте весь путь документа на стройке: от сообщения прораба до подписанного акта и КС-2. Вы — инженер ПТО. Я буду подсвечивать, куда нажать, и сам переходить дальше, когда вы сделаете действие.' },

  { page: 'bot', role: 'pto', chapter: '1. Прораб', target: 'phone', title: 'Это Telegram прораба', text: 'Прорабы ничего не устанавливают и не учат — они пишут боту в Telegram, как в обычный чат. Сейчас вы — прораб Айбек.' },
  { page: 'bot', chapter: '1. Прораб', target: 'bot-ex-volume', title: 'Прораб сообщает объём', text: 'Айбек закончил гидроизоляцию плиты. Нажмите на его сообщение — оно уйдёт боту.', todo: 'Нажмите на подсвеченное сообщение', done: () => !!q('bot-confirm') },
  { page: 'bot', chapter: '1. Прораб', target: 'bot-confirm', title: 'Бот понял сообщение', text: 'Из обычной фразы бот вытащил вид работ по смете, объём, единицы и оси. Прораб только подтверждает.', todo: 'Нажмите «Да, записать»', done: (c, b) => c.entries.length > b.entries },
  { page: 'bot', chapter: '1. Прораб', target: 'bot-voice', title: 'Некогда печатать — голосовое', text: 'На объекте руки заняты. Прораб может просто наговорить — бот расшифрует.', todo: 'Нажмите на микрофон 🎤', done: () => !!q('bot-confirm') },
  { page: 'bot', chapter: '1. Прораб', target: 'bot-confirm', title: 'Голос → запись в журнал', text: 'Бот расшифровал «четыре тонны, оси шестнадцать — двадцать» в цифры.', todo: 'Подтвердите запись', done: (c, b) => c.entries.length > b.entries },
  { page: 'bot', chapter: '1. Прораб', target: 'bot-ex-request', title: 'Заявка на материал', text: 'Через того же бота прораб заказывает материалы. Больше никаких «я же звонил вчера».', todo: 'Нажмите на сообщение с заявкой', done: () => !!q('bot-req-confirm') },
  { page: 'bot', chapter: '1. Прораб', target: 'bot-req-confirm', title: 'Бот собрал заявку', text: 'Материал, количество и срок — всё разобрано.', todo: 'Отправьте заявку в ПТО', done: (c, b) => c.requests.length > b.requests },

  { page: 'journals', chapter: '2. Журналы', target: 'journal-table', title: 'Общий журнал заполнился сам', text: 'Обе записи прораба уже в разделе 3 общего журнала работ: дата, работы, оси, объём, температура воздуха, кто выполнил. Инженер ПТО ничего не перепечатывал. Рядом — журнал бетонных работ и входного контроля.' },
  { page: 'journals', chapter: '2. Журналы', target: 'journal-excel', title: 'Выгрузка в Excel', text: 'Любой журнал выгружается настоящим файлом Excel — для печати и сдачи заказчику. Можете нажать и открыть.' },
  { page: 'requests', chapter: '2. Журналы', target: 'req-approve', title: 'Заявка прораба у ПТО', text: 'Заявка пришла в колонку «Новые». ПТО сверяет её со сметой и согласует — прорабу сразу приходит уведомление в Telegram.', todo: 'Нажмите «Согласовать»', done: (c, b) => c.requests.filter((r) => r.status === 'new').length < b.reqNew },

  { page: 'certs', chapter: '3. Документы', target: 'cert-sample', title: 'Сертификат читает ИИ', text: 'Поставщик привёз гидроизоляцию с сертификатом. Обычно его ищут по почте и папкам. Здесь — загружаете фото или PDF.', todo: 'Нажмите на файл сертификата', done: () => !!q('cert-save') },
  { page: 'certs', chapter: '3. Документы', target: 'cert-save', title: 'ИИ всё прочитал сам', text: 'Материал, производитель, партия, ГОСТ — найдены, проверены и привязаны к работе «Гидроизоляция». Поставка попадёт в журнал входного контроля.', todo: 'Сохраните в архив', done: (c, b) => c.certs.length > b.certs },
  { page: 'acts', chapter: '3. Документы', target: 'act-create', title: 'Акт скрытых работ — в один клик', text: 'Система проверила комплектность: записи журнала есть, сертификат есть, чертёж актуальный. Раньше на акт уходило 30–40 минут.', todo: 'Нажмите «Сформировать акт»', done: (c, b) => c.acts.length > b.acts },
  { page: 'acts', chapter: '3. Документы', target: 'act-doc', title: 'Готовый акт', text: 'Объект, стороны с реквизитами, комиссия с приказами, объём и оси из журнала, чертёж с номером изменения, сертификат с партией, исполнительная схема, даты, нормы — всё подставилось само. Ни одной ручной ошибки.' },
  { page: 'acts', chapter: '3. Документы', target: 'act-word', title: 'Скачать в Word', text: 'Акт выгружается в настоящий документ Word — его можно поправить и распечатать. Можете нажать и открыть.' },
  { page: 'acts', chapter: '3. Документы', target: 'act-send', title: 'На подпись технадзору — онлайн', text: 'Не нужно печатать и везти. Технадзор заказчика получает акт в своём кабинете.', todo: 'Нажмите «Отправить на подпись»', done: (c) => c.acts.some((a) => a.status === 'sent') },

  { page: 'acts', chapter: '4. Технадзор', target: 'role-switch', title: 'Теперь вы — технадзор заказчика', text: 'У каждого участника свой вход. Посмотрим глазами технадзора.', todo: 'Выберите роль «Технадзор»', done: (c) => c.role === 'tech' },
  { page: 'acts', chapter: '4. Технадзор', target: 'act-sign', title: 'Технадзор проверяет и подписывает', text: 'Он видит акт, может вернуть его с замечанием — подрядчику сразу придёт уведомление. Или подписать.', todo: 'Нажмите «Подписать»', done: (c) => c.acts.some((a) => a.status === 'signed') },

  { page: 'dashboard', chapter: '5. Директор', target: 'role-switch', title: 'А теперь вы — директор', text: 'Директору не нужно звонить в ПТО и прорабам, чтобы узнать, как дела.', todo: 'Выберите роль «Директор»', done: (c) => c.role === 'director' },
  { page: 'dashboard', chapter: '5. Директор', target: 'dash-alerts', title: 'Что требует внимания', text: 'Предписания технадзора со сроками, изменение чертежа, с которым не все прорабы ознакомились, акты без подписи, новые заявки — всё на одном экране. Нажатие ведёт прямо к проблеме.' },
  { page: 'dashboard', chapter: '5. Директор', target: 'dash-kpis', title: 'Деньги и готовность', text: 'Готовность объекта, сумма к оплате за период, подписанные акты и сэкономленное время ПТО.' },

  { page: 'ks', chapter: '6. Деньги', target: 'ks-excel', title: 'КС-2 и КС-3 — сами', text: 'Объёмы из журнала × цены сметы, НДС 12% и налог с продаж. Готовые документы на оплату заказчику — в Excel. Можете скачать.' },
  { page: 'registry', role: 'pto', chapter: 'Финал', title: 'Готово! Вы прошли весь путь', text: 'Сообщение прораба → журнал → сертификат → акт → подпись технадзора → КС-2 → отчёт директору. Без перепечатки и звонков. Остальные разделы — реестр ИД, чертежи, предписания, смета — откройте в меню слева.' },
];

type Rect = { top: number; left: number; width: number; height: number };

export function Tour({ index, setIndex, go }: { index: number; setIndex: (i: number | null) => void; go: (p: Page) => void }) {
  const ctx = useStore();
  const step = STEPS[index];
  const base = useRef<Snap>(snap(ctx));
  const [rect, setRect] = useState<Rect | null>(null);
  const [ok, setOk] = useState(false);
  const scrolled = useRef(false);
  const card = useRef<HTMLDivElement>(null);
  const [cardH, setCardH] = useState(220);

  useEffect(() => {
    base.current = snap(ctx);
    setOk(false);
    scrolled.current = false;
    if (step.page) go(step.page);
    if (step.role && ctx.role !== step.role) ctx.setRole(step.role);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // следим за целью
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (step.target) {
        const el = q(step.target) as HTMLElement | null;
        if (el) {
          if (!scrolled.current) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); scrolled.current = true; }
          const r = el.getBoundingClientRect();
          setRect((p) => (p && p.top === r.top && p.left === r.left && p.width === r.width && p.height === r.height ? p : { top: r.top, left: r.left, width: r.width, height: r.height }));
        } else setRect(null);
      } else setRect(null);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [step]);

  // проверяем выполнение
  useEffect(() => {
    if (!step.done || ok) return;
    const id = setInterval(() => {
      if (step.done!(ctx, base.current)) setOk(true);
    }, 200);
    return () => clearInterval(id);
  }, [step, ctx, ok]);

  useEffect(() => {
    if (!ok) return;
    const t = setTimeout(() => setIndex(index + 1 < STEPS.length ? index + 1 : null), 900);
    return () => clearTimeout(t);
  }, [ok, index, setIndex]);

  useLayoutEffect(() => { if (card.current) setCardH(card.current.offsetHeight); });

  const last = index === STEPS.length - 1;
  const mobile = window.innerWidth < 700;
  const pad = 8;
  let style: React.CSSProperties = {};
  if (rect && !mobile) {
    const w = 360;
    const below = rect.top + rect.height + pad + 14;
    const fitsBelow = below + cardH < window.innerHeight - 10;
    const fitsAbove = rect.top - pad - 14 - cardH > 10;
    let left = Math.min(Math.max(12, rect.left + rect.width / 2 - w / 2), window.innerWidth - w - 12);
    let top = fitsBelow ? below : fitsAbove ? rect.top - pad - 14 - cardH : Math.max(12, window.innerHeight - cardH - 16);
    if (!fitsBelow && !fitsAbove) {
      // цель большая — ставим карточку сбоку
      if (rect.left + rect.width + w + 30 < window.innerWidth) left = rect.left + rect.width + 20;
      else if (rect.left - w - 20 > 0) left = rect.left - w - 20;
      top = Math.min(Math.max(12, rect.top), window.innerHeight - cardH - 16);
    }
    style = { top, left, width: w };
  }
  const centered = !step.target || (!rect && !mobile);

  return (
    <div className="tour-layer no-print">
      {rect ? (
        <div className={'tour-hole' + (step.todo && !ok ? ' pulse' : '')} style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />
      ) : (
        <div className="tour-dim" />
      )}
      <div ref={card} className={'tour-card' + (centered ? ' center' : '') + (mobile ? ' sheet' + (rect && rect.top + rect.height / 2 > window.innerHeight / 2 ? ' top' : '') : '')} style={centered || mobile ? undefined : style}>
        <div className="tc-top">
          <span className="tc-chapter">{step.chapter}</span>
          <span className="tc-count">{index + 1} / {STEPS.length}</span>
          <button className="x" title="Закрыть обучение" onClick={() => setIndex(null)}>✕</button>
        </div>
        <div className="tc-progress"><i style={{ width: ((index + 1) / STEPS.length) * 100 + '%' }} /></div>
        <h3>{step.title}</h3>
        <p>{step.text}</p>
        {step.todo && (
          ok ? <div className="tc-ok">✓ Отлично!</div> : <div className="tc-todo">👉 {step.todo}</div>
        )}
        <div className="tc-btns">
          {index > 0 && <button className="btn ghost small" onClick={() => setIndex(index - 1)}>← Назад</button>}
          <span style={{ flex: 1 }} />
          {last ? (
            <button className="btn small" onClick={() => setIndex(null)}>Завершить ✓</button>
          ) : step.todo && !ok ? (
            <button className="link-btn" onClick={() => setIndex(index + 1)}>Пропустить</button>
          ) : (
            <button className="btn small" onClick={() => setIndex(index + 1)}>{index === 0 ? 'Начать →' : 'Дальше →'}</button>
          )}
        </div>
      </div>
    </div>
  );
}
