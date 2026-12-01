// Демо-данные. Все компании, люди и объекты — вымышленные.

export type Work = {
  id: string;
  pos: number; // № позиции по смете
  code: string; // шифр расценки
  name: string;
  unit: string;
  price: number; // сом за единицу (сметная цена в текущих ценах)
  plan: number; // объём по смете
  prevDone: number; // выполнено и закрыто КС-2 в прошлых периодах
  hidden: boolean; // скрытая работа → нужен акт
  concrete?: boolean; // попадает в журнал бетонных работ
  norm: string;
  material?: string;
  next?: string;
  drawing: string;
};

export type Entry = {
  id: string;
  date: string;
  workId: string;
  qty: number;
  axes: string;
  author: string;
  source: 'bot' | 'manual' | 'voice';
  photos?: number;
  temp?: number; // температура воздуха, °C
  heating?: string; // способ прогрева бетона зимой
};

export type Cert = {
  id: string;
  material: string;
  maker: string;
  batch: string;
  date: string;
  doc: string;
  gost: string;
  workId: string;
  qty: string; // поступило
  result: 'соответствует' | 'не соответствует';
};

export type ActStatus = 'draft' | 'sent' | 'signed' | 'rejected';
export type Act = {
  id: string;
  number: number;
  workId: string;
  date: string;
  entryIds: string[];
  status: ActStatus;
  comment?: string;
  signedAt?: string;
};

export type ReqStatus = 'new' | 'approved' | 'ordered' | 'delivered';
export type MatRequest = {
  id: string;
  date: string;
  material: string;
  qty: number;
  unit: string;
  needBy: string;
  author: string;
  status: ReqStatus;
  workId?: string;
};

export type Prescription = {
  id: string;
  number: string;
  date: string;
  author: string;
  text: string;
  deadline: string;
  workId: string;
  status: 'open' | 'fixed' | 'closed';
};

export type Drawing = {
  id: string;
  code: string;
  name: string;
  rev: number;
  date: string;
  status: 'В производство работ' | 'Аннулирован' | 'Новое изменение';
  ack: string[]; // кто ознакомлен
};

export const PROJECT = {
  name: 'Многоквартирный жилой дом с подземным паркингом «Ала-Тоо Резиденс», блок А',
  short: 'ЖК «Ала-Тоо Резиденс», блок А',
  address: 'Кыргызская Республика, г. Бишкек, Октябрьский район, ул. Примерная, 15',
  investor: 'ОсОО «Демо Инвест»',
  customer: 'ОсОО «Демо Девелопмент»',
  customerReq: 'ИНН 01234567890123, ОКПО 12345678, г. Бишкек',
  contractor: 'ОсОО «Курулуш Демо»',
  contractorReq: 'ИНН 02345678901234, ОКПО 23456789, г. Бишкек',
  designer: 'ОсОО «Проект Демо»',
  contract: '№ 17/2026 от 10.03.2026',
  cipher: '26-017',
  people: {
    tech: { role: 'Представитель технического надзора заказчика', name: 'Жумабеков Т.А.', org: 'ОсОО «Демо Девелопмент»', doc: 'приказ № 12-П от 11.03.2026' },
    contractor: { role: 'Представитель подрядчика (производитель работ)', name: 'Сыдыков А.Б.', org: 'ОсОО «Курулуш Демо»', doc: 'приказ № 8 от 12.03.2026' },
    designer: { role: 'Представитель проектной организации (авторский надзор)', name: 'Осмонова Г.К.', org: 'ОсОО «Проект Демо»', doc: 'приказ № 3-АН от 15.03.2026' },
    pto: { role: 'Инженер ПТО', name: 'Касымова Н.Р.' },
    director: { role: 'Директор', name: 'Алиев Э.М.' },
  },
};

export const FOREMEN = ['Айбек Сыдыков', 'Нурлан Абдыкадыров', 'Бакыт Токтогулов'];

