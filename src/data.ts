// Демо-данные. Все компании, люди и объекты — вымышленные.

export type Work = {
  id: string;
  code: string;
  name: string;
  unit: string;
  price: number; // сом за единицу
  plan: number; // объём по смете
  prevDone: number; // выполнено в прошлых периодах (уже закрыто КС-2)
  hidden: boolean; // скрытая работа → нужен акт
  norm: string;
  material?: string; // какой материал нужен для акта
  next?: string; // какие работы разрешаются после
};

export type Entry = {
  id: string;
  date: string; // ISO
  workId: string;
  qty: number;
  axes: string;
  author: string;
  source: 'bot' | 'manual';
  note?: string;
  photos?: number;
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
};

export type Act = {
  id: string;
  number: number;
  workId: string;
  date: string;
  entryIds: string[];
};

export const PROJECT = {
  name: 'Жилой комплекс «Ала-Тоо Резиденс», блок А (12 этажей)',
  address: 'г. Бишкек, Октябрьский район, ул. Примерная, 15',
  customer: 'ОсОО «Демо Девелопмент»',
  contractor: 'ОсОО «Курулуш Демо»',
  designer: 'ОсОО «Проект Демо»',
  contract: 'Договор подряда № 17/2026 от 10.03.2026',
  cipher: '26-017-КЖ',
  people: {
    techSupervisor: 'Жумабеков Т.А. — технадзор заказчика',
    contractorRep: 'Сыдыков А.Б. — начальник участка',
    designerRep: 'Осмонова Г.К. — ГИП, авторский надзор',
    pto: 'Касымова Н.Р. — инженер ПТО',
  },
};

export const FOREMEN = ['Айбек Сыдыков', 'Нурлан Абдыкадыров', 'Бакыт Токтогулов'];

export const WORKS: Work[] = [
  { id: 'earth', code: '1.1', name: 'Разработка грунта экскаватором в котловане', unit: 'м³', price: 450, plan: 3200, prevDone: 3200, hidden: true, norm: 'СНиП 3.02.01-87 «Земляные сооружения, основания и фундаменты»', next: 'устройство бетонной подготовки' },
  { id: 'prep', code: '1.2', name: 'Устройство бетонной подготовки B7,5 толщ. 100 мм', unit: 'м³', price: 7800, plan: 86, prevDone: 86, hidden: true, norm: 'СНиП 3.03.01-87 «Несущие и ограждающие конструкции»', material: 'Бетон B7,5', next: 'гидроизоляция фундаментной плиты' },
  { id: 'hydro', code: '1.3', name: 'Гидроизоляция фундаментной плиты наплавляемая в 2 слоя', unit: 'м²', price: 1100, plan: 1200, prevDone: 300, hidden: true, norm: 'СНиП 3.04.01-87 «Изоляционные и отделочные покрытия»', material: 'Гидроизоляция наплавляемая', next: 'армирование фундаментной плиты' },
  { id: 'rebar', code: '1.4', name: 'Армирование фундаментной плиты, арматура A500С', unit: 'т', price: 95000, plan: 64, prevDone: 18, hidden: true, norm: 'СНиП 3.03.01-87 «Несущие и ограждающие конструкции»', material: 'Арматура A500С', next: 'бетонирование фундаментной плиты' },
  { id: 'slab', code: '1.5', name: 'Бетонирование фундаментной плиты B25 W6', unit: 'м³', price: 9500, plan: 690, prevDone: 120, hidden: false, norm: 'СНиП 3.03.01-87', material: 'Бетон B25 W6' },
  { id: 'columns', code: '2.1', name: 'Монолитные колонны B25 (1–3 этаж)', unit: 'м³', price: 12500, plan: 96, prevDone: 0, hidden: false, norm: 'СНиП 3.03.01-87' },
  { id: 'floors', code: '2.2', name: 'Монолитные перекрытия B25 (1–3 этаж)', unit: 'м³', price: 11800, plan: 540, prevDone: 0, hidden: false, norm: 'СНиП 3.03.01-87' },
  { id: 'masonry', code: '3.1', name: 'Кладка наружных стен из газоблока D500', unit: 'м³', price: 6200, plan: 410, prevDone: 0, hidden: false, norm: 'СНиП II-22-81' },
];

