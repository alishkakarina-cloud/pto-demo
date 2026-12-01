// Заявки на материалы, предписания, проектная документация
import { useStore } from '../store';
import { FOREMEN, dateRu, qtyFmt, work, type ReqStatus } from '../data';
import { Badge, PageHead, REQ_STATUS } from '../ui';

const NEXT: Partial<Record<ReqStatus, [ReqStatus, string]>> = {
  new: ['approved', '✓ Согласовать'],
  approved: ['ordered', '🛒 Заказано'],
  ordered: ['delivered', '🚚 Доставлено'],
};

export function Requests() {
  const { requests, setRequestStatus, notify } = useStore();
  const list = [...requests].sort((a, b) => b.date.localeCompare(a.date));
  const cols: ReqStatus[] = ['new', 'approved', 'ordered', 'delivered'];
  return (
    <div className="page">
      <PageHead title="Заявки на материалы" sub="Прораб отправляет заявку через бота → ПТО сверяет со сметой и согласует → снабжение заказывает → прораб получает уведомление о доставке." />
      <div className="kanban">
        {cols.map((c) => (
          <div className="kcol" key={c}>
            <div className="kcol-h"><Badge s={REQ_STATUS[c][1]}>{REQ_STATUS[c][0]}</Badge><span className="muted">{list.filter((r) => r.status === c).length}</span></div>
            {list.filter((r) => r.status === c).map((r) => {
              const late = r.status !== 'delivered' && new Date(r.needBy) < new Date(new Date().toDateString());
              return (
                <div className="kcard" key={r.id} data-tour={r.status === 'new' ? 'req-new' : undefined}>
                  <b>{r.material}</b>
                  <div className="kq">{qtyFmt(r.qty)} {r.unit}</div>
                  <div className="muted">Нужно к {dateRu(r.needBy)}{late && <span className="badge err">срок прошёл</span>}</div>
                  <div className="muted">{r.author} · {dateRu(r.date)}</div>
                  {r.workId && <div className="muted">По смете: {work(r.workId).name.split(' ').slice(0, 3).join(' ')}…</div>}
                  {NEXT[r.status] && (
                    <button className="btn small" data-tour={r.status === 'new' ? 'req-approve' : undefined} onClick={() => {
                      setRequestStatus(r.id, NEXT[r.status]![0]);
                      notify(`📲 Прораб ${r.author} получил уведомление: «${REQ_STATUS[NEXT[r.status]![0]][0]}»`);
                    }}>{NEXT[r.status]![1]}</button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Prescriptions() {
  const { prescriptions, setPrescription, notify, role } = useStore();
  const list = [...prescriptions].sort((a, b) => b.date.localeCompare(a.date));
  const today = new Date(new Date().toDateString());
  return (
    <div className="page">
      <PageHead title="Предписания и замечания" sub="Замечания технадзора заказчика, авторского надзора и Госархстройконтроля. У каждого — срок, ответственный и отметка об устранении с фото." />
      <div className="card">
        <table className="tbl">
          <thead><tr><th>№, дата</th><th>Кто выдал</th><th>Замечание</th><th>Срок</th><th>Статус</th><th></th></tr></thead>
          <tbody>
            {list.map((p) => {
              const days = Math.ceil((new Date(p.deadline).getTime() - today.getTime()) / 864e5);
              return (
                <tr key={p.id}>
                  <td><b>{p.number}</b><div className="muted">{dateRu(p.date)}</div></td>
                  <td>{p.author}</td>
                  <td>{p.text}<div className="muted">{work(p.workId).name}</div></td>
                  <td>{dateRu(p.deadline)}{p.status === 'open' && <div className={days < 0 ? 'err' : days <= 1 ? 'warn-t' : 'muted'}>{days < 0 ? `просрочено на ${-days} дн.` : days === 0 ? 'сегодня' : `осталось ${days} дн.`}</div>}</td>
                  <td>{p.status === 'open' ? <Badge s="err">Открыто</Badge> : p.status === 'fixed' ? <Badge s="warn">Устранено, на проверке</Badge> : <Badge s="ok">Закрыто</Badge>}</td>
                  <td>
                    {p.status === 'open' && role !== 'tech' && <button className="btn small" data-tour="presc-fix" onClick={() => { setPrescription(p.id, 'fixed'); notify('📷 Отметка «устранено» с фото отправлена ' + p.author.split(' (')[0]); }}>Устранено + фото</button>}
                    {p.status === 'fixed' && role === 'tech' && <button className="btn small" onClick={() => { setPrescription(p.id, 'closed'); notify('Предписание закрыто технадзором'); }}>✓ Принять</button>}
                    {p.status === 'fixed' && role !== 'tech' && <span className="muted">ждёт технадзор</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="note">Открытые предписания попадают в раздел 4 общего журнала работ и на панель директора. Технадзор закрывает их в своём кабинете (переключите роль вверху экрана).</div>
    </div>
  );
}

export function Drawings() {
  const { drawings, ackDrawing, notify } = useStore();
  return (
    <div className="page">
      <PageHead title="Проектная документация" sub="Актуальные листы со штампом «В производство работ». Когда приходит изменение, бот рассылает его прорабам, и ПТО видит, кто ознакомился." />
      <div className="card">
        <table className="tbl">
          <thead><tr><th>Шифр</th><th>Наименование</th><th>Изм.</th><th>Дата</th><th>Статус</th><th>Ознакомлены</th><th></th></tr></thead>
          <tbody>
            {drawings.map((d) => (
              <tr key={d.id} data-tour={d.status === 'Новое изменение' ? 'draw-new' : undefined}>
                <td><b>{d.code}</b></td>
                <td>{d.name}</td>
                <td>{d.rev}</td>
                <td>{dateRu(d.date)}</td>
                <td>{d.status === 'Новое изменение' ? <Badge s="warn">Новое изменение</Badge> : <Badge s="ok">{d.status}</Badge>}</td>
                <td>
                  <div className="acks">
                    {FOREMEN.map((f) => <span key={f} className={'ack ' + (d.ack.includes(f) ? 'y' : 'n')} title={f}>{d.ack.includes(f) ? '✓' : '·'} {f.split(' ')[0]}</span>)}
                  </div>
                </td>
                <td>{d.ack.length < FOREMEN.length && <button className="btn small ghost" onClick={() => { notify('📲 Напоминание отправлено прорабам в Telegram'); setTimeout(() => ackDrawing(d.id), 1500); }}>Напомнить</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="note">Аннулированные листы автоматически помечаются, чтобы на объекте не работали по старому чертежу.</div>
    </div>
  );
}
