import { STATUS_LABEL } from '@/lib/format';
import type { PoStatus } from '@/lib/db';

export const StatusBadge = ({ status }: { status: PoStatus }) => <span className={`badge badge-${status}`}>{STATUS_LABEL[status]}</span>;

/** Admin page header from Figma: overline, title, subtitle, optional action on the right. */
export function PageHead({ overline, title, sub, action }: { overline: string; title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="between" style={{ alignItems: 'flex-end' }}>
      <div className="page-head">
        <span className="overline">{overline}</span>
        <h1 className="admin-title">{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {action}
    </div>
  );
}