const d = (s: string) => new Date(s + 'T18:00:00').toISOString();

export const INITIAL_ENTRIES: Entry[] = [
  { id: 'e1', date: d('2026-11-23'), workId: 'hydro', qty: 180, axes: '1–4 / А–В', author: 'Айбек Сыдыков', source: 'bot', photos: 3 },
  { id: 'e2', date: d('2026-11-24'), workId: 'hydro', qty: 210, axes: '4–8 / А–В', author: 'Айбек Сыдыков', source: 'bot', photos: 2 },
  { id: 'e3', date: d('2026-11-25'), workId: 'rebar', qty: 6.4, axes: '1–4 / А–В', author: 'Нурлан Абдыкадыров', source: 'bot', photos: 4 },
  { id: 'e4', date: d('2026-11-26'), workId: 'rebar', qty: 7.1, axes: '4–8 / А–В', author: 'Нурлан Абдыкадыров', source: 'bot', photos: 3 },
  { id: 'e5', date: d('2026-11-27'), workId: 'slab', qty: 96, axes: '1–4 / А–В', author: 'Бакыт Токтогулов', source: 'bot', photos: 5 },
  { id: 'e6', date: d('2026-11-28'), workId: 'rebar', qty: 5.8, axes: '8–12 / А–В', author: 'Нурлан Абдыкадыров', source: 'manual', note: 'Внесено инженером ПТО' },
  { id: 'e7', date: d('2026-11-30'), workId: 'slab', qty: 104, axes: '4–8 / А–В', author: 'Бакыт Токтогулов', source: 'bot', photos: 6 },
  { id: 'e8', date: d('2026-12-01'), workId: 'hydro', qty: 170, axes: '8–12 / А–В', author: 'Айбек Сыдыков', source: 'bot', photos: 2 },
];

export const INITIAL_CERTS: Cert[] = [
  { id: 'c1', material: 'Арматура A500С Ø16', maker: 'ОсОО «Металл Демо»', batch: 'П-2611/04', date: '2026-11-12', doc: 'Сертификат качества', gost: 'ГОСТ 34028-2016', workId: 'rebar' },
  { id: 'c2', material: 'Бетон B25 W6 F150', maker: 'ОсОО «Бетон Демо»', batch: 'Б-1127/88', date: '2026-11-27', doc: 'Документ о качестве бетонной смеси', gost: 'ГОСТ 7473-2010', workId: 'slab' },
  { id: 'c3', material: 'Бетон B7,5', maker: 'ОсОО «Бетон Демо»', batch: 'Б-1103/12', date: '2026-11-03', doc: 'Документ о качестве бетонной смеси', gost: 'ГОСТ 7473-2010', workId: 'prep' },
];

// Примеры «файлов», которые можно загрузить в разделе Сертификаты
export const SAMPLE_FILES: (Omit<Cert, 'id'> & { file: string })[] = [
  { file: 'Сертификат_гидроизоляция_ТехноДемо.pdf', material: 'Гидроизоляция наплавляемая ЭПП 4,0', maker: 'ОсОО «Изол Демо»', batch: 'Г-1118/21', date: '2026-11-18', doc: 'Сертификат соответствия', gost: 'ГОСТ 30547-97', workId: 'hydro' },
  { file: 'Паспорт_арматура_партия_2.pdf', material: 'Арматура A500С Ø12', maker: 'ОсОО «Металл Демо»', batch: 'П-2611/19', date: '2026-11-24', doc: 'Сертификат качества', gost: 'ГОСТ 34028-2016', workId: 'rebar' },
  { file: 'Газоблок_D500_паспорт.jpg', material: 'Блок газобетонный D500 B2,5', maker: 'ОсОО «Блок Демо»', batch: 'ГБ-1201/05', date: '2026-12-01', doc: 'Паспорт качества', gost: 'ГОСТ 31360-2007', workId: 'masonry' },
];

export const INITIAL_ACTS: Act[] = [];
export const FIRST_ACT_NUMBER = 15; // акты № 1–14 уже в архиве

export const fmt = (n: number, digits = 0) =>
  n.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const som = (n: number) => fmt(Math.round(n)) + ' сом';
export const dateRu = (iso: string) => new Date(iso).toLocaleDateString('ru-RU');
export const NDS = 0.12; // НДС в Кыргызстане — 12%
