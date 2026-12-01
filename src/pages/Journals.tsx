import { useState } from 'react';
import { useStore } from '../store';
import { PROJECT, WORKS, dateRu, qtyFmt, work } from '../data';
import { PageHead, Tabs } from '../ui';
import { tableToExcel } from '../export';

type T = 'general' | 'concrete' | 'input';

const SRC: Record<string, string> = { bot: 'Telegram', voice: 'Голосовое', manual: 'Вручную' };

export function Journals() {
  const { entries, certs } = useStore();
  const [tab, setTab] = useState<T>('general');
  const [f, setF] = useState('all');
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  const isFresh = (iso: string) => Date.now() - new Date(iso).getTime() < 1000 * 60 * 15;

  const general = sorted.filter((e) => f === 'all' || e.workId === f);
  const concrete = sorted.filter((e) => work(e.workId).concrete);

  const exportX = () => {
    if (tab === 'general') {
      tableToExcel('ОБЩИЙ ЖУРНАЛ РАБОТ. Раздел 3. Сведения о выполнении работ в процессе строительства',
        ['№ п/п', 'Дата', 'Наименование работ, конструктивные элементы, оси', 'Объём', 'Ед.', 'Условия производства работ', 'Выполнил (ФИО, должность)'],
        [...general].reverse().map((e, i) => [i + 1, dateRu(e.date), `${work(e.workId).name}, оси ${e.axes}`, e.qty, work(e.workId).unit, `t воздуха ${e.temp ?? '—'} °C`, `${e.author}, мастер`]),
        [7, 12, 60, 10, 7, 20, 28], 'Общий_журнал_работ.xlsx');
    } else if (tab === 'concrete') {
      tableToExcel('ЖУРНАЛ БЕТОННЫХ РАБОТ',
        ['Дата', 'Конструкция, оси', 'Класс бетона', 'Объём, м³', 'Поставщик / документ', 't воздуха, °C', 'Прогрев', 'Образцы', 'Ответственный'],
        [...concrete].reverse().map((e) => {
          const c = certs.find((x) => x.workId === e.workId);
          return [dateRu(e.date), `${work(e.workId).name}, оси ${e.axes}`, e.workId === 'prep' ? 'B7,5' : 'B25 W6 F150', e.qty, c ? `${c.maker}, № ${c.batch}` : '—', e.temp ?? '—', e.heating || (e.temp !== undefined && e.temp < 5 ? 'не указан' : 'не требуется'), '3 серии × 3 куба', e.author];
        }),
        [12, 48, 16, 10, 34, 12, 26, 18, 22], 'Журнал_бетонных_работ.xlsx');
    } else {
      tableToExcel('ЖУРНАЛ ВХОДНОГО КОНТРОЛЯ МАТЕРИАЛОВ, ИЗДЕЛИЙ И КОНСТРУКЦИЙ',
        ['№', 'Дата поступления', 'Наименование материала', 'Поставщик', 'Количество', 'Документ о качестве', 'Партия', 'Соответствие ГОСТ', 'Результат контроля'],
        certs.map((c, i) => [i + 1, dateRu(c.date), c.material, c.maker, c.qty, c.doc, c.batch, c.gost, c.result]),
        [5, 14, 36, 24, 12, 30, 14, 18, 18], 'Журнал_входного_контроля.xlsx');
    }
  };

  return (
    <div className="page">
      <PageHead title="Журналы работ" sub="Заполняются сами из отчётов прорабов и загруженных сертификатов. Инженер ПТО только проверяет и выгружает.">
        <button className="btn ghost" data-tour="journal-excel" onClick={exportX}>⬇ Скачать Excel</button>
        <button className="btn ghost" onClick={() => window.print()}>🖨 Печать</button>
      </PageHead>

      <div className="toolbar">
        <Tabs value={tab} onChange={setTab} items={[['general', 'Общий журнал работ'], ['concrete', 'Журнал бетонных работ'], ['input', 'Входной контроль']]} />
        {tab === 'general' && (
          <select value={f} onChange={(e) => setF(e.target.value)}>
            <option value="all">Все виды работ</option>
            {WORKS.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        )}
      </div>

      {tab === 'general' && (
        <>
          <div className="journal-title card print-doc-head">
            <div><b>Общий журнал работ № 1</b> · {PROJECT.short}</div>
            <div className="muted">Разделы: 1 — список ИТР; 2 — специальные журналы; <b>3 — сведения о выполнении работ</b>; 4 — замечания контролирующих органов; 5 — исполнительная документация; 6 — авторский надзор; 7 — сведения о ГСН</div>
          </div>
          <div className="card print-doc" data-tour="journal-table">
            <table className="tbl">
              <thead><tr><th>Дата</th><th>Наименование работ, оси</th><th className="num">Объём</th><th>Условия</th><th>Выполнил</th><th>Источник</th></tr></thead>
              <tbody>
                {general.map((e) => {
                  const w = work(e.workId);
                  const fresh = isFresh(e.date);
                  return (
                    <tr key={e.id} className={fresh ? 'fresh' : ''}>
                      <td>{dateRu(e.date)}</td>
                      <td>{w.name}, оси {e.axes}{fresh && <span className="badge new">новое</span>}</td>
                      <td className="num">{qtyFmt(e.qty)} {w.unit}</td>
                      <td className="muted">{e.temp ?? '—'} °C</td>
                      <td>{e.author}<div className="muted">мастер участка</div></td>
                      <td><span className={'badge ' + (e.source === 'manual' ? '' : 'tg')}>{SRC[e.source]}{e.photos ? ` · 📷${e.photos}` : ''}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'concrete' && (
        <div className="card print-doc">
          <table className="tbl">
            <thead><tr><th>Дата</th><th>Конструкция, оси</th><th>Класс</th><th className="num">Объём</th><th>Поставщик</th><th>t °C</th><th>Прогрев</th><th>Образцы</th></tr></thead>
            <tbody>
              {concrete.map((e) => {
                const c = certs.find((x) => x.workId === e.workId);
                const cold = e.temp !== undefined && e.temp < 5;
                return (
                  <tr key={e.id} className={isFresh(e.date) ? 'fresh' : ''}>
                    <td>{dateRu(e.date)}</td>
                    <td>{work(e.workId).name}, оси {e.axes}</td>
                    <td>{e.workId === 'prep' ? 'B7,5' : 'B25 W6 F150'}</td>
                    <td className="num">{qtyFmt(e.qty)} м³</td>
                    <td>{c ? <>{c.maker}<div className="muted">№ {c.batch}</div></> : <span className="err">нет документа</span>}</td>
                    <td className={cold ? 'cold' : ''}>{e.temp ?? '—'}</td>
                    <td>{e.heating || (cold ? <span className="badge err">не указан</span> : 'не требуется')}</td>
                    <td>3 серии</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="note">❄️ При температуре ниже +5 °C бетонирование ведётся по зимней технологии: прогрев, контроль температуры бетона каждые 2 часа, дополнительные образцы.</div>
        </div>
      )}

      {tab === 'input' && (
        <div className="card print-doc">
          <table className="tbl">
            <thead><tr><th>Дата</th><th>Материал</th><th>Кол-во</th><th>Документ о качестве</th><th>Стандарт</th><th>Результат</th></tr></thead>
            <tbody>
              {[...certs].reverse().map((c) => (
                <tr key={c.id}>
                  <td>{dateRu(c.date)}</td>
                  <td><b>{c.material}</b><div className="muted">{c.maker}</div></td>
                  <td>{c.qty}</td>
                  <td>{c.doc}<div className="muted">№ {c.batch}</div></td>
                  <td>{c.gost}</td>
                  <td><span className="badge ok">{c.result}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
