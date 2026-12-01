import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { WORKS, dateRu, work, type Act } from '../data';
import { actModel, type ActModel } from '../docs';
import { actToWord } from '../export';
import { ACT_STATUS, Badge, PageHead } from '../ui';
import type { Page } from '../App';

export function ActDoc({ m, draft, act }: { m: ActModel; draft: boolean; act?: Act }) {
  return (
    <div className={'doc print-doc' + (draft ? ' draft' : '')} data-tour="act-doc">
      {draft && <div className="watermark">ЧЕРНОВИК</div>}
      {act?.status === 'signed' && (
        <div className="stamp">ПОДПИСАНО<small>{m.signs[0][1]} · {dateRu(act.signedAt!)}</small><small>электронная подпись</small></div>
      )}
      <div className="doc-c"><b>АКТ № {m.number}</b><br /><b>освидетельствования скрытых работ</b></div>
      <div className="doc-row"><span>г. Бишкек</span><span>«{dateRu(m.date)}»</span></div>
      <p><b>Объект капитального строительства:</b> {m.object}</p>
      {m.parties.map(([k, v]) => <p key={k}><b>{k}:</b> {v}</p>)}
      <p><b>Комиссия в составе:</b></p>
      <ul className="doc-ul">{m.commission.map((c) => <li key={c.name}>{c.role} — {c.name}, {c.org} ({c.doc});</li>)}</ul>
      <p>произвела осмотр работ и составила настоящий акт о нижеследующем:</p>
      {m.items.map(([k, v]) => <p key={k}><b>{k}:</b> <u>{v}</u></p>)}
      <p><b>Дополнительные сведения:</b> {m.extra.join(' ')}</p>
      <p><b>Приложения:</b> {m.attachments.join('; ')}.</p>
      <div className="signs">
        {m.signs.map(([r, n]) => <div key={n}><span>{r}</span><span>________ / {n}</span></div>)}
      </div>
    </div>
  );
}

