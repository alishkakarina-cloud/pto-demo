// Модели документов: одни и те же данные идут и на экран, и в Word/Excel.
import { PROJECT, WORKS, dateRu, qtyFmt, type Cert, type Drawing, type Entry, type Work } from './data';

export const NDS = 0.12; // НДС, ст. 254 НК КР
export const NORM_ORG = 'СНиП КР 12-02:2017 «Организация строительства»';

export type ActModel = {
  number: number;
  date: string;
  object: string;
  parties: [string, string][];
  commission: { role: string; name: string; org: string; doc: string }[];
  items: [string, string][];
  extra: string[];
  attachments: string[];
  signs: [string, string][];
};

export function actModel(p: { number: number; date: string; w: Work; entries: Entry[]; certs: Cert[]; drawing?: Drawing }): ActModel {
  const { w, entries, certs, drawing } = p;
  const qty = entries.reduce((a, e) => a + e.qty, 0);
  const axes = entries.map((e) => e.axes).join('; ');
  const dates = entries.map((e) => e.date).sort();
  const photos = entries.reduce((a, e) => a + (e.photos || 0), 0);
  const P = PROJECT.people;
  const schemeNo = `ИС-${w.pos}-${String(p.number).padStart(3, '0')}`;
  const draw = drawing ? `${drawing.code} «${drawing.name}», изм. ${drawing.rev} от ${dateRu(drawing.date)}` : `${PROJECT.cipher}-${w.drawing}`;
  const docs = [
    `исполнительная геодезическая схема № ${schemeNo}`,
    `записи общего журнала работ (раздел 3) за ${dates.length ? dateRu(dates[0]) + '–' + dateRu(dates[dates.length - 1]) : '—'}`,
    `фотофиксация — ${photos} фото`,
  ];
  if (w.id === 'rebar') docs.push('протокол испытания сварных соединений № Л-114 от 27.11.2026');
  if (w.concrete) docs.push('протокол испытания контрольных образцов бетона (7 сут.)');
  return {
    number: p.number,
    date: p.date,
    object: `${PROJECT.name}, ${PROJECT.address}`,
    parties: [
      ['Застройщик (технический заказчик)', `${PROJECT.customer}, ${PROJECT.customerReq}`],
      ['Лицо, осуществляющее строительство (подрядчик)', `${PROJECT.contractor}, ${PROJECT.contractorReq}`],
      ['Лицо, осуществившее подготовку проектной документации', `${PROJECT.designer}`],
    ],
    commission: [P.tech, P.contractor, P.designer],
    items: [
      ['1. К освидетельствованию предъявлены следующие работы', `${w.name}, в осях ${axes || '—'}, объём ${qtyFmt(qty)} ${w.unit}`],
      ['2. Работы выполнены по проектной документации', draw],
      ['3. При выполнении работ применены', certs.length ? certs.map((c) => `${c.material} — ${c.doc} № ${c.batch} от ${dateRu(c.date)}, ${c.gost}`).join('; ') : '— (сертификат не предъявлен)'],
      ['4. Предъявлены документы, подтверждающие соответствие работ предъявляемым к ним требованиям', docs.join('; ')],
      ['5. Даты', `начала работ: ${dates[0] ? dateRu(dates[0]) : '—'}; окончания работ: ${dates.length ? dateRu(dates[dates.length - 1]) : '—'}`],
      ['6. Работы выполнены в соответствии с', `проектной документацией ${PROJECT.cipher}, ${w.norm}, ${NORM_ORG}`],
      ['7. Разрешается производство последующих работ по', w.next || '—'],
    ],
    extra: [`Акт составлен в 3 (трёх) экземплярах, имеющих одинаковую силу: заказчику, подрядчику, проектной организации.`],
    attachments: [`Исполнительная схема № ${schemeNo}`, ...certs.map((c) => `${c.doc} № ${c.batch}`), 'Фотоматериалы'],
    signs: [
      [P.tech.role, P.tech.name],
      [P.contractor.role, P.contractor.name],
      [P.designer.role, P.designer.name],
    ],
  };
}

export const SECTIONS = [
  { title: 'Подземная часть. Земляные работы и фундаментная плита', ids: ['earth', 'prep', 'hydro', 'rebar', 'slab'] },
  { title: 'Монолитный каркас 1–3 этажа', ids: ['columns', 'floors'] },
  { title: 'Наружные стены', ids: ['masonry'] },
];

export const PERIOD = { from: '2026-11-23', to: '2026-12-02', docNo: 9 };

export type KsRow = { w: Work; q: number; sum: number; total: number; over: boolean };

export function ksModel(done: (id: string) => number, nspRate: number) {
  const rows: KsRow[] = WORKS.map((w) => {
    const q = done(w.id);
    return { w, q, sum: q * w.price, total: w.prevDone + q, over: w.prevDone + q > w.plan };
  });
  const period = rows.reduce((a, r) => a + r.sum, 0);
  const fromStart = rows.reduce((a, r) => a + r.total * r.w.price, 0);
  const tax = (base: number) => {
    const nds = base * NDS;
    const nsp = base * nspRate;
    return { nds, nsp, all: base + nds + nsp };
  };
  return { rows, period, fromStart, tax };
}
