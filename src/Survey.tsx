// Анкета для внедрения «Цифрового ПТО». Открывается по ссылке /anketa.
import { useEffect, useRef, useState } from 'react';

type Field =
  | { id: string; type: 'text' | 'textarea' | 'tel'; label: string; hint?: string; req?: boolean; ph?: string }
  | { id: string; type: 'choice' | 'multi'; label: string; hint?: string; req?: boolean; options: string[]; other?: boolean }
  | { id: string; type: 'files'; label: string; hint?: string };

type Section = { title: string; icon: string; intro: string; fields: Field[] };

const SECTIONS: Section[] = [
  { title: 'Компания', icon: '🏢', intro: 'Кто вы и как с вами связаться.', fields: [
    { id: 'company', type: 'text', label: 'Название компании', req: true, ph: 'ОсОО «…»' },
    { id: 'inn', type: 'text', label: 'ИНН', ph: '14 цифр' },
    { id: 'okpo', type: 'text', label: 'ОКПО' },
    { id: 'address', type: 'text', label: 'Юридический адрес' },
    { id: 'contact_name', type: 'text', label: 'Контактное лицо (ФИО)', req: true },
    { id: 'contact_role', type: 'text', label: 'Должность' },
    { id: 'contact_phone', type: 'tel', label: 'Телефон / WhatsApp', req: true, ph: '+996 …' },
    { id: 'contact_tg', type: 'text', label: 'Telegram (если есть)', ph: '@username' },
  ] },
  { title: 'Объект', icon: '🏗', intro: 'Объект, с которого начнём внедрение. Остальные объекты подключим потом.', fields: [
    { id: 'objects_count', type: 'choice', label: 'Сколько объектов сейчас в работе?', options: ['1', '2–3', '4–10', 'Больше 10'] },
    { id: 'object_name', type: 'text', label: 'Название первого объекта', req: true, ph: 'Например: ЖК «…», блок А' },
    { id: 'object_address', type: 'text', label: 'Адрес объекта' },
    { id: 'object_desc', type: 'textarea', label: 'Коротко об объекте', hint: 'Тип здания, этажность, блоки, стадия работ сейчас', ph: 'Жилой дом 12 этажей, монолит, сейчас фундамент…' },
    { id: 'customer', type: 'textarea', label: 'Заказчик (застройщик)', hint: 'Название, ИНН, адрес' },
    { id: 'investor', type: 'text', label: 'Инвестор (если отличается от заказчика)' },
    { id: 'designer', type: 'text', label: 'Проектная организация' },
    { id: 'contract', type: 'text', label: 'Договор подряда: номер и дата', ph: '№ … от …' },
  ] },
  { title: 'Люди', icon: '👷', intro: 'Кто будет пользоваться системой. Каждому сделаем свой доступ.', fields: [
    { id: 'foremen_count', type: 'choice', label: 'Сколько прорабов и мастеров на объекте?', options: ['1–2', '3–5', '6–10', 'Больше 10'] },
    { id: 'pto_count', type: 'choice', label: 'Сколько человек в ПТО?', options: ['1', '2–3', '4 и больше', 'ПТО нет, ведёт прораб'] },
    { id: 'people', type: 'textarea', label: 'Список сотрудников', hint: 'ФИО, должность, телефон — каждый с новой строки. Можно позже.', ph: 'Сыдыков Айбек — прораб — +996 …\nКасымова Нурия — инженер ПТО — +996 …' },
    { id: 'tech_supervisor', type: 'textarea', label: 'Технадзор заказчика', hint: 'ФИО, организация, номер и дата приказа о назначении' },
    { id: 'author_supervision', type: 'textarea', label: 'Авторский надзор', hint: 'ФИО, организация, номер и дата приказа' },
    { id: 'office_emails', type: 'textarea', label: 'Email для входа в систему', hint: 'ПТО, технадзор, директор — ФИО и email каждого, с новой строки. Прорабам email не нужен — они работают через Telegram', ph: 'Касымова Нурия — ПТО — nuria@mail.kg' },
    { id: 'messenger', type: 'choice', label: 'Чем пользуются прорабы?', req: true, options: ['Telegram', 'WhatsApp', 'И тем и другим'] },
  ] },
  { title: 'Документы', icon: '📄', intro: 'Самое важное: по вашим бланкам мы настроим документы точь-в-точь.', fields: [
    { id: 'f_blanks', type: 'files', label: 'Ваши бланки (Word / Excel)', hint: 'Акт скрытых работ, общий журнал, журналы бетонных работ и входного контроля, КС-2, КС-3, реестр ИД — всё, что есть' },
    { id: 'f_examples', type: 'files', label: '2–3 уже заполненных акта', hint: 'Чтобы увидеть, как вы пишете на практике. Можно фото или скан' },
    { id: 'journals', type: 'multi', label: 'Какие журналы вы ведёте?', options: ['Общий журнал работ', 'Журнал бетонных работ', 'Журнал входного контроля', 'Журнал сварочных работ', 'Журнал авторского надзора', 'Журнал антикоррозионной защиты'], other: true },
    { id: 'signing', type: 'choice', label: 'Как сейчас подписываете акты с технадзором?', options: ['На бумаге, возим лично', 'Отправляем по почте / WhatsApp, потом бумага', 'Электронная подпись'], other: true },
  ] },
  { title: 'Смета и деньги', icon: '💰', intro: 'Чтобы КС-2 и КС-3 считались автоматически.', fields: [
    { id: 'f_smeta', type: 'files', label: 'Смета по объекту', hint: 'Excel или выгрузка из сметной программы' },
    { id: 'f_done', type: 'files', label: 'Что уже выполнено и закрыто', hint: 'Последние подписанные КС-2 / КС-3 или ведомость объёмов — чтобы система считала «с начала работ» правильно' },
    { id: 'smeta_program', type: 'choice', label: 'В какой программе делаете сметы?', options: ['Excel', 'АВС', 'Гранд-Смета', 'Smeta.ru'], other: true },
    { id: 'has_1c', type: 'choice', label: 'Есть ли у вас 1С?', options: ['Да', 'Нет', 'Не знаю'] },
    { id: 'nsp', type: 'choice', label: 'Какую ставку налога с продаж ставите в КС-2?', hint: 'Можно уточнить у бухгалтера', options: ['0%', '1%', '2%', '3%', 'Не знаю'] },
    { id: 'ks_period', type: 'choice', label: 'Как часто закрываете КС-2?', options: ['Раз в месяц', 'Раз в 2 недели', 'По этапам'], other: true },
  ] },
  { title: 'Материалы и чертежи', icon: '📐', intro: 'Можно пропустить — соберём по ходу внедрения.', fields: [
    { id: 'f_certs', type: 'files', label: 'Сертификаты и паспорта на материалы', hint: 'Сканы или фото того, что уже есть' },
    { id: 'drawings', type: 'textarea', label: 'Список рабочих чертежей', hint: 'Шифр, название, номер изменения. Сами чертежи не нужны', ph: '26-017-КЖ1 Фундаментная плита, изм. 2' },
    { id: 'f_prescriptions', type: 'files', label: 'Открытые предписания технадзора (если есть)' },
  ] },
  { title: 'Ваши задачи', icon: '🎯', intro: 'Чтобы в первую очередь закрыть то, что болит больше всего.', fields: [
    { id: 'pains', type: 'multi', label: 'Что отнимает у ПТО больше всего времени?', options: ['Сбор объёмов у прорабов', 'Акты скрытых работ', 'Журналы', 'КС-2 и КС-3', 'Поиск сертификатов', 'Подписи технадзора', 'Заявки на материалы', 'Отчёты руководству'], other: true },
    { id: 'acts_month', type: 'choice', label: 'Сколько актов скрытых работ в месяц примерно?', options: ['До 10', '10–30', '30–60', 'Больше 60'] },
    { id: 'main_contact', type: 'text', label: 'Кто будет главным контактом на время внедрения?', hint: 'ФИО и телефон' },
    { id: 'wishes', type: 'textarea', label: 'Что ещё важно для вас?', ph: 'Пожелания, вопросы, сроки…' },
  ] },
];