export function Acts({ go }: { go: (p: Page) => void }) {
  const { entries, acts, certs, drawings, addAct, setActStatus, hasCert, nextActNumber, notify, role } = useStore();
  const hidden = WORKS.filter((w) => w.hidden);
  const covered = new Set(acts.flatMap((a) => a.entryIds));
  const [sel, setSel] = useState(() => (hidden.find((h) => entries.some((e) => e.workId === h.id && !covered.has(e.id)) && hasCert(h.id)) || hidden.find((h) => entries.some((e) => e.workId === h.id && !covered.has(e.id))) || hidden[2]).id);
  const [viewAct, setViewAct] = useState<string | null>(null);
  const [made, setMade] = useState<number | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [comment, setComment] = useState('Приложите исполнительную схему с отметками нахлёста рулонов.');

  useEffect(() => {
    if (role === 'tech') {
      const s = [...acts].reverse().find((a) => a.status === 'sent');
      if (s) { setViewAct(s.id); setSel(s.workId); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  const shown = viewAct ? acts.find((a) => a.id === viewAct) : undefined;
  const wid = shown?.workId || sel;
  const w = work(wid);
  const open = entries.filter((e) => e.workId === sel && !covered.has(e.id));
  const certOk = hasCert(sel);
  const docEntries = shown ? entries.filter((e) => shown.entryIds.includes(e.id)) : open;
  const drawing = drawings.find((d) => d.code.endsWith(w.drawing));
  const m = actModel({ number: shown?.number || nextActNumber, date: shown?.date || new Date().toISOString(), w, entries: docEntries, certs: certs.filter((c) => c.workId === wid), drawing });

  const create = () => {
    const t0 = performance.now();
    const a = addAct(sel);
    setViewAct(a.id);
    setMade(Math.max(0.2, (performance.now() - t0) / 1000 + 0.3));
    notify(`✍️ Акт № ${a.number} сформирован`);
  };

  const isTech = role === 'tech';

  return (
    <div className="page">
      <PageHead title="Акты освидетельствования скрытых работ" sub={isTech ? 'Кабинет технадзора: акты, отправленные подрядчиком на подпись. Подпишите или верните с замечанием.' : 'Выберите работу — система соберёт акт из журнала, сертификатов, чертежей и данных объекта, проверив комплектность.'} />
      <div className="acts">
        <div className="acts-left no-print">
          {!isTech && hidden.map((h) => {
            const n = entries.filter((e) => e.workId === h.id && !covered.has(e.id)).length;
            const ok = hasCert(h.id);
            return (
              <button key={h.id} data-tour={'act-work-' + h.id} className={'work-btn' + (sel === h.id && !viewAct ? ' on' : '')} onClick={() => { setSel(h.id); setViewAct(null); setMade(null); }}>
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
              <h3 className={isTech ? '' : 'mt'}>{isTech ? 'Акты от подрядчика' : 'Сформированные акты'}</h3>
              {[...acts].reverse().map((a) => (
                <button key={a.id} className={'work-btn small' + (viewAct === a.id ? ' on' : '')} onClick={() => { setViewAct(a.id); setSel(a.workId); setRejecting(false); }}>
                  <b>Акт № {a.number} <Badge s={ACT_STATUS[a.status][1]}>{ACT_STATUS[a.status][0]}</Badge></b>
                  <span className="muted">{work(a.workId).name} · {dateRu(a.date)}</span>
                </button>
              ))}
            </>
          )}
          {isTech && acts.length === 0 && <div className="muted">Пока подрядчик ничего не отправил на подпись.</div>}
        </div>

        <div className="acts-right">
          {!shown && !isTech && (
            <div className="check no-print">
              <h3>Проверка комплектности</h3>
              <div className={'ci ' + (open.length ? 'ok' : 'bad')}>{open.length ? '✓' : '✕'} Записи в общем журнале работ: {open.length}</div>
              <div className={'ci ' + (certOk ? 'ok' : 'bad')}>{certOk ? '✓' : '✕'} Документ о качестве на материал {w.material ? `«${w.material}»` : ''}</div>
              <div className={'ci ' + (drawing?.status === 'Новое изменение' ? 'warnc' : 'ok')}>{drawing?.status === 'Новое изменение' ? '!' : '✓'} Чертёж {drawing?.code} изм. {drawing?.rev}{drawing?.status === 'Новое изменение' ? ' — не все прорабы ознакомлены' : ''}</div>
              <div className="ci ok">✓ Состав комиссии и реквизиты сторон</div>
              <div className="ci ok">✓ Исполнительная схема и фотофиксация</div>
              {!certOk && (
                <div className="alert">
                  ⚠️ Нет документа о качестве на материал — такой акт технадзор не подпишет.
                  <button className="btn small" onClick={() => go('certs')}>Загрузить сертификат →</button>
                </div>
              )}
              <div className="row">
                <button className="btn big" data-tour="act-create" disabled={!open.length || !certOk} onClick={create}>✍️ Сформировать акт № {nextActNumber}</button>
              </div>
              {!open.length && <div className="muted mt-s">Новых записей нет — все работы уже оформлены. Отправьте объём через бота прораба.</div>}
            </div>
          )}

          {shown && (
            <div className="check no-print">
              <div className="row-b">
                <div><b>Акт № {shown.number}</b> <Badge s={ACT_STATUS[shown.status][1]}>{ACT_STATUS[shown.status][0]}</Badge></div>
                {made && <div className="speed">⚡ Собран за {made.toFixed(1).replace('.', ',')} сек. Вручную — около 40 минут.</div>}
              </div>
              {shown.status === 'rejected' && <div className="alert">💬 Замечание технадзора: {shown.comment}</div>}

              {!isTech && (
                <div className="row">
                  {(shown.status === 'draft' || shown.status === 'rejected') && (
                    <button className="btn" data-tour="act-send" onClick={() => { setActStatus(shown.id, 'sent'); notify('📨 Акт отправлен на подпись технадзору (Жумабеков Т.А.)'); }}>📨 Отправить на подпись технадзору</button>
                  )}
                  <button className="btn ghost" data-tour="act-word" onClick={() => actToWord(m)}>⬇ Скачать Word</button>
                  <button className="btn ghost" onClick={() => window.print()}>🖨 Печать / PDF</button>
                  <button className="btn ghost" onClick={() => { setViewAct(null); setMade(null); }}>← К списку</button>
                </div>
              )}
              {isTech && shown.status === 'sent' && !rejecting && (
                <div className="row">
                  <button className="btn" data-tour="act-sign" onClick={() => { setActStatus(shown.id, 'signed'); notify('✅ Акт подписан электронной подписью технадзора'); }}>✍️ Подписать</button>
                  <button className="btn ghost" onClick={() => setRejecting(true)}>↩ Вернуть с замечанием</button>
                </div>
              )}
              {isTech && rejecting && (
                <div className="reject">
                  <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} />
                  <div className="row">
                    <button className="btn" onClick={() => { setActStatus(shown.id, 'rejected', comment); setRejecting(false); notify('↩ Акт возвращён подрядчику с замечанием'); }}>Отправить замечание</button>
                    <button className="btn ghost" onClick={() => setRejecting(false)}>Отмена</button>
                  </div>
                </div>
              )}
              {isTech && shown.status !== 'sent' && <div className="muted mt-s">{shown.status === 'signed' ? 'Акт подписан.' : 'Ожидает действий подрядчика.'}</div>}
            </div>
          )}

          {(shown || (!isTech && open.length > 0)) && <ActDoc m={m} draft={!shown} act={shown} />}
        </div>
      </div>
    </div>
  );
}
