import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { SAMPLE_FILES, dateRu, work, type Cert } from '../data';
import { PageHead } from '../ui';

const STEPS = ['Открываю документ…', 'Распознаю текст и печати…', 'Нахожу материал, партию, ГОСТ…', 'Сверяю с проектом и сметой…', 'Привязываю к виду работ…'];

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
    const t = setTimeout(() => setScan((s) => s && { ...s, step: s.step + 1 }), 550);
    return () => clearTimeout(t);
  }, [scan]);

  const save = () => {
    if (!scan) return;
    addCert(scan.data);
    notify('📄 Сертификат сохранён, внесён в журнал входного контроля и привязан к работе');
    setScan(null);
  };

  return (
    <div className="page">
      <PageHead title="Сертификаты и документы о качестве" sub="Загрузите скан или фото — ИИ прочитает документ, внесёт поставку в журнал входного контроля и привяжет к нужной работе. Потом документ сам попадёт в акт." />

      <div className="card upload">
        {!scan && (
          <>
            <div className="drop" onClick={() => fileRef.current?.click()}>
              <div style={{ fontSize: 34 }}>⬆️</div>
              <b>Перетащите файл или нажмите, чтобы выбрать</b>
              <span>PDF, фото с телефона, скан</span>
              <input ref={fileRef} type="file" hidden onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) start(unused[0] || SAMPLE_FILES[0], f.name);
                e.target.value = '';
              }} />
            </div>
            {unused.length > 0 && (
              <div className="samples" data-tour="cert-samples">
                <span>Или возьмите пример:</span>
                {unused.map((s, i) => <button key={s.file} data-tour={i === 0 ? 'cert-sample' : undefined} className="chip" onClick={() => start(s)}>📄 {s.file}</button>)}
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
                  <span>Номер партии</span><b>{scan.data.batch}</b>
                  <span>Дата</span><b>{dateRu(scan.data.date)}</b>
                  <span>Количество</span><b>{scan.data.qty}</b>
                  <span>Стандарт</span><b>{scan.data.gost} ✓ соответствует проекту</b>
                  <span>Привязан к работе</span><b className="hl">{work(scan.data.workId).name}</b>
                </div>
                <div className="row">
                  <button className="btn" data-tour="cert-save" onClick={save}>✓ Сохранить в архив</button>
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
                <td><b>{c.material}</b><div className="muted">{c.maker} · {c.qty}</div></td>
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
