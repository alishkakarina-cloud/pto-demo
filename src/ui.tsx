import type { ReactNode } from 'react';
import type { ActStatus, ReqStatus } from './data';

export function PageHead({ title, sub, children }: { title: string; sub: string; children?: ReactNode }) {
  return (
    <div className="phead">
      <div>
        <h1 className="title">{title}</h1>
        <p className="sub">{sub}</p>
      </div>
      {children && <div className="phead-btns no-print">{children}</div>}
    </div>
  );
}

export const ACT_STATUS: Record<ActStatus, [string, string]> = {
  draft: ['Черновик', ''],
  sent: ['На подписи у технадзора', 'warn'],
  signed: ['Подписан', 'ok'],
  rejected: ['Возвращён с замечанием', 'err'],
};
export const REQ_STATUS: Record<ReqStatus, [string, string]> = {
  new: ['Новая', 'warn'],
  approved: ['Согласована', 'info'],
  ordered: ['Заказано у поставщика', 'info'],
  delivered: ['Доставлено на объект', 'ok'],
};

export const Badge = ({ s, children }: { s?: string; children: ReactNode }) => <span className={'badge ' + (s || '')}>{children}</span>;

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string][] }) {
  return (
    <div className="tabs no-print">
      {items.map(([k, l]) => <button key={k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  );
}
