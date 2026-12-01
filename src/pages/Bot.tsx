import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { FOREMEN, WORKS, qtyFmt, work, dateRu } from '../data';
import { PageHead } from '../ui';

type Draft = { workId: string; qty: number; axes: string; voice?: boolean };
type ReqDraft = { material: string; qty: number; unit: string; needBy: string; workId?: string };
type Btn = { label: string; act: () => void; tour?: string };
type Msg = { id: number; from: 'bot' | 'me'; text: string; btns?: Btn[] };

const TODAY_TEMP = -3; // прогноз для демо: Бишкек, декабрь

export const BOT_EXAMPLES = [
  { text: 'Сделали гидроизоляцию плиты 140 м2 в осях 12-16', tour: 'bot-ex-volume' },
  { text: 'Нужно 2 тонны арматуры Ø12 к пятнице', tour: 'bot-ex-request' },
  { text: 'Залили 85 кубов плиты в осях 8-12', tour: 'bot-ex-concrete' },
  { text: 'Уложили 6,2 т арматуры плиты оси 12-16', tour: 'bot-ex-rebar' },
];

function parseWork(text: string): Partial<Draft> {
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
  const ax = t.match(/ос(?:ях|и|ь)\s*([а-яa-z0-9]+\s*[-–]\s*[а-яa-z0-9]+)/i);
  const tNoAx = ax ? t.replace(ax[0], '') : t;
  const num = tNoAx.match(/(\d+(?:[.,]\d+)?)/);
  const qty = num ? parseFloat(num[1].replace(',', '.')) : undefined;
  const axes = ax ? ax[1].replace(/\s*[-–]\s*/, '–').toUpperCase() + ' / А–В' : '';
  return { workId, qty, axes };
}

function nextFriday() {
  const d = new Date();
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7 || 7));
  return d.toISOString().slice(0, 10);
}

function parseRequest(text: string): ReqDraft | null {
  const t = text.toLowerCase();
  if (!/нужн|заявк|привез|закаж|не хватает/.test(t)) return null;
  const num = text.match(/(\d+(?:[.,]\d+)?)\s*(тонн\w*|т\b|м3|м³|куб\w*|м2|м²|шт\w*|мешк\w*|м\b)?/i);
  const qty = num ? parseFloat(num[1].replace(',', '.')) : 1;
  const u = (num?.[2] || 'шт').toLowerCase();
  const unit = /^т/.test(u) ? 'т' : /м3|м³|куб/.test(u) ? 'м³' : /м2|м²/.test(u) ? 'м²' : /меш/.test(u) ? 'мешк.' : u === 'м' ? 'м' : 'шт';
  let material = text
    .replace(/^(нужн[оаы]?|заявка:?|привезти|закажите|не хватает)\s*/i, '')
    .replace(num ? num[0] : '', '')
    .replace(/\s*(к|до)\s+(пятниц\S*|завтр\S*|понедельник\S*|\d.*)$/i, '')
    .replace(/^\s*(т|тонн\w*)\s*/i, '')
    .trim();
  const NOM: [RegExp, string][] = [[/^арматуры/i, 'Арматура A500С'], [/^цемента/i, 'Цемент'], [/^бетона/i, 'Бетонная смесь'], [/^газоблок(а|ов)/i, 'Газоблок'], [/^кирпича/i, 'Кирпич'], [/^песка/i, 'Песок'], [/^щебня/i, 'Щебень'], [/^фиксатор(а|ов)/i, 'Фиксаторы'], [/^мешк(а|ов)\s*/i, '']];
  NOM.forEach(([r, v]) => { material = material.replace(r, v); });
  material = material.trim();
  material = material.charAt(0).toUpperCase() + material.slice(1);
  const d = new Date();
  const needBy = /завтр/.test(t) ? new Date(d.getTime() + 864e5).toISOString().slice(0, 10) : /пятниц/.test(t) ? nextFriday() : new Date(d.getTime() + 3 * 864e5).toISOString().slice(0, 10);
  const workId = /арматур/.test(t) ? 'rebar' : /бетон/.test(t) ? 'slab' : /газоблок/.test(t) ? 'masonry' : undefined;
  return { material: material || 'Материал', qty, unit, needBy, workId };
}

