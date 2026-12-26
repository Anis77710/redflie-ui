'use client';
import { useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Download,
  Inbox,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { permitted, record, type AdminData, type AdminUser } from '@/services/admin';
import type { DocumentData } from '@/services/document';
import { useApp } from '@/ui/state';
import {
  Button,
  Avatar,
  Empty,
  Field,
  Modal,
  Pagination,
  SearchBox,
  Select,
  cx,
  toggleItem,
  type Option,
} from '@/ui/kit';
import { csv } from '@/services/preview';
import { label } from '@/services/core';
import './admin.css';

export type Effect = (ops: AdminData, d: DocumentData) => void;
export type Sensitive = {
  action: string;
  entity: string;
  body: ReactNode;
  title?: string;
  confirm?: string;
  danger?: boolean;
  typed?: string;
  templates?: string[];
  patch: Effect;
  message?: string;
  area?: string;
};
export const permissionText = (area: string) =>
  'Requires ' +
  (['plans', 'subscriptions'].includes(area)
    ? 'Billing'
    : area === 'moderation'
      ? 'Moderator'
      : ['settings', 'ai', 'audit'].includes(area)
        ? 'Super Admin'
        : 'Operations') +
  ' role';
function snapshot(ops: AdminData, id: string) {
  const groups = [
    ops.users,
    ops.jobs,
    ops.reports,
    ops.accounts,
    ops.announcements,
    ops.templates,
    ops.plans,
    ops.staff,
    ops.catalog,
  ];
  if (id === 'flags') return ops.flags;
  if (id === 'keywords') return ops.keywords;
  const result = id
    .split(',')
    .map((key) => groups.flatMap((group) => group as { id: string }[]).find((x) => x.id === key));
  return result.length === 1 ? (result[0] ?? 'Not present') : result;
}
export function useOps() {
  const app = useApp();
  const { data, update, ask, path, toast } = app;
  const ops = data.ops;
  const section = path.split('/')[2] || 'overview';
  const can = (area = section, write = true) => permitted(ops.level, area, write);
  function change(
    action: string,
    entity: string,
    reason: string,
    patch: Effect,
    message?: string,
    area = section,
  ) {
    if (!can(area)) {
      toast(permissionText(area), 'error');
      return false;
    }
    update((d) => {
      const before = structuredClone(snapshot(d.ops, entity));
      patch(d.ops, d);
      record(d.ops, action, entity, reason, before, snapshot(d.ops, entity));
    }, message || 'Preview updated');
    return true;
  }
  async function sensitive({
    action,
    entity,
    title,
    confirm,
    body,
    patch,
    danger,
    typed,
    templates,
    message,
    area = section,
  }: Sensitive) {
    if (!can(area)) {
      toast(permissionText(area), 'error');
      return false;
    }
    const reason = await ask({
      title: title || action + '?',
      body,
      confirm: confirm || action,
      danger,
      reason: true,
      typed,
      templates,
      loading: action.startsWith('Delete')
        ? 'Deleting…'
        : action.startsWith('Retry')
          ? 'Retrying…'
          : action.includes('Disconnect')
            ? 'Disconnecting…'
            : 'Saving…',
    });
    if (!reason) return false;
    return change(action, entity, reason, patch, message, area);
  }
  return {
    ...app,
    section,
    ops,
    can,
    change,
    sensitive,
    readOnly: !can(),
    requires: permissionText(section),
  };
}
export type Column<T> = {
  name: string;
  cell: (row: T) => ReactNode;
  sort?: (row: T) => string | number;
  cls?: string;
};
type GridProps<T> = {
  rows: T[];
  columns: Column<T>[];
  selected?: string[];
  select?: (s: string[]) => void;
  bulk?: ReactNode;
  empty?: string;
  clear?: () => void;
  pageSize?: number;
  className?: string;
};
export function DataGrid<T extends { id: string }>({
  rows,
  columns,
  selected = [],
  select,
  bulk,
  empty = 'No records yet',
  clear,
  pageSize = 10,
  className = '',
}: GridProps<T>) {
  const [sort, setSort] = useState({ index: -1, asc: true });
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(pageSize);
  const active = Math.min(page, Math.ceil(rows.length / size) || 1);
  const comparator = columns[sort.index]?.sort;
  const sorted = comparator
    ? [...rows].sort((a, b) => {
        const av = comparator(a),
          bv = comparator(b);
        return (
          (typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv))) * (sort.asc ? 1 : -1)
        );
      })
    : rows;
  const slice = sorted.slice((active - 1) * size, active * size);
  const checked = slice.length > 0 && slice.every((r) => selected.includes(r.id));
  if (!rows.length)
    return (
      <Empty title={empty} icon={clear ? Search : Inbox}>
        {clear && (
          <Button size="sm" variant="outline" onClick={clear}>
            Clear filters
          </Button>
        )}
      </Empty>
    );
  return (
    <>
      {select && !!selected.length && (
        <div className="admin-bulk">
          <b>{selected.length} selected</b>
          <div className="actions">
            {bulk}
            <Button size="sm" variant="ghost" onClick={() => select([])}>
              Clear
            </Button>
          </div>
        </div>
      )}
      <div className={cx('admin-table-wrap', className)}>
        <table className="data-table admin-table">
          <thead>
            <tr>
              {select && (
                <th>
                  <input
                    type="checkbox"
                    checked={checked}
                    aria-label="Select page"
                    onChange={() =>
                      select(
                        checked
                          ? selected.filter((id) => !slice.some((x) => x.id === id))
                          : [...new Set([...selected, ...slice.map((x) => x.id)])],
                      )
                    }
                  />
                </th>
              )}
              {columns.map(({ name, sort: sortable }, i) => {
                const Arrow = sort.index !== i ? ArrowUpDown : sort.asc ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={name}
                    aria-sort={sort.index === i ? (sort.asc ? 'ascending' : 'descending') : undefined}
                  >
                    {sortable ? (
                      <button
                        onClick={() => {
                          setSort({ index: i, asc: sort.index === i ? !sort.asc : true });
                          setPage(1);
                        }}
                      >
                        {name}
                        <Arrow size={12} />
                      </button>
                    ) : (
                      name
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {slice.map((row) => (
              <tr key={row.id} className={selected.includes(row.id) ? 'grid-selected' : ''}>
                {select && (
                  <td data-label="Select">
                    <input
                      type="checkbox"
                      aria-label={'Select ' + row.id}
                      checked={selected.includes(row.id)}
                      onChange={() => select(toggleItem(selected, row.id))}
                    />
                  </td>
                )}
                {columns.map((c) => (
                  <td data-label={c.name} key={c.name} className={c.cls}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > pageSize && (
        <Pagination page={active} setPage={setPage} size={size} setSize={setSize} total={rows.length} />
      )}
    </>
  );
}
export type FilterValues = Record<string, string>;
export type FilterDef = [string, string, Option[] | 'date' | 'text'];
export const optionsOf = (values: (string | undefined)[]) =>
  Array.from(new Set(values.filter((v): v is string => !!v && v !== '-'))).sort();
export function FilterBar({
  value,
  apply,
  fields,
  search,
  setSearch,
  placeholder,
  action,
}: {
  value: FilterValues;
  apply: (v: FilterValues) => void;
  fields: FilterDef[];
  search: string;
  setSearch: (v: string) => void;
  placeholder: string;
  action?: ReactNode;
}) {
  const [temp, set] = useState<FilterValues | null>(null);
  const active = Object.keys(value).filter((k) => value[k]);
  function clear() {
    setSearch('');
    apply({});
    set(null);
  }
  return (
    <div className="admin-filter">
      <div className="actions">
        <SearchBox value={search} onChange={setSearch} placeholder={placeholder} />
        {fields.length > 0 && (
          <Button variant="outline" icon={SlidersHorizontal} onClick={() => set({ ...value })}>
            Filters{active.length ? ' · ' + active.length : ''}
          </Button>
        )}
        {action}
        {(active.length > 0 || search) && (
          <Button size="sm" variant="ghost" onClick={clear}>
            Clear all
          </Button>
        )}
      </div>
      {active.length > 0 && (
        <div className="actions mt-3">
          {active.map((k) => (
            <button className="chip" key={k} onClick={() => apply({ ...value, [k]: '' })}>
              {fields.find((def) => def[0] === k)?.[1] || k}: {value[k]} <X size={14} />
            </button>
          ))}
        </div>
      )}
      {temp && (
        <Modal
          title="Filters"
          onClose={() => set(null)}
          footer={
            <>
              <Button variant="outline" onClick={clear}>
                Clear all
              </Button>
              <Button
                onClick={() => {
                  apply(temp);
                  set(null);
                }}
              >
                Apply
              </Button>
            </>
          }
        >
          <div className="grid-two">
            {fields.map(([id, name, values]) => (
              <Field key={id} label={name}>
                {typeof values === 'string' ? (
                  <input
                    type={values}
                    value={temp[id] || ''}
                    onChange={(e) => set({ ...temp, [id]: e.target.value })}
                  />
                ) : (
                  <Select
                    placeholder="All"
                    label={name}
                    options={values}
                    value={temp[id] || ''}
                    onChange={(v) => set({ ...temp, [id]: v })}
                  />
                )}
              </Field>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
export function ExportButton<T extends object>({
  name,
  rows,
  title = 'Export CSV',
  small = false,
}: {
  name: string;
  rows: T[];
  title?: string;
  small?: boolean;
}) {
  const { toast } = useApp();
  return (
    <Button
      size={small ? 'sm' : undefined}
      variant="outline"
      icon={Download}
      disabled={!rows.length}
      title={rows.length ? title : 'No matching records to export'}
      onClick={() => {
        csv(name, rows as Record<string, unknown>[]);
        toast('Report exported');
      }}
    >
      {title}
    </Button>
  );
}
export function UserCell({
  user,
  workspace = false,
  compact = false,
  href,
}: {
  user: AdminUser;
  workspace?: boolean;
  compact?: boolean;
  href?: string;
}) {
  return (
    <a
      className="table-user"
      href={href || '/admin/' + (workspace ? 'workspaces/' : 'users/') + user.id}
    >
      <Avatar src={user.avatar} name={user.name} size={compact ? 28 : 33} />
      <span>
        <b>{workspace ? user.business : user.name}</b>
        {!compact && <small>{workspace ? user.name : user.email}</small>}
      </span>
    </a>
  );
}
export function KPIs({ items }: { items: [string, string | number, string?, string?][] }) {
  return (
    <div className="admin-metrics">
      {items.map(([name, value, href, note]) => {
        const inside = (
          <>
            <div className="spread">
              <span>{name}</span>
              {href && (
                <span className="circle-arrow">
                  <ArrowUpRight size={15} />
                </span>
              )}
            </div>
            <strong>{value}</strong>
            {note && <small>{note}</small>}
          </>
        );
        return href ? (
          <a className="admin-metric" key={name} href={href}>
            {inside}
          </a>
        ) : (
          <div key={name} className="admin-metric">
            {inside}
          </div>
        );
      })}
    </div>
  );
}
export function BillTabs() {
  const { path } = useApp();
  return (
    <nav className="choices segmented" aria-label="Plans and subscriptions">
      {['plans', 'subscriptions'].map((k) => (
        <a key={k} aria-current={path === '/admin/' + k ? 'page' : undefined} href={'/admin/' + k}>
          {label(k)}
        </a>
      ))}
    </nav>
  );
}
export function ReadOnlyNote() {
  const { ops } = useOps();
  return ops.level === 'ANALYST' ? (
    <div className="admin-readonly">
      <span>Analyst preview</span>Read-only access · CSV exports available
    </div>
  ) : null;
}