type Answers = Record<string, string | string[]>;
type FileItem = { file: File; field: string; label: string };
const KEY = 'pto-anketa-v1';
const PREVIEW = new URLSearchParams(window.location.search).has('preview');
const mb = (n: number) => (n / 1024 / 1024).toFixed(1).replace('.', ',') + ' МБ';

export default function Survey() {
  const [step, setStep] = useState(-1); // -1 приветствие, SECTIONS.length — проверка
  const [ans, setAns] = useState<Answers>(() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } });
  const [files, setFiles] = useState<FileItem[]>([]);
  const [err, setErr] = useState('');
  const [sending, setSending] = useState<null | { done: number; total: number; stage: string }>(null);
  const [sent, setSent] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(ans)); }, [ans]);
  useEffect(() => { top.current?.scrollIntoView({ behavior: 'smooth' }); setErr(''); }, [step]);
  useEffect(() => { document.title = 'Анкета для внедрения — Цифровой ПТО'; }, []);

  const set = (id: string, v: string | string[]) => setAns((a) => ({ ...a, [id]: v }));
  const str = (id: string) => (typeof ans[id] === 'string' ? (ans[id] as string) : '');
  const arr = (id: string) => (Array.isArray(ans[id]) ? (ans[id] as string[]) : []);

  const missing = (s: Section) => s.fields.filter((f) => 'req' in f && f.req && !(Array.isArray(ans[f.id]) ? (ans[f.id] as string[]).length : String(ans[f.id] || '').trim()));

  const [showMiss, setShowMiss] = useState(false);
  const next = () => {
    if (!PREVIEW && step >= 0 && step < SECTIONS.length) {
      const m = missing(SECTIONS[step]);
      if (m.length) { setShowMiss(true); setErr('Заполните обязательные поля: ' + m.map((f) => f.label).join(', ')); return; }
    }
    setShowMiss(false);
    setStep(step + 1);
  };

  const valueText = (f: Field): string => {
    if (f.type === 'files') return files.filter((x) => x.field === f.id).map((x) => x.file.name).join(', ');
    if (f.type === 'multi') return [...arr(f.id), str(f.id + '_other')].filter(Boolean).join(', ');
    if (f.type === 'choice') return str(f.id) === '__other' ? str(f.id + '_other') : str(f.id);
    return str(f.id);
  };

  const submit = async () => {
    setErr('');
    if (PREVIEW) { setSent(true); return; }
    const miss = SECTIONS.flatMap((sec, i) => missing(sec).map((f) => ({ i, label: f.label })));
    if (miss.length) { setErr('Перед отправкой заполните: ' + miss.map((m) => `${m.label} (шаг ${m.i + 1})`).join(', ')); return; }
    const tooBig = files.find((f) => f.file.size > 50 * 1024 * 1024);
    if (tooBig) { setErr(`Файл «${tooBig.file.name}» больше 50 МБ — уменьшите или пришлите отдельно.`); return; }
    setSending({ done: 0, total: files.length, stage: 'Отправляем ответы…' });
    try {
      const flat: Record<string, string> = {};
      SECTIONS.forEach((s) => s.fields.forEach((f) => { if (f.type !== 'files') flat[f.id] = valueText(f); }));
      const r = await fetch('/api/survey', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        action: 'start', answers: flat,
        files: files.map((f) => ({ name: f.file.name, size: f.file.size, category: f.field, label: f.label })),
      }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Ошибка');
      for (let i = 0; i < j.uploads.length; i++) {
        setSending({ done: i, total: files.length, stage: `Загружаем файлы: ${i + 1} из ${files.length}` });
        const f = files[i].file;
        const u = await fetch(j.uploads[i].signedUrl, { method: 'PUT', headers: { 'Content-Type': f.type || 'application/octet-stream' }, body: f });
        if (!u.ok) throw new Error(`Не удалось загрузить «${f.name}»`);
      }
      setSending({ done: files.length, total: files.length, stage: 'Завершаем…' });
      const summary = SECTIONS.map((s) => ({ title: s.title, items: s.fields.filter((f) => f.type !== 'files').map((f) => [f.label, valueText(f)]) }));
      await fetch('/api/survey', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'finish', id: j.id, summary }) });
      localStorage.removeItem(KEY);
      setSent(true);
    } catch (e) {
      setErr((e as Error).message + '. Проверьте интернет и нажмите «Отправить» ещё раз.');
    } finally {
      setSending(null);
    }
  };

  const total = SECTIONS.length;
  const pct = sent ? 100 : step < 0 ? 0 : Math.round((Math.min(step, total) / total) * 100);

  return (
    <div className="sv" ref={top}>
      <header className="sv-head">
        <div className="logo-mark">ПТО</div>
        <div><b>Цифровой ПТО</b><small>Анкета для внедрения</small></div>
      </header>
      {PREVIEW && <div className="sv-preview">👀 Режим просмотра: поля можно не заполнять, анкета никуда не отправится</div>}
      {step >= 0 && !sent && <div className="sv-prog"><i style={{ width: pct + '%' }} /></div>}

      <main className="sv-main">
        {sent ? (
          <div className="sv-card sv-center">
            <div className="sv-big">✅</div>
            <h1>{PREVIEW ? 'Конец анкеты (просмотр)' : 'Спасибо! Анкета отправлена'}</h1>
            <p>Мы изучим ваши документы и свяжемся с вами в течение одного рабочего дня, чтобы согласовать план внедрения.</p>
            <p className="muted">Если что-то забыли — просто пришлите нам в WhatsApp или Telegram.</p>
          </div>
        ) : step < 0 ? (
          <div className="sv-card">
            <h1>Анкета для внедрения</h1>
            <p className="lead-d">Чтобы настроить систему под вашу компанию — ваши бланки, смету и людей — ответьте на вопросы ниже.</p>
            <ul className="sv-list">
              <li>⏱ Займёт <b>10–15 минут</b></li>
              <li>💾 Ответы сохраняются сами — можно закрыть страницу и вернуться (файлы прикрепите перед отправкой)</li>
              <li>⏭ Поля со звёздочкой * обязательны, остальное можно прислать позже</li>
              <li>📎 Файлы — до 50 МБ каждый: Word, Excel, PDF, фото</li>
              <li>🔒 Документы видим только мы и используем только для настройки системы</li>
            </ul>
            <div className="sv-steps">{SECTIONS.map((s, i) => <span key={s.title}>{s.icon} {i + 1}. {s.title}</span>)}</div>
            <button className="btn big" onClick={() => setStep(0)}>Начать →</button>
          </div>
        ) : step < total ? (
          <div className="sv-card">
            <div className="sv-count">Шаг {step + 1} из {total}</div>
            {PREVIEW && <div className="sv-jump">{SECTIONS.map((x, i) => <button key={x.title} className={i === step ? 'on' : ''} onClick={() => setStep(i)}>{i + 1}</button>)}<button onClick={() => setStep(total)}>✓</button></div>}
            <h1>{SECTIONS[step].icon} {SECTIONS[step].title}</h1>
            <p className="muted">{SECTIONS[step].intro}</p>
            {SECTIONS[step].fields.map((f) => (
              <div className={'sv-field' + (showMiss && 'req' in f && f.req && missing(SECTIONS[step]).includes(f) ? ' bad' : '')} key={f.id}>
                <label>{f.label}{'req' in f && f.req && <span className="req"> *</span>}</label>
                {f.hint && <div className="sv-hint">{f.hint}</div>}
                {(f.type === 'text' || f.type === 'tel') && <input type={f.type} value={str(f.id)} placeholder={f.ph} onChange={(e) => set(f.id, e.target.value)} />}
                {f.type === 'textarea' && <textarea rows={3} value={str(f.id)} placeholder={f.ph} onChange={(e) => set(f.id, e.target.value)} />}
                {f.type === 'choice' && (
                  <div className="sv-opts">
                    {[...f.options, ...(f.other ? ['__other'] : [])].map((o) => (
                      <button type="button" key={o} className={'sv-opt' + (str(f.id) === o ? ' on' : '')} onClick={() => set(f.id, o)}>{o === '__other' ? 'Другое' : o}</button>
                    ))}
                  </div>
                )}
                {f.type === 'multi' && (
                  <div className="sv-opts">
                    {f.options.map((o) => {
                      const on = arr(f.id).includes(o);
                      return <button type="button" key={o} className={'sv-opt' + (on ? ' on' : '')} onClick={() => set(f.id, on ? arr(f.id).filter((x) => x !== o) : [...arr(f.id), o])}>{on ? '✓ ' : ''}{o}</button>;
                    })}
                  </div>
                )}
                {(f.type === 'multi' || f.type === 'choice') && 'other' in f && f.other && (f.type === 'multi' || str(f.id) === '__other') && (
                  <input className="mt-s" placeholder="Своё…" value={str(f.id + '_other')} onChange={(e) => set(f.id + '_other', e.target.value)} />
                )}
                {f.type === 'files' && (
                  <div>
                    <label className="sv-drop">
                      <input type="file" multiple hidden onChange={(e) => {
                        const list = Array.from(e.target.files || []).map((file) => ({ file, field: f.id, label: f.label }));
                        setFiles((x) => [...x, ...list]);
                        e.target.value = '';
                      }} />
                      📎 Выбрать файлы
                    </label>
                    {files.filter((x) => x.field === f.id).map((x) => (
                      <div className="sv-file" key={x.file.name + x.file.size}>
                        <span>📄 {x.file.name} <small className="muted">{mb(x.file.size)}</small></span>
                        <button type="button" className="x" onClick={() => setFiles((all) => all.filter((y) => y !== x))}>✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {err && <div className="alert">{err}</div>}
            <div className="sv-nav">
              <button className="btn ghost" onClick={() => setStep(step - 1)}>← Назад</button>
              <button className="btn" onClick={next}>{step === total - 1 ? 'Проверить ответы →' : 'Дальше →'}</button>
            </div>
          </div>
        ) : (
          <div className="sv-card">
            <h1>Проверьте и отправьте</h1>
            <p className="muted">Нажмите на раздел, чтобы исправить.</p>
            {SECTIONS.map((s, i) => {
              const filled = s.fields.filter((f) => valueText(f));
              return (
                <button key={s.title} className="sv-rev" onClick={() => setStep(i)}>
                  <b>{s.icon} {s.title}</b>
                  {filled.length ? filled.map((f) => <span key={f.id}><i>{f.label}:</i> {valueText(f)}</span>) : <span className="muted">пропущено</span>}
                </button>
              );
            })}
            <div className="muted">Файлов: {files.length}{files.length ? ` · ${mb(files.reduce((a, f) => a + f.file.size, 0))}` : ''}</div>
            {err && <div className="alert">{err}</div>}
            {sending && (
              <div className="sv-sending"><span className="spin" /> {sending.stage}
                {sending.total > 0 && <div className="bar"><i style={{ width: (sending.done / sending.total) * 100 + '%' }} /></div>}
              </div>
            )}
            <div className="sv-nav">
              <button className="btn ghost" disabled={!!sending} onClick={() => setStep(total - 1)}>← Назад</button>
              <button className="btn big" disabled={!!sending} onClick={submit}>📤 Отправить анкету</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
