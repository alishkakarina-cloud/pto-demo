// Настоящие файлы Word и Excel прямо из браузера.
import { AlignmentType, Document, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType, BorderStyle } from 'docx';
import { saveAs } from 'file-saver';
import writeExcelFile from 'write-excel-file/browser';
import { PROJECT, dateRu, qtyFmt } from './data';
import { NDS, PERIOD, SECTIONS, type ActModel, type KsRow } from './docs';

const FONT = 'Times New Roman';
const t = (text: string, o: { bold?: boolean; size?: number; underline?: boolean } = {}) =>
  new TextRun({ text, bold: o.bold, size: o.size ?? 24, font: FONT, underline: o.underline ? {} : undefined });
const p = (children: TextRun[], o: { center?: boolean; after?: number } = {}) =>
  new Paragraph({ children, alignment: o.center ? AlignmentType.CENTER : AlignmentType.JUSTIFIED, spacing: { after: o.after ?? 80 } });

const noBorders = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

export async function actToWord(m: ActModel) {
  const children: (Paragraph | Table)[] = [
    p([t(`АКТ № ${m.number}`, { bold: true, size: 28 })], { center: true, after: 0 }),
    p([t('освидетельствования скрытых работ', { bold: true })], { center: true, after: 200 }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [new TableRow({ children: [
        new TableCell({ borders: noBorders, children: [p([t('г. Бишкек')])] }),
        new TableCell({ borders: noBorders, children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [t(`«${dateRu(m.date)}»`)] })] }),
      ] })],
    }),
    p([t('Объект капитального строительства: ', { bold: true }), t(m.object)], { after: 120 }),
    ...m.parties.map(([k, v]) => p([t(k + ': ', { bold: true }), t(v)])),
    p([t('Комиссия в составе:', { bold: true })], { after: 40 }),
    ...m.commission.map((c) => p([t(`${c.role} — ${c.name}, ${c.org} (${c.doc});`)], { after: 40 })),
    p([t('произвела осмотр работ, выполненных ' + PROJECT.contractor + ', и составила настоящий акт о нижеследующем:')], { after: 120 }),
    ...m.items.map(([k, v]) => p([t(k + ': ', { bold: true }), t(v, { underline: true })], { after: 100 })),
    p([t('Дополнительные сведения: ', { bold: true }), t(m.extra.join(' '))]),
    p([t('Приложения: ', { bold: true }), t(m.attachments.join('; ') + '.')], { after: 300 }),
    ...m.signs.flatMap(([role, name]) => [
      p([t(role, { bold: true })], { after: 0 }),
      p([t(`______________________  ${name}`)], { after: 200 }),
    ]),
  ];
  const doc = new Document({
    sections: [{ properties: { page: { margin: { top: 1000, bottom: 1000, left: 1500, right: 850 } } }, children }],
  });
  saveAs(await Packer.toBlob(doc), `Акт_скрытых_работ_№${m.number}.docx`);
}

/* ─────────── Excel ─────────── */
type Cell = { value?: string | number; fontWeight?: 'bold'; columnSpan?: number; align?: 'left' | 'center' | 'right'; wrap?: boolean; borderStyle?: 'thin'; format?: string; fontSize?: number } | null;
const H = (v: string, span = 1): Cell => ({ value: v, fontWeight: 'bold', columnSpan: span, wrap: true, borderStyle: 'thin', align: 'center' });
const V = (v: string | number, o: Partial<NonNullable<Cell>> = {}): Cell => ({ value: v, wrap: true, borderStyle: 'thin', ...(typeof v === 'number' ? { format: '#,##0.00' } : {}), ...o });
const fill = (cells: Cell[], n: number) => [...cells, ...Array(Math.max(0, n - cells.length)).fill(null)];

async function save(rows: Cell[][], widths: number[], name: string) {
  const n = widths.length;
  await writeExcelFile(rows.map((r) => fill(r, n)) as any, { columns: widths.map((width) => ({ width })) } as any).toFile(name);
}

const head = (title: string, n: number): Cell[][] => [
  [{ value: title, fontWeight: 'bold', columnSpan: n, align: 'center', fontSize: 13 }],
  [{ value: `Инвестор: ${PROJECT.investor}`, columnSpan: n }],
  [{ value: `Заказчик: ${PROJECT.customer}, ${PROJECT.customerReq}`, columnSpan: n }],
  [{ value: `Подрядчик: ${PROJECT.contractor}, ${PROJECT.contractorReq}`, columnSpan: n }],
  [{ value: `Стройка / объект: ${PROJECT.name}, ${PROJECT.address}`, columnSpan: n }],
  [{ value: `Договор подряда ${PROJECT.contract}. Номер документа: ${PERIOD.docNo}. Дата составления: ${dateRu(new Date().toISOString())}. Отчётный период: с ${dateRu(PERIOD.from)} по ${dateRu(PERIOD.to)}`, columnSpan: n, wrap: true }],
  [],
];

