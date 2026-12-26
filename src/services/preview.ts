import type { DocumentData } from './document';
import { postDay, problem, targetAccounts, type Workspace, type Role } from './core';
export class SessionExpired extends Error {}
type Envelope<T> = { data: T; meta: { version: string; error?: string } };
async function call<T>(op: string, method = 'GET', body?: unknown, retry = true): Promise<T> {
  const res = await fetch('/api/v1/' + op, {
    method,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && op !== 'login' && retry) {
    const refresh = await fetch('/api/v1/refresh', { method: 'POST' });
    if (refresh.ok) return call(op, method, body, false);
    throw new SessionExpired('Your session expired. Please sign in again.');
  }
  const payload = (await res.json()) as Envelope<T>;
  if (!res.ok) throw new Error(payload.meta.error || 'Something went wrong. Please try again.');
  return payload.data;
}
export type AuthInput = {
  name?: string;
  email: string;
  password: string;
  plan?: string;
  terms?: boolean;
};
export const client = {
  load: (role: Role) => call<DocumentData>('session?as=' + role),
  notifications: () => call<DocumentData['notices']>('notifications'),
  save: (data: DocumentData) => call<boolean>('workspace', 'PUT', { data }),
  login: (args: AuthInput) => call<DocumentData>('login', 'POST', args),
  register: (args: AuthInput) => call<DocumentData>('register', 'POST', args),
  logout: () => call<DocumentData>('logout', 'POST', {}),
  preview: (role: Role) => call<DocumentData>('preview', 'POST', { role }),
};
export type Filters = {
  q: string;
  status: string;
  account: string;
  platform: string;
  from: string;
  until: string;
  sort: string;
};
export const baseFilters: Filters = {
  q: '',
  status: '',
  account: '',
  platform: '',
  from: '',
  until: '',
  sort: 'Newest first',
};
export const wait = (ms = 360) => new Promise<void>((resolve) => setTimeout(resolve, ms));
// Preview-only additions. Replacing this module does not change component contracts.
export const previewAdapter = {
  capabilities: {
    oauth: false,
    uploads: false,
    exportPoster: false,
    payments: false,
    invoices: false,
    sendMail: false,
    publishing: false,
  },
  async passwordReset(_email: string) {
    await wait();
    return { data: { previewOnly: true }, meta: { delivery: false } };
  },
  async resetPassword(_password: string) {
    await wait();
    return { data: { previewOnly: true }, meta: { changed: false } };
  },
  posts(w: Workspace, f: Filters) {
    const data = w.posts.filter(
      (p) =>
        (!f.q ||
          [p.caption, p.title, p.id, p.brief]
            .join(' ')
            .toLocaleLowerCase()
            .includes(f.q.trim().toLocaleLowerCase())) &&
        (!f.status || (f.status === 'FAILED' ? problem(p) : p.status === f.status)) &&
        (!f.account || p.targets.includes(f.account)) &&
        (!f.platform || targetAccounts(w, p).some((a) => a.platform === f.platform)) &&
        (!f.from || postDay(p) >= f.from) &&
        (!f.until || postDay(p) <= f.until),
    );
    data.sort((a, b) =>
      f.sort === 'Scheduled soonest'
        ? (a.scheduled || '~').localeCompare(b.scheduled || '~')
        : f.sort === 'Oldest first'
          ? a.created.localeCompare(b.created)
          : b.created.localeCompare(a.created),
    );
    return { data, meta: { total: data.length } };
  },
  async insights(_account: string, _since: string, _until: string) {
    await wait(420);
    return { data: unavailableMetrics, meta: { source: 'preview' } };
  },
};
export const unavailableMetrics: Record<string, number | null> = {
  Reach: null,
  Views: null,
  Engagements: null,
  Followers: null,
  Saves: null,
  'Link clicks': null,
};
export function csv(name: string, rows: Record<string, unknown>[]) {
  const cols = Array.from(new Set(rows.flatMap(Object.keys)));
  const cell = (v: unknown) => {
    const s = String(v ?? '');
    return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"';
  };
  const text = [
    cols.map(cell).join(','),
    ...rows.map((row) => cols.map((k) => cell(row[k])).join(',')),
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'redflie-' + name + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
