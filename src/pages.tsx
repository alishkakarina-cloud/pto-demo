import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from './store';
import { FOREMEN, NDS, PROJECT, SAMPLE_FILES, WORKS, dateRu, fmt, som, type Act, type Cert, type Work } from './data';
import type { Page } from './App';

const work = (id: string) => WORKS.find((w) => w.id === id)!;

/* ───────────── Как это работает ───────────── */
export function Intro({ startTour }: { startTour: () => void }) {
  return (
    <div className="page">
      <section className="hero">
        <div className="hero-tag">Автоматизация производственно-технического отдела</div>
        <h1>Прораб пишет в Telegram —<br />документы ПТО собираются сами</h1>
        <p className="lead">
          Журнал работ, акты скрытых работ, КС-2 и КС-3, архив сертификатов и отчёт для руководителя.
          Данные вводятся <b>один раз</b> и попадают во все документы без перепечатки.
        </p>
        <div className="hero-btns">
          <button className="btn big" onClick={startTour}>▶ Пройти демо за 3 минуты</button>
        </div>
      </section>

      <h2>Как это работает</h2>
      <div className="flow">
        {[
          ['📱', 'Прораб', 'В конце дня пишет боту: «уложили 6 т арматуры в осях 1–4» и прикладывает фото'],
          ['🗂', 'Система', 'ИИ понимает сообщение и записывает в журнал работ. Сертификаты читает сам'],
          ['📄', 'Документы', 'Акты скрытых работ, КС-2, КС-3 собираются по шаблонам в один клик'],
          ['📊', 'Руководитель', 'Видит готовность, деньги и проблемы по каждому объекту'],
        ].map(([ic, t, s], i) => (
          <div className="flow-item" key={i}>
            <div className="flow-ic">{ic}</div>
            <div className="flow-t">{t}</div>
            <div className="flow-s">{s}</div>
          </div>
        ))}
      </div>

      <h2>Было → стало</h2>
      <div className="card">
        <table className="tbl compare">
          <thead><tr><th>Задача</th><th>Сейчас (Word и Excel)</th><th>С системой</th></tr></thead>
          <tbody>
            <tr><td>Собрать объёмы у прорабов</td><td className="bad">Звонки, WhatsApp, бумажки — 1 час в день</td><td className="good">Прорабы пишут боту — 0 минут</td></tr>
            <tr><td>Акт скрытых работ</td><td className="bad">30–40 минут на один акт, ошибки при копировании</td><td className="good">1 клик, данные подставляются сами</td></tr>
            <tr><td>Найти сертификат к акту</td><td className="bad">Поиск по папкам и почте</td><td className="good">ИИ прочитал и привязал к работе</td></tr>
            <tr><td>КС-2 и КС-3 в конце месяца</td><td className="bad">1–2 дня сверки объёмов и цен</td><td className="good">Считаются автоматически из журнала и сметы</td></tr>
            <tr><td>Отчёт директору</td><td className="bad">Собирать вручную по запросу</td><td className="good">Панель онлайн 24/7</td></tr>
          </tbody>
        </table>
      </div>

      <div className="note">
        Демо собрано на условном объекте в Бишкеке. Все компании и люди вымышлены. Формы документов
        настраиваются под шаблоны вашей компании и требования заказчика; суммы в сомах, НДС 12%.
      </div>
    </div>
  );
}

/* ───────────── Бот прораба ───────────── */
type Msg = { from: 'bot' | 'me'; text: string; confirm?: Draft };
type Draft = { workId: string; qty: number; axes: string };

const EXAMPLES = [
  'Сделали гидроизоляцию плиты 140 м2 в осях 12-16',
  'Уложили 6,2 т арматуры плиты оси 12-16',
  'Залили 85 кубов плиты в осях 8-12',
];