export async function ks2ToExcel(rows: KsRow[], period: number, nspRate: number) {
  const n = 7;
  const data: Cell[][] = [
    ...head('АКТ О ПРИЁМКЕ ВЫПОЛНЕННЫХ РАБОТ (форма № КС-2)', n),
    [H('№ п/п'), H('№ позиции по смете'), H('Наименование работ'), H('Ед. изм.'), H('Количество'), H('Цена за единицу, сом'), H('Стоимость, сом')],
    [H('1'), H('2'), H('3'), H('4'), H('5'), H('6'), H('7')],
    ...rows.filter((r) => r.q > 0).map((r, i) => [V(i + 1), V(`${r.w.pos} (${r.w.code})`), V(r.w.name), V(r.w.unit), V(r.q, { format: '#,##0.0' }), V(r.w.price), V(r.sum)]),
    [V('Итого без НДС', { columnSpan: 6, fontWeight: 'bold', align: 'right' }), null, null, null, null, null, V(period, { fontWeight: 'bold' })],
    [V('НДС 12%', { columnSpan: 6, align: 'right' }), null, null, null, null, null, V(period * NDS)],
    [V(`Налог с продаж ${nspRate * 100}%`, { columnSpan: 6, align: 'right' }), null, null, null, null, null, V(period * nspRate)],
    [V('Всего по акту', { columnSpan: 6, fontWeight: 'bold', align: 'right' }), null, null, null, null, null, V(period * (1 + NDS + nspRate), { fontWeight: 'bold' })],
    [],
    [{ value: 'Сдал: ________________ / Сыдыков А.Б.', columnSpan: 3 }, null, null, { value: 'Принял: ________________ / Жумабеков Т.А.', columnSpan: 4 }],
  ];
  await save(data, [7, 16, 52, 8, 12, 16, 18], `КС-2_№${PERIOD.docNo}.xlsx`);
}

export async function ks3ToExcel(rows: KsRow[], nspRate: number) {
  const n = 5;
  const sec = SECTIONS.map((s) => {
    const rs = rows.filter((r) => s.ids.includes(r.w.id));
    return { title: s.title, start: rs.reduce((a, r) => a + r.total * r.w.price, 0), period: rs.reduce((a, r) => a + r.sum, 0) };
  });
  const st = sec.reduce((a, s) => a + s.start, 0);
  const pe = sec.reduce((a, s) => a + s.period, 0);
  const data: Cell[][] = [
    ...head('СПРАВКА О СТОИМОСТИ ВЫПОЛНЕННЫХ РАБОТ И ЗАТРАТ (форма № КС-3)', n),
    [H('№ п/п'), H('Наименование объектов, этапов, видов выполненных работ'), H('С начала проведения работ, сом'), H('С начала года, сом'), H('В том числе за отчётный период, сом')],
    [H('1'), H('2'), H('3'), H('4'), H('5')],
    [V(''), V('Всего работ и затрат, включаемых в стоимость работ', { fontWeight: 'bold' }), V(st), V(st), V(pe)],
    [V(''), V('в том числе:'), V(''), V(''), V('')],
    ...sec.map((s, i) => [V(i + 1), V(s.title), V(s.start), V(s.start), V(s.period)]),
    [V(''), V('Итого', { fontWeight: 'bold' }), V(st), V(st), V(pe)],
    [V(''), V('НДС 12%'), V(st * NDS), V(st * NDS), V(pe * NDS)],
    [V(''), V(`Налог с продаж ${nspRate * 100}%`), V(st * nspRate), V(st * nspRate), V(pe * nspRate)],
    [V(''), V('Всего с учётом налогов', { fontWeight: 'bold' }), V(st * (1 + NDS + nspRate)), V(st * (1 + NDS + nspRate)), V(pe * (1 + NDS + nspRate), { fontWeight: 'bold' })],
    [],
    [{ value: 'Заказчик: ________________ / ______________', columnSpan: 2 }, null, { value: 'Подрядчик: ________________ / Сыдыков А.Б.', columnSpan: 3 }],
  ];
  await save(data, [7, 58, 20, 18, 22], `КС-3_№${PERIOD.docNo}.xlsx`);
}

export async function tableToExcel(title: string, headers: string[], body: (string | number)[][], widths: number[], file: string) {
  const data: Cell[][] = [
    [{ value: title, fontWeight: 'bold', columnSpan: headers.length, fontSize: 13 }],
    [{ value: `Объект: ${PROJECT.name}`, columnSpan: headers.length }],
    [],
    headers.map((h) => H(h)),
    ...body.map((r) => r.map((v) => V(v))),
  ];
  await save(data, widths, file);
}

export const qty = qtyFmt;