export const WORKS: Work[] = [
  { id: 'earth', pos: 1, code: 'Е01-01-013-14', name: 'Разработка грунта в котловане экскаватором с погрузкой в автосамосвалы, группа грунтов 2', unit: 'м³', price: 450, plan: 3200, prevDone: 3200, hidden: true, norm: 'СНиП 3.02.01-87 «Земляные сооружения, основания и фундаменты»', next: 'устройство бетонной подготовки', drawing: 'КЖ0' },
  { id: 'prep', pos: 2, code: 'Е06-01-001-01', name: 'Устройство бетонной подготовки из бетона B7,5 толщиной 100 мм', unit: 'м³', price: 7800, plan: 86, prevDone: 86, hidden: true, concrete: true, norm: 'СНиП 3.03.01-87 «Несущие и ограждающие конструкции»', material: 'Бетон B7,5', next: 'гидроизоляция фундаментной плиты', drawing: 'КЖ1' },
  { id: 'hydro', pos: 3, code: 'Е08-01-003-07', name: 'Гидроизоляция фундаментной плиты наплавляемыми материалами в 2 слоя', unit: 'м²', price: 1100, plan: 1200, prevDone: 300, hidden: true, norm: 'СНиП 3.04.01-87 «Изоляционные и отделочные покрытия»', material: 'Гидроизоляция наплавляемая', next: 'устройство защитной стяжки и армирование фундаментной плиты', drawing: 'КЖ1' },
  { id: 'rebar', pos: 4, code: 'Е06-01-001-17', name: 'Армирование фундаментной плиты арматурой класса A500С', unit: 'т', price: 95000, plan: 64, prevDone: 18, hidden: true, norm: 'СНиП 3.03.01-87 «Несущие и ограждающие конструкции»', material: 'Арматура A500С', next: 'бетонирование фундаментной плиты', drawing: 'КЖ1' },
  { id: 'slab', pos: 5, code: 'Е06-01-001-16', name: 'Бетонирование фундаментной плиты бетоном B25 W6 F150', unit: 'м³', price: 9500, plan: 690, prevDone: 120, hidden: false, concrete: true, norm: 'СНиП 3.03.01-87', material: 'Бетон B25 W6', drawing: 'КЖ1' },
  { id: 'columns', pos: 6, code: 'Е06-01-026-01', name: 'Устройство монолитных колонн B25 (1–3 этаж)', unit: 'м³', price: 12500, plan: 96, prevDone: 0, hidden: false, concrete: true, norm: 'СНиП 3.03.01-87', drawing: 'КЖ2' },
  { id: 'floors', pos: 7, code: 'Е06-01-041-01', name: 'Устройство монолитных перекрытий B25 (1–3 этаж)', unit: 'м³', price: 11800, plan: 540, prevDone: 0, hidden: false, concrete: true, norm: 'СНиП 3.03.01-87', drawing: 'КЖ2' },
  { id: 'masonry', pos: 8, code: 'Е08-04-001-02', name: 'Кладка наружных стен из газобетонных блоков D500', unit: 'м³', price: 6200, plan: 410, prevDone: 0, hidden: false, norm: 'СНиП II-22-81*', material: 'Блок газобетонный D500', drawing: 'АР' },
];

const d = (s: string, h = 18) => new Date(`${s}T${String(h).padStart(2, '0')}:00:00`).toISOString();

export const INITIAL_ENTRIES: Entry[] = [
  { id: 'e1', date: d('2026-11-23'), workId: 'hydro', qty: 180, axes: '1–4 / А–В', author: 'Айбек Сыдыков', source: 'bot', photos: 3, temp: 4 },
  { id: 'e2', date: d('2026-11-24'), workId: 'hydro', qty: 210, axes: '4–8 / А–В', author: 'Айбек Сыдыков', source: 'bot', photos: 2, temp: 3 },
  { id: 'e3', date: d('2026-11-25'), workId: 'rebar', qty: 6.4, axes: '1–4 / А–В', author: 'Нурлан Абдыкадыров', source: 'bot', photos: 4, temp: 2 },
  { id: 'e4', date: d('2026-11-26'), workId: 'rebar', qty: 7.1, axes: '4–8 / А–В', author: 'Нурлан Абдыкадыров', source: 'voice', photos: 3, temp: 1 },
  { id: 'e5', date: d('2026-11-27'), workId: 'slab', qty: 96, axes: '1–4 / А–В', author: 'Бакыт Токтогулов', source: 'bot', photos: 5, temp: -2, heating: 'Греющий провод ПНСВ' },
  { id: 'e6', date: d('2026-11-28'), workId: 'rebar', qty: 5.8, axes: '8–12 / А–В', author: 'Нурлан Абдыкадыров', source: 'manual', temp: -1 },
  { id: 'e7', date: d('2026-11-30'), workId: 'slab', qty: 104, axes: '4–8 / А–В', author: 'Бакыт Токтогулов', source: 'bot', photos: 6, temp: -4, heating: 'Греющий провод ПНСВ' },
  { id: 'e8', date: d('2026-12-01'), workId: 'hydro', qty: 170, axes: '8–12 / А–В', author: 'Айбек Сыдыков', source: 'bot', photos: 2, temp: -3 },
];

export const INITIAL_CERTS: Cert[] = [
  { id: 'c1', material: 'Арматура A500С Ø16', maker: 'ОсОО «Металл Демо»', batch: 'П-2611/04', date: '2026-11-12', doc: 'Сертификат качества (документ о качестве)', gost: 'ГОСТ 34028-2016', workId: 'rebar', qty: '24,0 т', result: 'соответствует' },
  { id: 'c2', material: 'Бетонная смесь B25 W6 F150 П4', maker: 'ОсОО «Бетон Демо»', batch: 'Б-1127/88', date: '2026-11-27', doc: 'Документ о качестве бетонной смеси', gost: 'ГОСТ 7473-2010', workId: 'slab', qty: '200 м³', result: 'соответствует' },
  { id: 'c3', material: 'Бетонная смесь B7,5', maker: 'ОсОО «Бетон Демо»', batch: 'Б-1103/12', date: '2026-11-03', doc: 'Документ о качестве бетонной смеси', gost: 'ГОСТ 7473-2010', workId: 'prep', qty: '86 м³', result: 'соответствует' },
];