function parse(text: string): Partial<Draft> {
  const t = text.toLowerCase();
  let workId: string | undefined;
  if (/гидроизол/.test(t)) workId = 'hydro';
  else if (/арматур|армир|вязал/.test(t)) workId = 'rebar';
  else if (/подготовк/.test(t)) workId = 'prep';
  else if (/грунт|котлован|экскав/.test(t)) workId = 'earth';
  else if (/газоблок|кладк/.test(t)) workId = 'masonry';
  else if (/колонн/.test(t)) workId = 'columns';
  else if (/перекрыт/.test(t)) workId = 'floors';
  else if (/плит|залил|бетон|куб/.test(t)) workId = 'slab';
  const num = t.match(/(\d+(?:[.,]\d+)?)/);
  const qty = num ? parseFloat(num[1].replace(',', '.')) : undefined;
  const ax = t.match(/ос(?:ях|и|ь)\s*([а-яa-z0-9]+\s*[-–]\s*[а-яa-z0-9]+)/i);
  const axes = ax ? ax[1].replace(/\s*[-–]\s*/, '–').toUpperCase() + ' / А–В' : '';
  return { workId, qty, axes };
}

export function Bot() {
  const { addEntry, notify } = useStore();
  const [foreman, setForeman] = useState(FOREMEN[0]);
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: 'bot', text: `Здравствуйте! Я бот ПТО объекта «Ала-Тоо Резиденс».\nНапишите, что сделали сегодня — обычными словами, как в WhatsApp. Например: «уложили 6 т арматуры в осях 12–16».` },
  ]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState<Partial<Draft> | null>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const c = chatRef.current; if (c) c.scrollTo({ top: c.scrollHeight, behavior: 'smooth' }); }, [msgs, pending]);

  const say = (m: Msg[]) => setMsgs((x) => [...x, ...m]);

  const askConfirm = (d: Draft) => {
    const w = work(d.workId);
    say([{ from: 'bot', text: `Понял так:\n• ${w.name}\n• Объём: ${fmt(d.qty, d.qty % 1 ? 1 : 0)} ${w.unit}\n• Оси: ${d.axes || 'не указаны'}\nВсё верно?`, confirm: d }]);
  };

  const send = (text = input) => {
    if (!text.trim()) return;
    setInput('');
    const me: Msg = { from: 'me', text };
    const p = parse(text);
    if (pending?.workId && !pending.qty && p.qty) {
      setMsgs((x) => [...x, me]);
      setPending(null);
      setTimeout(() => askConfirm({ workId: pending.workId!, qty: p.qty!, axes: p.axes || pending.axes || '' }), 500);
      return;
    }
    setMsgs((x) => [...x, me]);
    setTimeout(() => {
      if (!p.workId) {
        setPending({ qty: p.qty, axes: p.axes });
        say([{ from: 'bot', text: 'Не понял, какой вид работ. Выберите кнопкой ниже 👇' }]);
      } else if (!p.qty) {
        setPending({ workId: p.workId, axes: p.axes });
        say([{ from: 'bot', text: `${work(p.workId).name}. Сколько сделали? Напишите число (${work(p.workId).unit}).` }]);
      } else {
        setPending(null);
        askConfirm(p as Draft);
      }
    }, 500);
  };

  const pickWork = (w: Work) => {
    const p = pending || {};
    say([{ from: 'me', text: w.name }]);
    if (p.qty) { setPending(null); setTimeout(() => askConfirm({ workId: w.id, qty: p.qty!, axes: p.axes || '' }), 400); }
    else { setPending({ ...p, workId: w.id }); setTimeout(() => say([{ from: 'bot', text: `Сколько сделали? Напишите число (${w.unit}).` }]), 400); }
  };

  const confirm = (d: Draft, ok: boolean) => {
    setMsgs((x) => x.map((m) => (m.confirm === d ? { ...m, confirm: undefined } : m)));
    if (!ok) { say([{ from: 'me', text: '✏️ Исправить' }, { from: 'bot', text: 'Хорошо, напишите заново.' }]); return; }
    addEntry({ date: new Date().toISOString(), workId: d.workId, qty: d.qty, axes: d.axes || '—', author: foreman, source: 'bot', photos: 0 });
    say([{ from: 'me', text: '✅ Да, записать' }]);
    setTimeout(() => {
      say([{ from: 'bot', text: '✅ Записал в журнал работ. Инженер ПТО уже видит запись.\n📷 Пришлите 2–3 фото — они пойдут в исполнительную документацию.' }]);
      notify('🔔 ПТО: новая запись в журнале от ' + foreman);
    }, 500);
  };

  return (
    <div className="page">
      <h1 className="title">Бот прораба в Telegram</h1>
      <p className="sub">Так выглядит отчёт прораба. Ему не нужно учить программы — он пишет как в мессенджере, а бот сам раскладывает всё по полочкам.</p>
      <div className="bot-wrap">
        <div className="phone">
          <div className="phone-top">
            <div className="ava">🤖</div>
            <div><b>ПТО · Ала-Тоо Резиденс</b><div className="online">бот</div></div>
          </div>
          <div className="chat" ref={chatRef}>
            {msgs.map((m, i) => (
              <div key={i} className={'bubble ' + m.from}>
                {m.text}
                {m.confirm && (
                  <div className="kb">
                    <button onClick={() => confirm(m.confirm!, true)}>✅ Да, записать</button>
                    <button onClick={() => confirm(m.confirm!, false)}>✏️ Исправить</button>
                  </div>
                )}
              </div>
            ))}
            {pending && !pending.workId && (
              <div className="kb wide">
                {WORKS.map((w) => <button key={w.id} onClick={() => pickWork(w)}>{w.name}</button>)}
              </div>
            )}
          </div>
          <div className="examples">
            {EXAMPLES.map((e) => <button key={e} onClick={() => send(e)}>{e}</button>)}
          </div>
          <form className="chat-in" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <button type="button" className="clip" title="Фото" onClick={() => { say([{ from: 'me', text: '📷 Фото (3 шт.)' }]); setTimeout(() => say([{ from: 'bot', text: '📷 Фото получены и привязаны к последней записи.' }]), 400); }}>📎</button>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Сообщение…" />
            <button className="sendb" type="submit">➤</button>
          </form>
        </div>
        <div className="bot-side">
          <div className="card">
            <h3>От чьего имени пишем</h3>
            <div className="chips">
              {FOREMEN.map((f) => <button key={f} className={'chip' + (f === foreman ? ' on' : '')} onClick={() => setForeman(f)}>{f}</button>)}
            </div>
          </div>
          <div className="card">
            <h3>Что умеет бот</h3>
            <ul className="list">
              <li>📏 Принимает объёмы работ обычным текстом или голосовым</li>
              <li>📷 Принимает фото и привязывает к записи</li>
              <li>🧱 Принимает заявки на материалы</li>
              <li>⏰ Напоминает в 18:00, если прораб не отчитался</li>
              <li>🔔 Сразу уведомляет инженера ПТО</li>
            </ul>
          </div>
          <div className="note">Попробуйте написать своё сообщение — например «вязали арматуру 4 тонны оси 16-20».</div>
        </div>
      </div>
    </div>
  );
}

