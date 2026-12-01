// Реестр ИД, смета, КС-2/КС-3, панель директора
import { useMemo, useState } from 'react';
import { useStore } from '../store';
import { FIRST_ACT_NUMBER, FOREMEN, PROJECT, WORKS, dateRu, fmt, qtyFmt, som, work } from '../data';
import { NDS, PERIOD, SECTIONS, ksModel } from '../docs';
import { ks2ToExcel, ks3ToExcel, tableToExcel } from '../export';
import { ACT_STATUS, Badge, PageHead, Tabs } from '../ui';
import type { Page } from '../App';

/* ───────── Реестр исполнительной документации ───────── */
export function Registry() {
  const { acts, certs, entries } = useStore();
  type Row = { n: string; name: string; date: string; status: [string, string] };
  const archive: Row[] = [
    ['Разработка грунта в котловане (захватки 1–4)', '2026-04-20'], ['Основание под фундаментную плиту, уплотнение', '2026-05-12'],
    ['Бетонная подготовка B7,5', '2026-06-02'], ['Гидроизоляция фундаментной плиты, оси 1–4', '2026-11-10'],
  ].map(([name, date], i) => ({ n: `Акт № ${i * 3 + 2}${i < 3 ? `–${i * 3 + 4}` : '–14'}`, name, date, status: ['Подписан', 'ok'] as [string, string] }));
  const fresh: Row[] = acts.map((a) => ({ n: `Акт № ${a.number}`, name: work(a.workId).name, date: a.date, status: ACT_STATUS[a.status] }));
  const sections: { title: string; rows: Row[] }[] = [
    { title: '1. Журналы работ', rows: [
      { n: 'ОЖР № 1', name: `Общий журнал работ — ${entries.length} записей за период`, date: '2026-03-15', status: ['Ведётся', 'info'] },
      { n: 'ЖБР № 1', name: 'Журнал бетонных работ', date: '2026-05-20', status: ['Ведётся', 'info'] },
      { n: 'ЖВК № 1', name: `Журнал входного контроля — ${certs.length} поставок`, date: '2026-03-20', status: ['Ведётся', 'info'] },
      { n: 'ЖАН № 1', name: 'Журнал авторского надзора', date: '2026-03-15', status: ['Ведётся', 'info'] },
    ] },
    { title: '2. Акты освидетельствования скрытых работ', rows: [...archive, ...fresh] },
    { title: '3. Исполнительные геодезические схемы', rows: [
      ...acts.map((a) => ({ n: `ИС-${work(a.workId).pos}-${String(a.number).padStart(3, '0')}`, name: `к акту № ${a.number}: ${work(a.workId).name}`, date: a.date, status: ['Готова', 'ok'] as [string, string] })),
      { n: 'ИС-1-001…014', name: 'Схемы к актам № 1–14', date: '2026-11-10', status: ['Готовы', 'ok'] },
    ] },
    { title: '4. Документы о качестве материалов', rows: certs.map((c) => ({ n: c.batch, name: `${c.material} — ${c.doc}`, date: c.date, status: ['В архиве', 'ok'] as [string, string] })) },
    { title: '5. Протоколы лабораторных испытаний', rows: [
      { n: 'Л-114', name: 'Испытание сварных соединений арматуры', date: '2026-11-27', status: ['Получен', 'ok'] },
      { n: 'Л-121', name: 'Прочность бетона плиты B25, образцы 7 сут. (оси 1–4)', date: '2026-12-04', status: ['Ожидается', 'warn'] },
      { n: 'Л-—', name: 'Прочность бетона плиты B25, образцы 28 сут. (оси 1–4)', date: '2026-12-25', status: ['Ожидается', 'warn'] },
    ] },
  ];
  const all = sections.flatMap((s) => s.rows);
  const ready = all.filter((r) => ['ok', 'info'].includes(r.status[1])).length;

  const exportX = () => tableToExcel('РЕЕСТР ИСПОЛНИТЕЛЬНОЙ ДОКУМЕНТАЦИИ', ['Раздел', '№ документа', 'Наименование', 'Дата', 'Статус'],
    sections.flatMap((s) => s.rows.map((r) => [s.title, r.n, r.name, dateRu(r.date), r.status[0]])), [34, 16, 60, 12, 18], 'Реестр_ИД.xlsx');

  return (
    <div className="page">
      <PageHead title="Реестр исполнительной документации" sub="Комплект документов для передачи заказчику и для приёмки объекта. Собирается сам: видно, что готово, что на подписи и чего не хватает.">
        <button className="btn ghost" onClick={exportX}>⬇ Скачать реестр Excel</button>
      </PageHead>
      <div className="kpis three">
        <div className="kpi"><span>Документов в реестре</span><b>{all.length}</b></div>
        <div className="kpi"><span>Готово / подписано</span><b>{ready}</b><div className="bar"><i style={{ width: (ready / all.length) * 100 + '%' }} /></div></div>
        <div className="kpi"><span>Ждёт подписи или результата</span><b>{all.length - ready}</b></div>
      </div>
      {sections.map((s) => (
        <div className="card" key={s.title}>
          <h3>{s.title}</h3>
          <table className="tbl">
            <tbody>
              {s.rows.map((r, i) => (
                <tr key={i}><td style={{ width: 150 }}><b>{r.n}</b></td><td>{r.name}</td><td style={{ width: 110 }}>{dateRu(r.date)}</td><td style={{ width: 210 }}><Badge s={r.status[1]}>{r.status[0]}</Badge></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

/* ───────── Смета и объёмы ───────── */
export function Smeta() {
  const { doneThisPeriod } = useStore();
  const rows = WORKS.map((w) => {
    const f = w.prevDone + doneThisPeriod(w.id);
    return { w, f, pct: (f / w.plan) * 100, left: w.plan - f };
  });
  const total = WORKS.reduce((a, w) => a + w.plan * w.price, 0);
  const done = rows.reduce((a, r) => a + Math.min(r.f, r.w.plan) * r.w.price, 0);
  return (
    <div className="page">
      <PageHead title="Смета и контроль объёмов" sub="Локальная смета к договору: план по каждой позиции, сколько выполнено по журналу, сколько осталось. Превышение сметы видно сразу — до того, как оно попадёт в КС-2." />
      <div className="kpis three">
        <div className="kpi"><span>Сметная стоимость (без НДС)</span><b>{som(total)}</b></div>
        <div className="kpi"><span>Выполнено с начала работ</span><b>{som(done)}</b></div>
        <div className="kpi"><span>Остаток по смете</span><b>{som(total - done)}</b></div>
      </div>
      <div className="card">
        <table className="tbl">
          <thead><tr><th>Поз.</th><th>Шифр</th><th>Наименование</th><th className="num">По смете</th><th className="num">Выполнено</th><th className="num">Остаток</th><th style={{ width: 160 }}>%</th><th className="num">Цена, сом</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.w.id} className={r.left < 0 ? 'over' : ''}>
                <td>{r.w.pos}</td><td className="muted">{r.w.code}</td><td>{r.w.name}</td>
                <td className="num">{qtyFmt(r.w.plan)} {r.w.unit}</td>
                <td className="num">{qtyFmt(r.f)}</td>
                <td className={'num ' + (r.left < 0 ? 'err' : '')}>{qtyFmt(r.left)}</td>
                <td><div className="bar"><i style={{ width: Math.min(100, r.pct) + '%' }} className={r.pct >= 100 ? 'full' : ''} /></div><small className="muted">{fmt(r.pct, 0)}%</small></td>
                <td className="num">{fmt(r.w.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ───────── КС-2 / КС-3 ───────── */
export function KS() {
  const { doneThisPeriod } = useStore();
  const [tab, setTab] = useState<'ks2' | 'ks3'>('ks2');
  const [nsp, setNsp] = useState(0.02);
  const { rows, period, fromStart, tax } = ksModel(doneThisPeriod, nsp);
  const over = rows.filter((r) => r.over);
  const tp = tax(period);
  const ts = tax(fromStart);
  const sec = SECTIONS.map((s) => {
    const rs = rows.filter((r) => s.ids.includes(r.w.id));
    return { title: s.title, start: rs.reduce((a, r) => a + r.total * r.w.price, 0), period: rs.reduce((a, r) => a + r.sum, 0) };
  });

  return (
    <div className="page">
      <PageHead title="КС-2 и КС-3 за отчётный период" sub="Объёмы — из общего журнала работ, цены — из сметы к договору. Документы для оплаты от заказчика собираются автоматически.">
        <button className="btn" data-tour="ks-excel" onClick={() => (tab === 'ks2' ? ks2ToExcel(rows, period, nsp) : ks3ToExcel(rows, nsp))}>⬇ Скачать Excel</button>
        <button className="btn ghost" onClick={() => window.print()}>🖨 Печать</button>
      </PageHead>
      <div className="toolbar no-print">
        <Tabs value={tab} onChange={setTab} items={[['ks2', 'КС-2 Акт о приёмке'], ['ks3', 'КС-3 Справка о стоимости']]} />
        <label className="nsp">Налог с продаж:
          <select value={nsp} onChange={(e) => setNsp(+e.target.value)}>
            <option value={0}>0%</option><option value={0.01}>1%</option><option value={0.02}>2%</option><option value={0.03}>3%</option>
          </select>
        </label>
      </div>
      {over.length > 0 && <div className="alert no-print">⚠️ Превышение объёмов по смете: {over.map((r) => r.w.name).join(', ')}. Нужно дополнительное соглашение с заказчиком.</div>}

      <div className="doc wide print-doc">
        <div className="ks-head">
          <div><span>Инвестор</span><b>{PROJECT.investor}</b></div>
          <div><span>Заказчик</span><b>{PROJECT.customer}, {PROJECT.customerReq}</b></div>
          <div><span>Подрядчик</span><b>{PROJECT.contractor}, {PROJECT.contractorReq}</b></div>
          <div><span>Стройка</span><b>{PROJECT.name}</b></div>
          <div><span>Объект</span><b>{PROJECT.address}</b></div>
          <div><span>Договор подряда</span><b>{PROJECT.contract}</b></div>
        </div>
        <table className="tbl doc-tbl ks-meta">
          <thead><tr><th>Номер документа</th><th>Дата составления</th><th colSpan={2}>Отчётный период</th></tr></thead>
          <tbody><tr><td>{PERIOD.docNo}</td><td>{dateRu(new Date().toISOString())}</td><td>с {dateRu(PERIOD.from)}</td><td>по {dateRu(PERIOD.to)}</td></tr></tbody>
        </table>
        <div className="doc-c"><b>{tab === 'ks2' ? 'АКТ О ПРИЁМКЕ ВЫПОЛНЕННЫХ РАБОТ' : 'СПРАВКА О СТОИМОСТИ ВЫПОЛНЕННЫХ РАБОТ И ЗАТРАТ'}</b><br /><small>(форма № {tab === 'ks2' ? 'КС-2' : 'КС-3'})</small></div>

        {tab === 'ks2' ? (
          <table className="tbl doc-tbl">
            <thead>
              <tr><th>№ п/п</th><th>№ позиции по смете</th><th>Наименование работ</th><th>Ед. изм.</th><th>Количество</th><th>Цена за ед., сом</th><th>Стоимость, сом</th></tr>
              <tr className="nums"><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th></tr>
            </thead>
            <tbody>
              {rows.filter((r) => r.q > 0).map((r, i) => (
                <tr key={r.w.id} className={r.over ? 'over' : ''}>
                  <td>{i + 1}</td><td>{r.w.pos}<div className="muted">{r.w.code}</div></td><td>{r.w.name}</td><td>{r.w.unit}</td>
                  <td className="num">{qtyFmt(r.q)}</td><td className="num">{fmt(r.w.price)}</td><td className="num">{fmt(r.sum, 2)}</td>
                </tr>
              ))}
              <tr className="sum"><td colSpan={6}>Итого без НДС</td><td className="num">{fmt(period, 2)}</td></tr>
              <tr className="sum"><td colSpan={6}>НДС 12%</td><td className="num">{fmt(tp.nds, 2)}</td></tr>
              <tr className="sum"><td colSpan={6}>Налог с продаж {nsp * 100}%</td><td className="num">{fmt(tp.nsp, 2)}</td></tr>
              <tr className="sum big"><td colSpan={6}>Всего по акту</td><td className="num">{fmt(tp.all, 2)}</td></tr>
            </tbody>
          </table>
        ) : (
          <table className="tbl doc-tbl">
            <thead>
              <tr><th rowSpan={2}>№ п/п</th><th rowSpan={2}>Наименование объектов, этапов, видов работ</th><th colSpan={3}>Стоимость выполненных работ и затрат, сом</th></tr>
              <tr><th>с начала проведения работ</th><th>с начала года</th><th>в т.ч. за отчётный период</th></tr>
            </thead>
            <tbody>
              <tr><td></td><td><b>Всего работ и затрат, включаемых в стоимость работ</b></td><td className="num">{fmt(fromStart, 2)}</td><td className="num">{fmt(fromStart, 2)}</td><td className="num">{fmt(period, 2)}</td></tr>
              <tr><td></td><td className="muted">в том числе:</td><td /><td /><td /></tr>
              {sec.map((s, i) => <tr key={s.title}><td>{i + 1}</td><td>{s.title}</td><td className="num">{fmt(s.start, 2)}</td><td className="num">{fmt(s.start, 2)}</td><td className="num">{fmt(s.period, 2)}</td></tr>)}
              <tr className="sum"><td colSpan={2}>Итого</td><td className="num">{fmt(fromStart, 2)}</td><td className="num">{fmt(fromStart, 2)}</td><td className="num">{fmt(period, 2)}</td></tr>
              <tr className="sum"><td colSpan={2}>НДС 12%</td><td className="num">{fmt(ts.nds, 2)}</td><td className="num">{fmt(ts.nds, 2)}</td><td className="num">{fmt(tp.nds, 2)}</td></tr>
              <tr className="sum"><td colSpan={2}>Налог с продаж {nsp * 100}%</td><td className="num">{fmt(ts.nsp, 2)}</td><td className="num">{fmt(ts.nsp, 2)}</td><td className="num">{fmt(tp.nsp, 2)}</td></tr>
              <tr className="sum big"><td colSpan={2}>Всего с учётом налогов</td><td className="num">{fmt(ts.all, 2)}</td><td className="num">{fmt(ts.all, 2)}</td><td className="num">{fmt(tp.all, 2)}</td></tr>
            </tbody>
          </table>
        )}
        <div className="signs two">
          <div>{tab === 'ks2' ? 'Сдал (подрядчик)' : 'Подрядчик'}<span>________ / Сыдыков А.Б.</span><small>М.П.</small></div>
          <div>{tab === 'ks2' ? 'Принял (заказчик)' : 'Заказчик'}<span>________ / Жумабеков Т.А.</span><small>М.П.</small></div>
        </div>
      </div>
      <div className="note no-print">Формы КС-2 и КС-3 применяются по условиям договора подряда. НДС — 12%. Ставку налога с продаж выберите по вашему виду деятельности (уточняет бухгалтер). Сумма прописью, накладные и сметная прибыль добавляются по шаблону сметы вашей компании.</div>
    </div>
  );
}

/* ───────── Панель директора ───────── */
export function Dashboard({ go }: { go: (p: Page) => void }) {
  const { entries, acts, certs, requests, prescriptions, drawings, doneThisPeriod, hasCert } = useStore();
  const covered = new Set(acts.flatMap((a) => a.entryIds));
  const total = WORKS.reduce((a, w) => a + w.plan * w.price, 0);
  const done = WORKS.reduce((a, w) => a + Math.min(w.plan, w.prevDone + doneThisPeriod(w.id)) * w.price, 0);
  const period = WORKS.reduce((a, w) => a + doneThisPeriod(w.id) * w.price, 0);
  const autoEntries = entries.filter((e) => e.source !== 'manual').length;
  const hours = Math.round(acts.length * 0.6 + autoEntries * 0.3 + certs.length * 0.2 + 14);
  const today = new Date(new Date().toDateString());

  const alerts = useMemo(() => {
    const a: { t: string; p: Page; lvl: 'err' | 'warn' }[] = [];
    prescriptions.filter((p) => p.status === 'open').forEach((p) => {
      const late = new Date(p.deadline) < today;
      a.push({ t: `Предписание ${p.number}${late ? ' просрочено' : ` — срок ${dateRu(p.deadline)}`}: ${p.text.slice(0, 60)}…`, p: 'prescriptions', lvl: late ? 'err' : 'warn' });
    });
    WORKS.filter((w) => !hasCert(w.id) && entries.some((e) => e.workId === w.id)).forEach((w) => a.push({ t: `Нет документа о качестве: ${w.material}`, p: 'certs', lvl: 'err' }));
    acts.filter((x) => x.status === 'sent').forEach((x) => a.push({ t: `Акт № ${x.number} ждёт подписи технадзора`, p: 'acts', lvl: 'warn' }));
    acts.filter((x) => x.status === 'rejected').forEach((x) => a.push({ t: `Акт № ${x.number} возвращён с замечанием`, p: 'acts', lvl: 'err' }));
    WORKS.filter((w) => w.hidden).forEach((w) => {
      const n = entries.filter((e) => e.workId === w.id && !covered.has(e.id)).length;
      if (n) a.push({ t: `Оформить акт скрытых работ: ${w.name.split(' ').slice(0, 4).join(' ')}… (${n} зап.)`, p: 'acts', lvl: 'warn' });
    });
    drawings.filter((d) => d.ack.length < FOREMEN.length).forEach((d) => a.push({ t: `Изменение ${d.code} изм. ${d.rev}: ознакомлены ${d.ack.length} из ${FOREMEN.length} прорабов`, p: 'drawings', lvl: 'warn' }));
    requests.filter((r) => r.status === 'new').forEach((r) => a.push({ t: `Новая заявка: ${r.material} — ${qtyFmt(r.qty)} ${r.unit}`, p: 'requests', lvl: 'warn' }));
    WORKS.filter((w) => w.prevDone + doneThisPeriod(w.id) > w.plan).forEach((w) => a.push({ t: `Превышение сметы: ${w.name}`, p: 'smeta', lvl: 'err' }));
    return a;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, acts, certs, requests, prescriptions, drawings]);

  return (
    <div className="page">
      <PageHead title="Панель директора" sub={`${PROJECT.short} · ${PROJECT.address}`} />
      <div className="kpis" data-tour="dash-kpis">
        <div className="kpi"><span>Готовность объекта (по стоимости)</span><b>{fmt((done / total) * 100, 1)}%</b><div className="bar"><i style={{ width: `${(done / total) * 100}%` }} /></div></div>
        <div className="kpi"><span>Выполнено за период</span><b>{som(period)}</b><small>без налогов · с НДС {som(period * (1 + NDS))}</small></div>
        <div className="kpi"><span>Акты скрытых работ</span><b>{FIRST_ACT_NUMBER - 1 + acts.filter((a) => a.status === 'signed').length} <small>подписано</small></b><small>{acts.filter((a) => a.status === 'sent').length} на подписи · {acts.filter((a) => a.status === 'draft').length} черновиков</small></div>
        <div className="kpi accent"><span>Сэкономлено времени ПТО</span><b>≈ {hours} ч</b><small>оценка за период</small></div>
      </div>
      <div className="grid2">
        <div>
          <div className="card" data-tour="dash-alerts">
            <h3>Требует внимания {alerts.length > 0 && <span className="badge err">{alerts.length}</span>}</h3>
            {alerts.length === 0 && <div className="muted">Всё в порядке 👍</div>}
            {alerts.map((a, i) => <button key={i} className={'al ' + a.lvl} onClick={() => go(a.p)}>{a.lvl === 'err' ? '🔴' : '🟡'} {a.t}</button>)}
          </div>
          <div className="card">
            <h3>Выполнение по видам работ</h3>
            {WORKS.map((w) => {
              const f = w.prevDone + doneThisPeriod(w.id);
              const pct = Math.min(100, (f / w.plan) * 100);
              return (
                <div className="prog" key={w.id}>
                  <div className="prog-h"><span>{w.name}</span><span className="muted">{qtyFmt(f)} / {fmt(w.plan)} {w.unit}</span></div>
                  <div className="bar"><i style={{ width: pct + '%' }} className={pct >= 100 ? 'full' : ''} /></div>
                </div>
              );
            })}
          </div>
        </div>
        <div>
          <div className="card">
            <h3>Документы</h3>
            <div className="minis">
              <button onClick={() => go('journals')}><b>{entries.length}</b><span>записей в журнале за период</span></button>
              <button onClick={() => go('certs')}><b>{certs.length}</b><span>документов о качестве</span></button>
              <button onClick={() => go('requests')}><b>{requests.filter((r) => r.status !== 'delivered').length}</b><span>заявок в работе</span></button>
              <button onClick={() => go('prescriptions')}><b>{prescriptions.filter((p) => p.status !== 'closed').length}</b><span>открытых предписаний</span></button>
            </div>
          </div>
          <div className="card">
            <h3>Последние события</h3>
            {[...entries].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7).map((e) => (
              <div className="ev" key={e.id}>
                <span className="muted">{dateRu(e.date)}</span>
                <span><b>{e.author.split(' ')[0]}</b>: {work(e.workId).name.toLowerCase().split(' ').slice(0, 4).join(' ')} — {qtyFmt(e.qty)} {work(e.workId).unit}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