export const SAMPLE_FILES: (Omit<Cert, 'id'> & { file: string })[] = [
  { file: 'Сертификат_гидроизоляция_ИзолДемо.pdf', material: 'Гидроизоляция наплавляемая ЭПП 4,0', maker: 'ОсОО «Изол Демо»', batch: 'Г-1118/21', date: '2026-11-18', doc: 'Сертификат соответствия', gost: 'ГОСТ 30547-97', workId: 'hydro', qty: '1 100 м²', result: 'соответствует' },
  { file: 'Паспорт_арматура_партия_2.pdf', material: 'Арматура A500С Ø12', maker: 'ОсОО «Металл Демо»', batch: 'П-2611/19', date: '2026-11-24', doc: 'Сертификат качества (документ о качестве)', gost: 'ГОСТ 34028-2016', workId: 'rebar', qty: '18,5 т', result: 'соответствует' },
  { file: 'Газоблок_D500_паспорт.jpg', material: 'Блок газобетонный D500 B2,5 F35', maker: 'ОсОО «Блок Демо»', batch: 'ГБ-1201/05', date: '2026-12-01', doc: 'Паспорт качества', gost: 'ГОСТ 31360-2007', workId: 'masonry', qty: '96 м³', result: 'соответствует' },
];

export const INITIAL_ACTS: Act[] = [];
export const FIRST_ACT_NUMBER = 15; // акты № 1–14 уже в архиве

export const INITIAL_REQUESTS: MatRequest[] = [
  { id: 'r1', date: d('2026-11-29', 17), material: 'Бетонная смесь B25 W6 F150 П4 (с противоморозной добавкой)', qty: 110, unit: 'м³', needBy: '2026-12-03', author: 'Бакыт Токтогулов', status: 'ordered', workId: 'slab' },
  { id: 'r2', date: d('2026-11-30', 16), material: 'Провод нагревательный ПНСВ 1,2 для прогрева бетона', qty: 2000, unit: 'м', needBy: '2026-12-02', author: 'Бакыт Токтогулов', status: 'delivered', workId: 'slab' },
  { id: 'r3', date: d('2026-12-01', 15), material: 'Фиксаторы арматуры «стульчик» 50 мм', qty: 3000, unit: 'шт', needBy: '2026-12-04', author: 'Нурлан Абдыкадыров', status: 'approved', workId: 'rebar' },
];

export const INITIAL_PRESCRIPTIONS: Prescription[] = [
  { id: 'p1', number: 'ТН-07', date: d('2026-11-28', 11), author: 'Жумабеков Т.А. (технадзор)', text: 'Защитный слой бетона в осях 8–12 менее 40 мм по проекту — местами 25–30 мм. Установить дополнительные фиксаторы.', deadline: '2026-12-03', workId: 'rebar', status: 'open' },
  { id: 'p2', number: 'АН-03', date: d('2026-11-20', 10), author: 'Осмонова Г.К. (авторский надзор)', text: 'Нахлёст рулонов гидроизоляции менее 100 мм в осях 1–2. Переложить участок.', deadline: '2026-11-24', workId: 'hydro', status: 'closed' },
];

export const INITIAL_DRAWINGS: Drawing[] = [
  { id: 'dw1', code: '26-017-КЖ0', name: 'Котлован. План земляных работ', rev: 0, date: '2026-03-01', status: 'В производство работ', ack: FOREMEN },
  { id: 'dw2', code: '26-017-КЖ1', name: 'Фундаментная плита. Опалубка и армирование', rev: 2, date: '2026-11-26', status: 'Новое изменение', ack: ['Айбек Сыдыков'] },
  { id: 'dw3', code: '26-017-КЖ2', name: 'Колонны и перекрытия 1–3 этажа', rev: 1, date: '2026-10-15', status: 'В производство работ', ack: FOREMEN },
  { id: 'dw4', code: '26-017-АР', name: 'Архитектурные решения. Планы этажей', rev: 0, date: '2026-03-01', status: 'В производство работ', ack: FOREMEN },
];

export const fmt = (n: number, digits = 0) =>
  n.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const qtyFmt = (n: number) => fmt(n, n % 1 ? 1 : 0);
export const som = (n: number) => fmt(Math.round(n)) + ' сом';
export const dateRu = (iso: string) => new Date(iso).toLocaleDateString('ru-RU');
export const work = (id: string) => WORKS.find((w) => w.id === id)!;