/* ───────────── Журнал работ ───────────── */
export function Journal() {
  const { entries } = useStore();
  const [f, setF] = useState('all');
  const list = [...entries].filter((e) => f === 'all' || e.workId === f).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="page">
      <h1 className="title">Общий журнал работ</h1>
      <p className="sub">Заполняется сам из сообщений прорабов. Инженер ПТО только проверяет. Выгружается в Excel и на печать.</p>
      <div className="toolbar">
        <select value={f} onChange={(e) => setF(e.target.value)}>
          <option value="all">Все виды работ</option>
          {WORKS.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <button className="btn ghost" onClick={() => window.print()}>🖨 Печать журнала</button>
      </div>
      <div className="card print-doc">
        <table className="tbl">
          <thead><tr><th>Дата</th><th>Вид работ</th><th>Объём</th><th>Оси</th><th>Кто</th><th>Источник</th></tr></thead>
          <tbody>
            {list.map((e) => {
              const w = work(e.workId);
              const fresh = Date.now() - new Date(e.date).getTime() < 1000 * 60 * 10;
              return (
                <tr key={e.id} className={fresh ? 'fresh' : ''}>
                  <td>{dateRu(e.date)}</td>
                  <td>{w.name}{fresh && <span className="badge new">новое</span>}</td>
                  <td className="num">{fmt(e.qty, e.qty % 1 ? 1 : 0)} {w.unit}</td>
                  <td>{e.axes}</td>
                  <td>{e.author}</td>
                  <td>{e.source === 'bot' ? <span className="badge tg">Telegram{e.photos ? ` · 📷${e.photos}` : ''}</span> : <span className="badge">вручную</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ───────────── Сертификаты ───────────── */
const STEPS = ['Открываю документ…', 'Распознаю текст…', 'Нахожу материал, партию и ГОСТ…', 'Привязываю к виду работ…'];

export function Certs() {
  const { certs, addCert, notify } = useStore();
  const [scan, setScan] = useState<{ file: string; step: number; data: Omit<Cert, 'id'> } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const unused = SAMPLE_FILES.filter((s) => !certs.some((c) => c.batch === s.batch));

  const start = (s: (typeof SAMPLE_FILES)[number], name?: string) => {
    const { file, ...data } = s;
    setScan({ file: name || file, step: 0, data });
  };
  useEffect(() => {
    if (!scan || scan.step >= STEPS.length) return;
    const t = setTimeout(() => setScan((s) => s && { ...s, step: s.step + 1 }), 650);
    return () => clearTimeout(t);
  }, [scan]);

  const save = () => {
    if (!scan) return;
    addCert(scan.data);
    notify('📄 Сертификат сохранён и привязан к работе «' + work(scan.data.workId).name + '»');
    setScan(null);
  };

  return (
    <div className="page">
      <h1 className="title">Архив сертификатов и паспортов</h1>
      <p className="sub">Загрузите скан или фото документа — ИИ сам прочитает его и привяжет к нужной работе. Потом он автоматически попадёт в акт.</p>

      <div className="card upload">
        {!scan && (
          <>
            <div className="drop" onClick={() => fileRef.current?.click()}>
              <div style={{ fontSize: 34 }}>⬆️</div>
              <b>Перетащите файл или нажмите, чтобы выбрать</b>
              <span>PDF, фото, скан</span>
              <input ref={fileRef} type="file" hidden onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) start(unused[0] || SAMPLE_FILES[0], f.name);
                e.target.value = '';
              }} />
            </div>
            {unused.length > 0 && (
              <div className="samples">
                <span>Или возьмите пример:</span>
                {unused.map((s) => <button key={s.file} className="chip" onClick={() => start(s)}>📄 {s.file}</button>)}
              </div>
            )}
          </>
        )}
        {scan && (
          <div className="scan">
            <div className="scan-file">📄 {scan.file}</div>
            <div className="steps">
              {STEPS.map((s, i) => (
                <div key={s} className={'st ' + (i < scan.step ? 'ok' : i === scan.step ? 'run' : '')}>
                  {i < scan.step ? '✓' : i === scan.step ? <span className="spin" /> : '○'} {s}
                </div>
              ))}
            </div>
            {scan.step >= STEPS.length && (
              <div className="found">
                <h3>ИИ нашёл в документе:</h3>
                <div className="kv">
                  <span>Материал</span><b>{scan.data.material}</b>
                  <span>Производитель</span><b>{scan.data.maker}</b>
                  <span>Документ</span><b>{scan.data.doc}</b>
                  <span>Партия</span><b>{scan.data.batch}</b>
                  <span>Дата</span><b>{dateRu(scan.data.date)}</b>
                  <span>Стандарт</span><b>{scan.data.gost}</b>
                  <span>Привязан к работе</span><b className="hl">{work(scan.data.workId).name}</b>
                </div>
                <div className="row">
                  <button className="btn" onClick={save}>✓ Сохранить в архив</button>
                  <button className="btn ghost" onClick={() => setScan(null)}>Отмена</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <table className="tbl">
          <thead><tr><th>Материал</th><th>Документ</th><th>Партия</th><th>Дата</th><th>Стандарт</th><th>Для работы</th></tr></thead>
          <tbody>
            {[...certs].reverse().map((c) => (
              <tr key={c.id}>
                <td><b>{c.material}</b><div className="muted">{c.maker}</div></td>
                <td>{c.doc}</td><td>{c.batch}</td><td>{dateRu(c.date)}</td><td>{c.gost}</td>
                <td>{work(c.workId).name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ───────────── Акты скрытых работ ───────────── */
function ActDoc({ act, w, number, entries, certs, draft }: { act?: Act; w: Work; number: number; entries: ReturnType<typeof useStore>['entries']; certs: Cert[]; draft: boolean }) {
  const qty = entries.reduce((a, e) => a + e.qty, 0);
  const axes = entries.map((e) => e.axes).join('; ');
  const dates = entries.map((e) => e.date).sort();
  const P = PROJECT.people;
  return (
    <div className={'doc print-doc' + (draft ? ' draft' : '')}>
      {draft && <div className="watermark">ЧЕРНОВИК</div>}
      <div className="doc-c"><b>АКТ № {number}</b><br />освидетельствования скрытых работ</div>
      <div className="doc-row"><span>г. Бишкек</span><span>«{dateRu(act?.date || new Date().toISOString())}»</span></div>
      <p><b>Объект:</b> {PROJECT.name}, {PROJECT.address}</p>
      <p>Комиссия в составе:<br />
        представителя заказчика (технический надзор) — {P.techSupervisor};<br />
        представителя подрядчика {PROJECT.contractor} — {P.contractorRep};<br />
        представителя проектной организации {PROJECT.designer} — {P.designerRep}<br />
        произвела осмотр работ, выполненных {PROJECT.contractor}, и составила настоящий акт о нижеследующем:</p>
      <ol>
        <li>К освидетельствованию предъявлены работы: <u>{w.name}</u>, в осях {axes || '—'}, объём <b>{fmt(qty, qty % 1 ? 1 : 0)} {w.unit}</b>.</li>
        <li>Работы выполнены по проектной документации: шифр {PROJECT.cipher}.</li>
        <li>При выполнении работ применены: {certs.length ? certs.map((c) => `${c.material} (${c.doc} № ${c.batch} от ${dateRu(c.date)}, ${c.gost})`).join('; ') : <span className="err">сертификат не загружен</span>}.</li>
        <li>Предъявлены документы: исполнительная схема, фотофиксация ({entries.reduce((a, e) => a + (e.photos || 0), 0)} фото), записи общего журнала работ.</li>
        <li>Даты: начало работ {dates[0] ? dateRu(dates[0]) : '—'}, окончание {dates.length ? dateRu(dates[dates.length - 1]) : '—'}.</li>
        <li>Работы выполнены в соответствии с проектной документацией и {w.norm}.</li>
        <li>Разрешается производство последующих работ: {w.next || '—'}.</li>
      </ol>
      <div className="signs">
        <div>Технический надзор заказчика<span>________ / Жумабеков Т.А.</span></div>
        <div>Представитель подрядчика<span>________ / Сыдыков А.Б.</span></div>
        <div>Авторский надзор<span>________ / Осмонова Г.К.</span></div>
      </div>
    </div>
  );
}

export function Acts({ go }: { go: (p: Page) => void }) {
  const { entries, acts, certs, addAct, hasCert, nextActNumber, notify } = useStore();
  const hidden = WORKS.filter((w) => w.hidden);
  const covered = new Set(acts.flatMap((a) => a.entryIds));
  const [sel, setSel] = useState('hydro');
  const [viewAct, setViewAct] = useState<string | null>(null);
  const [made, setMade] = useState<number | null>(null);

  const w = work(sel);
  const open = entries.filter((e) => e.workId === sel && !covered.has(e.id));
  const certOk = hasCert(sel);
  const shown = viewAct ? acts.find((a) => a.id === viewAct) : undefined;
  const docEntries = shown ? entries.filter((e) => shown.entryIds.includes(e.id)) : open;
  const docCerts = certs.filter((c) => c.workId === (shown?.workId || sel));

  const create = () => {
    const t0 = performance.now();
    const a = addAct(sel);
    setViewAct(a.id);
    setMade(Math.max(0.2, (performance.now() - t0) / 1000 + 0.3));
    notify(`✍️ Акт № ${a.number} сформирован`);
  };

  return (
    <div className="page">
      <h1 className="title">Акты освидетельствования скрытых работ</h1>
      <p className="sub">Выберите работу — система соберёт акт из журнала, сертификатов и данных объекта. Перед формированием проверит, всё ли на месте.</p>
      <div className="acts">
        <div className="acts-left no-print">
          {hidden.map((h) => {
            const n = entries.filter((e) => e.workId === h.id && !covered.has(e.id)).length;
            const ok = hasCert(h.id);
            return (
              <button key={h.id} className={'work-btn' + (sel === h.id && !viewAct ? ' on' : '')} onClick={() => { setSel(h.id); setViewAct(null); setMade(null); }}>
                <b>{h.name}</b>
                <span>
                  {n ? <span className="badge warn">{n} зап. без акта</span> : <span className="badge ok">всё оформлено</span>}
                  {!ok && <span className="badge err">нет сертификата</span>}
                </span>
              </button>
            );
          })}
          {acts.length > 0 && (
            <>
              <h3 className="mt">Сформированные акты</h3>
              {[...acts].reverse().map((a) => (
                <button key={a.id} className={'work-btn small' + (viewAct === a.id ? ' on' : '')} onClick={() => { setViewAct(a.id); setSel(a.workId); }}>
                  <b>Акт № {a.number}</b><span className="muted">{work(a.workId).name} · {dateRu(a.date)}</span>
                </button>
              ))}
            </>
          )}
        </div>

        <div className="acts-right">
          {!shown && (
            <div className="check no-print">
              <div className={'ci ' + (open.length ? 'ok' : 'bad')}>{open.length ? '✓' : '✕'} Записи в журнале: {open.length}</div>
              <div className={'ci ' + (certOk ? 'ok' : 'bad')}>{certOk ? '✓' : '✕'} Сертификат на материал {w.material ? `«${w.material}»` : ''}</div>
              <div className="ci ok">✓ Данные объекта и комиссии</div>
              {!certOk && (
                <div className="alert">
                  ⚠️ Нет сертификата на материал — такой акт технадзор не подпишет.
                  <button className="btn small" onClick={() => go('certs')}>Загрузить сертификат →</button>
                </div>
              )}
              <div className="row">
                <button className="btn big" disabled={!open.length || !certOk} onClick={create}>✍️ Сформировать акт № {nextActNumber}</button>
              </div>
              {!open.length && <div className="muted">Новых записей нет — все работы уже оформлены актами. Отправьте объём через бота прораба.</div>}
            </div>
          )}
          {shown && (
            <div className="check no-print">
              {made && <div className="speed">⚡ Акт собран за {fmt(made, 1)} сек. Вручную — около 40 минут.</div>}
              <div className="row">
                <button className="btn" onClick={() => window.print()}>🖨 Печать / PDF</button>
                <button className="btn ghost" onClick={() => notify('В рабочей версии — выгрузка в Word по вашему шаблону')}>⬇ Скачать Word</button>
                <button className="btn ghost" onClick={() => { setViewAct(null); setMade(null); }}>← Назад</button>
              </div>
            </div>
          )}
          {(shown || open.length > 0) && (
            <ActDoc act={shown} w={work(shown?.workId || sel)} number={shown?.number || nextActNumber} entries={docEntries} certs={docCerts} draft={!shown} />
          )}
        </div>
      </div>
    </div>
  );
}

/* ───────────── КС-2 / КС-3 ───────────── */
export function KS() {
  const { doneThisPeriod } = useStore();
  const [tab, setTab] = useState<'ks2' | 'ks3'>('ks2');
  const rows = WORKS.map((w) => {
    const q = doneThisPeriod(w.id);
    return { w, q, sum: q * w.price, total: w.prevDone + q, over: w.prevDone + q > w.plan };
  });
  const period = rows.reduce((a, r) => a + r.sum, 0);
  const prev = WORKS.reduce((a, w) => a + w.prevDone * w.price, 0);
  const over = rows.filter((r) => r.over);

  return (
    <div className="page">
      <h1 className="title">КС-2 и КС-3 за период</h1>
      <p className="sub">Объёмы берутся из журнала работ, цены — из сметы к договору. Система сама следит, чтобы не выйти за смету.</p>
      <div className="toolbar no-print">
        <div className="tabs">
          <button className={tab === 'ks2' ? 'on' : ''} onClick={() => setTab('ks2')}>КС-2 Акт приёмки</button>
          <button className={tab === 'ks3' ? 'on' : ''} onClick={() => setTab('ks3')}>КС-3 Справка о стоимости</button>
        </div>
        <button className="btn" onClick={() => window.print()}>🖨 Печать / PDF</button>
      </div>
      {over.length > 0 && (
        <div className="alert no-print">⚠️ Превышение объёмов по смете: {over.map((r) => r.w.name).join(', ')}. Нужно доп. соглашение с заказчиком.</div>
      )}
      <div className="doc wide print-doc">
        <div className="doc-c">
          <b>{tab === 'ks2' ? 'АКТ О ПРИЁМКЕ ВЫПОЛНЕННЫХ РАБОТ (форма КС-2)' : 'СПРАВКА О СТОИМОСТИ ВЫПОЛНЕННЫХ РАБОТ И ЗАТРАТ (форма КС-3)'}</b><br />
          за период с 23.11.2026 по {dateRu(new Date().toISOString())}
        </div>
        <p className="small">Заказчик: {PROJECT.customer} · Подрядчик: {PROJECT.contractor}<br />Объект: {PROJECT.name} · {PROJECT.contract}</p>
        {tab === 'ks2' ? (
          <table className="tbl doc-tbl">
            <thead><tr><th>№</th><th>Наименование работ</th><th>Ед.</th><th>Цена, сом</th><th>Объём</th><th>Стоимость, сом</th></tr></thead>
            <tbody>
              {rows.filter((r) => r.q > 0).map((r) => (
                <tr key={r.w.id} className={r.over ? 'over' : ''}>
                  <td>{r.w.code}</td><td>{r.w.name}</td><td>{r.w.unit}</td>
                  <td className="num">{fmt(r.w.price)}</td><td className="num">{fmt(r.q, r.q % 1 ? 1 : 0)}</td><td className="num">{fmt(r.sum)}</td>
                </tr>
              ))}
              <tr className="sum"><td colSpan={5}>Итого без НДС</td><td className="num">{fmt(period)}</td></tr>
              <tr className="sum"><td colSpan={5}>НДС 12%</td><td className="num">{fmt(period * NDS)}</td></tr>
              <tr className="sum big"><td colSpan={5}>Всего к оплате</td><td className="num">{fmt(period * (1 + NDS))}</td></tr>
            </tbody>
          </table>
        ) : (
          <table className="tbl doc-tbl">
            <thead><tr><th>Показатель</th><th>С начала строительства</th><th>За отчётный период</th></tr></thead>
            <tbody>
              <tr><td>Стоимость выполненных работ без НДС</td><td className="num">{fmt(prev + period)}</td><td className="num">{fmt(period)}</td></tr>
              <tr><td>НДС 12%</td><td className="num">{fmt((prev + period) * NDS)}</td><td className="num">{fmt(period * NDS)}</td></tr>
              <tr className="sum big"><td>Всего с НДС</td><td className="num">{fmt((prev + period) * (1 + NDS))}</td><td className="num">{fmt(period * (1 + NDS))}</td></tr>
            </tbody>
          </table>
        )}
        <div className="signs two">
          <div>Заказчик<span>________ / ____________</span></div>
          <div>Подрядчик<span>________ / Сыдыков А.Б.</span></div>
        </div>
      </div>
    </div>
  );
}

/* ───────────── Панель руководителя ───────────── */
export function Dashboard({ go }: { go: (p: Page) => void }) {
  const { entries, acts, certs, doneThisPeriod, hasCert } = useStore();
  const covered = new Set(acts.flatMap((a) => a.entryIds));
  const total = WORKS.reduce((a, w) => a + w.plan * w.price, 0);
  const done = WORKS.reduce((a, w) => a + Math.min(w.plan, w.prevDone + doneThisPeriod(w.id)) * w.price, 0);
  const period = WORKS.reduce((a, w) => a + doneThisPeriod(w.id) * w.price, 0);
  const botEntries = entries.filter((e) => e.source === 'bot').length;
  const hours = Math.round(acts.length * 0.6 + botEntries * 0.3 + certs.length * 0.2 + 10);

  const alerts = useMemo(() => {
    const a: { t: string; p: Page; lvl: 'err' | 'warn' }[] = [];
    WORKS.filter((w) => !hasCert(w.id) && entries.some((e) => e.workId === w.id)).forEach((w) => a.push({ t: `Нет сертификата: ${w.material} (${w.name})`, p: 'certs', lvl: 'err' }));
    WORKS.filter((w) => w.hidden).forEach((w) => {
      const n = entries.filter((e) => e.workId === w.id && !covered.has(e.id)).length;
      if (n) a.push({ t: `Нужно оформить акт скрытых работ: ${w.name} (${n} зап.)`, p: 'acts', lvl: 'warn' });
    });
    WORKS.filter((w) => w.prevDone + doneThisPeriod(w.id) > w.plan).forEach((w) => a.push({ t: `Превышение сметы: ${w.name}`, p: 'ks', lvl: 'err' }));
    return a;
  }, [entries, acts, certs]);

  return (
    <div className="page">
      <h1 className="title">Панель руководителя</h1>
      <p className="sub">{PROJECT.name} · {PROJECT.address}</p>
      <div className="kpis">
        <div className="kpi"><span>Готовность объекта</span><b>{fmt((done / total) * 100, 1)}%</b><div className="bar"><i style={{ width: `${(done / total) * 100}%` }} /></div></div>
        <div className="kpi"><span>Выполнено за период</span><b>{som(period)}</b><small>без НДС, к оплате по КС-2</small></div>
        <div className="kpi"><span>Документов собрано автоматически</span><b>{entries.length + acts.length + certs.length}</b><small>записи, акты, сертификаты</small></div>
        <div className="kpi accent"><span>Сэкономлено часов ПТО</span><b>≈ {hours} ч</b><small>оценка за период</small></div>
      </div>

      <div className="grid2">
        <div className="card">
          <h3>Выполнение по видам работ</h3>
          {WORKS.map((w) => {
            const f = w.prevDone + doneThisPeriod(w.id);
            const pct = Math.min(100, (f / w.plan) * 100);
            return (
              <div className="prog" key={w.id}>
                <div className="prog-h"><span>{w.name}</span><span className="muted">{fmt(f, f % 1 ? 1 : 0)} / {fmt(w.plan)} {w.unit}</span></div>
                <div className="bar"><i style={{ width: pct + '%' }} className={pct >= 100 ? 'full' : ''} /></div>
              </div>
            );
          })}
        </div>
        <div>
          <div className="card">
            <h3>Требует внимания {alerts.length > 0 && <span className="badge err">{alerts.length}</span>}</h3>
            {alerts.length === 0 && <div className="muted">Всё в порядке 👍</div>}
            {alerts.map((a, i) => (
              <button key={i} className={'al ' + a.lvl} onClick={() => go(a.p)}>{a.lvl === 'err' ? '🔴' : '🟡'} {a.t}</button>
            ))}
          </div>
          <div className="card">
            <h3>Последние события</h3>
            {[...entries].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6).map((e) => (
              <div className="ev" key={e.id}>
                <span className="muted">{dateRu(e.date)}</span>
                <span><b>{e.author}</b>: {work(e.workId).name.toLowerCase()} — {fmt(e.qty, e.qty % 1 ? 1 : 0)} {work(e.workId).unit}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
