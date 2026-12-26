import { createDemo, newRegistration, type DocumentData } from './document';
import { plans, postDay, problem, targetAccounts, type Workspace, type Role } from './core';
export class SessionExpired extends Error {}
export type AuthInput = {
  name?: string;
  email: string;
  password: string;
  plan?: string;
  terms?: boolean;
};
type Account = { name: string; email: string; salt: string; hash: string; data: DocumentData };
type Accounts = Record<string, Account>;
const SESSION_KEY = 'redflie:session';
const ACCOUNTS_KEY = 'redflie:accounts';
const ACTIVE_KEY = 'redflie:active-email';
const demoRoles: Role[] = ['BUSINESS', 'CREATOR', 'ADMIN', 'CONSUMER', 'GUEST'];
const passwordMessage = 'Use a valid email and a password between 8 and 128 characters.';
const storage = () => {
  if (typeof window === 'undefined') throw new Error('Browser storage is not available.');
  return window.localStorage;
};
const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = storage().getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const writeJson = (key: string, value: unknown) => {
  try {
    storage().setItem(key, JSON.stringify(value));
  } catch {
    throw new Error('This workspace is too large to save.');
  }
};
const validDoc = (d: unknown): d is DocumentData => {
  const doc = d as Partial<DocumentData> | null;
  return (
    !!doc &&
    typeof doc === 'object' &&
    !!doc.work?.profile &&
    !!doc.creator?.profile &&
    !!doc.shop?.profile &&
    !!doc.ops &&
    Array.isArray(doc.notices)
  );
};
const loadSession = () => {
  const saved = readJson<DocumentData | null>(SESSION_KEY, null);
  return validDoc(saved) ? saved : null;
};
const storeSession = (d: DocumentData) => {
  writeJson(SESSION_KEY, d);
  return d;
};
const loadAccounts = (): Accounts => {
  const saved = readJson<Accounts>(ACCOUNTS_KEY, {});
  return saved && typeof saved === 'object' ? saved : {};
};
const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
async function derive(password: string, salt: string) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits'],
    );
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 100000, hash: 'SHA-256' },
      key,
      256,
    );
    return toHex(new Uint8Array(bits));
  }
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (const ch of salt + ':' + password) {
    a = Math.imul(a ^ ch.charCodeAt(0), 0x01000193) >>> 0;
    b = Math.imul(b + ch.charCodeAt(0), 0x85ebca6b) >>> 0;
  }
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}
const newSalt = () => {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return toHex(bytes);
};
const emailOk = (email: string) => /^\S+@\S+\.\S+$/.test(email) && email.length <= 254;
function validateSave(previous: DocumentData, input: DocumentData, account?: Account) {
  const next = JSON.parse(JSON.stringify(input)) as DocumentData;
  if (
    !next ||
    typeof next !== 'object' ||
    next.demo !== previous.demo ||
    !next.work?.profile ||
    !next.creator?.profile ||
    !next.shop?.profile ||
    !next.ops ||
    !Array.isArray(next.notices)
  )
    throw new Error('Check your workspace details.');
  if (!previous.demo) {
    if (
      (previous.role !== 'NEW' && previous.role !== next.role) ||
      !['NEW', 'BUSINESS', 'CREATOR', 'CONSUMER'].includes(next.role)
    )
      throw new Error('This area is unavailable.');
    next.ops = previous.ops;
    next.newProfile = previous.newProfile;
    if (account) {
      for (const p of [next.work.profile, next.creator.profile, next.shop.profile])
        p.email = account.email;
    }
  } else if (!demoRoles.includes(next.role)) throw new Error('That preview is not available.');
  for (const w of [next.work, next.creator]) {
    if (
      !Array.isArray(w.posts) ||
      !Array.isArray(w.accounts) ||
      !Array.isArray(w.media) ||
      !w.automation ||
      w.posts.some(
        (p) =>
          p.caption?.length > 5000 ||
          p.brief?.length > 5000 ||
          p.targets?.length > 20 ||
          p.media?.length > 10,
      )
    )
      throw new Error('One of your posts exceeds its limits.');
    for (const a of w.accounts) {
      const clean = a as unknown as Record<string, unknown>;
      delete clean.token;
      delete clean.accessToken;
      delete clean.refreshToken;
    }
  }
  return next;
}
export const client = {
  async load(role: Role): Promise<DocumentData> {
    const saved = loadSession();
    return saved || storeSession(createDemo(role));
  },
  async notifications(): Promise<DocumentData['notices']> {
    return loadSession()?.notices || [];
  },
  async save(data: DocumentData): Promise<boolean> {
    const previous = loadSession();
    if (!previous) throw new SessionExpired('Your session expired. Please sign in again.');
    const accounts = loadAccounts();
    const email = storage().getItem(ACTIVE_KEY) || '';
    const account = !previous.demo && email ? accounts[email] : undefined;
    const next = validateSave(previous, data, account);
    if (account) {
      account.data = next;
      writeJson(ACCOUNTS_KEY, accounts);
    }
    storeSession(next);
    return true;
  },
  async login(args: AuthInput): Promise<DocumentData> {
    const email = String(args.email || '')
      .toLowerCase()
      .trim();
    const password = String(args.password || '');
    if (!emailOk(email) || password.length < 8 || password.length > 128)
      throw new Error(passwordMessage);
    const accounts = loadAccounts();
    const account = accounts[email];
    const hash = account ? await derive(password, account.salt) : '';
    if (!account || hash !== account.hash)
      throw new Error('The email and password don’t match. Please try again.');
    storage().setItem(ACTIVE_KEY, email);
    return storeSession(account.data);
  },
  async register(args: AuthInput): Promise<DocumentData> {
    const email = String(args.email || '')
      .toLowerCase()
      .trim();
    const password = String(args.password || '');
    if (!emailOk(email) || password.length < 8 || password.length > 128)
      throw new Error(passwordMessage);
    const name = String(args.name || '')
      .trim()
      .slice(0, 100);
    if (!name || !args.terms) throw new Error('Enter your name and agree to the terms.');
    const accounts = loadAccounts();
    if (accounts[email]) throw new Error('This email already has a workspace. Sign in instead.');
    const salt = newSalt();
    const hash = await derive(password, salt);
    const plan = plans.some((p) => p.id === args.plan) ? args.plan || 'FREE' : 'FREE';
    const doc = newRegistration(name, email, plan);
    accounts[email] = { name, email, salt, hash, data: doc };
    writeJson(ACCOUNTS_KEY, accounts);
    storage().setItem(ACTIVE_KEY, email);
    return storeSession(doc);
  },
  async logout(): Promise<DocumentData> {
    storage().removeItem(ACTIVE_KEY);
    return storeSession(createDemo('GUEST'));
  },
  async preview(role: Role): Promise<DocumentData> {
    storage().removeItem(ACTIVE_KEY);
    return storeSession(createDemo(demoRoles.includes(role) ? role : 'BUSINESS'));
  },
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