export function Bot() {
  const { addEntry, updateLastEntry, addRequest, notify, drawings, ackDrawing } = useStore();
  const [foreman, setForeman] = useState(FOREMEN[0]);
  const idRef = useRef(1);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState<Partial<Draft> | null>(null);
  const [showWorks, setShowWorks] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  const mk = (from: Msg['from'], text: string, btns?: Btn[]): Msg => ({ id: idRef.current++, from, text, btns });
  const say = (...m: Msg[]) => setMsgs((x) => [...x, ...m]);
  const later = (fn: () => void, ms = 550) => setTimeout(fn, ms);
  const dropBtns = (id: number) => setMsgs((x) => x.map((m) => (m.id === id ? { ...m, btns: undefined } : m)));

  useEffect(() => {
    const fresh = drawings.find((d) => d.status === 'Новое изменение' && !d.ack.includes(foreman));
    const first = mk('bot', `Здравствуйте, ${foreman.split(' ')[0]}! Я бот ПТО объекта «Ала-Тоо Резиденс».\nПишите обычными словами, как в WhatsApp:\n• что сделали — «уложили 6 т арматуры в осях 12–16»\n• что нужно — «нужно 2 т арматуры Ø12 к пятнице»\n• или отправьте голосовое 🎤`);
    const list = [first];
    if (fresh) {
      const m = mk('bot', `📐 Новое изменение чертежа ${fresh.code}, изм. ${fresh.rev} от ${dateRu(fresh.date)}: «${fresh.name}».\nПредыдущий лист аннулирован. Ознакомьтесь до начала работ.`);
      m.btns = [{ label: '✅ Ознакомлен', tour: 'bot-ack', act: () => { dropBtns(m.id); ackDrawing(fresh.id, foreman); say(mk('me', '✅ Ознакомлен')); later(() => say(mk('bot', 'Отметил. ПТО видит, что вы ознакомлены с изменением.'))); } }];
      list.push(m);
    }
    setMsgs(list);
    setPending(null);
    setShowWorks(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foreman]);

  useEffect(() => { const c = chatRef.current; if (c) c.scrollTo({ top: c.scrollHeight, behavior: 'smooth' }); }, [msgs, showWorks]);

  const askConfirm = (d: Draft) => {
    const w = work(d.workId);
    const m = mk('bot', `Понял так:\n• ${w.name}\n• Объём: ${qtyFmt(d.qty)} ${w.unit}\n• Оси: ${d.axes || 'не указаны'}\nВсё верно?`);
    m.btns = [
      { label: '✅ Да, записать', tour: 'bot-confirm', act: () => save(m.id, d) },
      { label: '✏️ Исправить', act: () => { dropBtns(m.id); say(mk('me', '✏️ Исправить')); later(() => say(mk('bot', 'Хорошо, напишите заново.'))); } },
    ];
    say(m);
  };

  const save = (mid: number, d: Draft) => {
    dropBtns(mid);
    const w = work(d.workId);
    addEntry({ date: new Date().toISOString(), workId: d.workId, qty: d.qty, axes: d.axes || '—', author: foreman, source: d.voice ? 'voice' : 'bot', photos: 0, temp: TODAY_TEMP });
    say(mk('me', '✅ Да, записать'));
    notify('🔔 ПТО: новая запись в журнале от ' + foreman);
    later(() => {
      if (w.concrete && TODAY_TEMP < 5) {
        const q = mk('bot', `✅ Записал в общий журнал работ и журнал бетонных работ.\n❄️ Сегодня ${TODAY_TEMP} °C — зимнее бетонирование. Как прогревается бетон?`);
        const pick = (h: string) => () => { dropBtns(q.id); updateLastEntry({ heating: h }); say(mk('me', h)); later(() => say(mk('bot', `Записал способ прогрева: ${h.toLowerCase()}.\n🧪 Не забудьте отобрать контрольные образцы бетона (3 серии).\n📷 Пришлите 2–3 фото.`))); };
        q.btns = [
          { label: 'Греющий провод ПНСВ', tour: 'bot-heat', act: pick('Греющий провод ПНСВ') },
          { label: 'Тепляк + тепловые пушки', act: pick('Тепляк + тепловые пушки') },
        ];
        say(q);
      } else {
        say(mk('bot', '✅ Записал в общий журнал работ. Инженер ПТО уже видит запись.\n📷 Пришлите 2–3 фото — они пойдут в исполнительную документацию.'));
      }
    });
  };

  const askRequest = (r: ReqDraft) => {
    const m = mk('bot', `🧾 Заявка на материал:\n• ${r.material}\n• Количество: ${qtyFmt(r.qty)} ${r.unit}\n• Нужно к: ${dateRu(r.needBy)}\nОтправить в ПТО на согласование?`);
    m.btns = [
      { label: '📤 Отправить заявку', tour: 'bot-req-confirm', act: () => {
        dropBtns(m.id);
        addRequest({ date: new Date().toISOString(), material: r.material, qty: r.qty, unit: r.unit, needBy: r.needBy, author: foreman, workId: r.workId });
        say(mk('me', '📤 Отправить заявку'));
        notify('🧾 Новая заявка на материал от ' + foreman);
        later(() => say(mk('bot', '📤 Заявка отправлена. Сообщу, когда её согласуют и когда материал привезут.')));
      } },
      { label: '✏️ Исправить', act: () => { dropBtns(m.id); say(mk('me', '✏️ Исправить')); later(() => say(mk('bot', 'Напишите заявку заново.'))); } },
    ];
    say(m);
  };

  const handle = (text: string, voice = false) => {
    if (pending?.workId && !pending.qty) {
      const p = parseWork(text);
      const qty = p.qty ?? parseFloat(text.replace(',', '.'));
      if (qty) { setPending(null); later(() => askConfirm({ workId: pending.workId!, qty, axes: p.axes || pending.axes || '', voice })); return; }
    }
    const r = parseRequest(text);
    if (r) { later(() => askRequest(r)); return; }
    const p = parseWork(text);
    later(() => {
      if (!p.workId) {
        setPending({ qty: p.qty, axes: p.axes, voice });
        setShowWorks(true);
        say(mk('bot', 'Не понял, какой вид работ. Выберите кнопкой 👇'));
      } else if (!p.qty) {
        setPending({ workId: p.workId, axes: p.axes, voice });
        say(mk('bot', `${work(p.workId).name}. Сколько сделали? Напишите число (${work(p.workId).unit}).`));
      } else {
        setPending(null);
        askConfirm({ workId: p.workId, qty: p.qty, axes: p.axes || '', voice });
      }
    });
  };

  const send = (text = input) => {
    if (!text.trim()) return;
    setInput('');
    say(mk('me', text));
    handle(text);
  };

  const voice = () => {
    say(mk('me', '🎤 Голосовое сообщение · 0:07'));
    const spoken = 'Сегодня вязали арматуру плиты, четыре тонны, в осях шестнадцать — двадцать';
    later(() => {
      say(mk('bot', `📝 Расшифровка: «${spoken}»`));
      handle('вязали арматуру плиты 4 т в осях 16-20', true);
    }, 900);
  };

  const pickWork = (id: string) => {
    const p = pending || {};
    setShowWorks(false);
    say(mk('me', work(id).name));
    if (p.qty) { setPending(null); later(() => askConfirm({ workId: id, qty: p.qty!, axes: p.axes || '', voice: p.voice })); }
    else { setPending({ ...p, workId: id }); later(() => say(mk('bot', `Сколько сделали? Напишите число (${work(id).unit}).`))); }
  };

  return (
    <div className="page">
      <PageHead title="Бот прораба в Telegram" sub="Так прораб отчитывается с объекта. Учить программы не нужно — он пишет как в мессенджере, а бот сам раскладывает всё по журналам и заявкам." />
      <div className="bot-wrap">
        <div className="phone" data-tour="phone">
          <div className="phone-top">
            <div className="ava">🤖</div>
            <div><b>ПТО · Ала-Тоо Резиденс</b><div className="online">бот · {foreman}</div></div>
          </div>
          <div className="chat" ref={chatRef}>
            {msgs.map((m) => (
              <div key={m.id} className={'bubble ' + m.from}>
                {m.text}
                {m.btns && (
                  <div className="kb">
                    {m.btns.map((b) => <button key={b.label} data-tour={b.tour} onClick={b.act}>{b.label}</button>)}
                  </div>
                )}
              </div>
            ))}
            {showWorks && (
              <div className="kb wide">
                {WORKS.map((w) => <button key={w.id} onClick={() => pickWork(w.id)}>{w.name}</button>)}
              </div>
            )}
          </div>
          <div className="examples" data-tour="bot-examples">
            {BOT_EXAMPLES.map((e) => <button key={e.text} data-tour={e.tour} onClick={() => send(e.text)}>{e.text}</button>)}
          </div>
          <form className="chat-in" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <button type="button" className="clip" title="Фото" onClick={() => { say(mk('me', '📷 Фото (3 шт.)')); later(() => say(mk('bot', '📷 Фото получены и привязаны к последней записи журнала.'))); }}>📎</button>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Сообщение…" />
            {input ? <button className="sendb" type="submit">➤</button> : <button type="button" className="sendb" data-tour="bot-voice" title="Голосовое" onClick={voice}>🎤</button>}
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
              <li>📏 Принимает объёмы работ текстом или голосовым</li>
              <li>❄️ Зимой спрашивает способ прогрева бетона и напоминает про образцы</li>
              <li>🧾 Принимает заявки на материалы и сообщает статус</li>
              <li>📐 Присылает изменения чертежей, прораб отмечает «ознакомлен»</li>
              <li>📷 Принимает фото и привязывает к записи</li>
              <li>⏰ Напоминает в 18:00, если прораб не отчитался</li>
            </ul>
          </div>
          <div className="note">Попробуйте своё сообщение: «вязали арматуру 4 тонны оси 16-20» или «нужно 300 мешков цемента М400 завтра».</div>
        </div>
      </div>
    </div>
  );
}
