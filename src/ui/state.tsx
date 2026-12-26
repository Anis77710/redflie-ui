'use client';
import Link from 'next/link';
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CircleCheck, CircleAlert, Info, X, TriangleAlert } from 'lucide-react';
import { LocaleContext, translate } from './locale';
import { Button, IconButton, Field, Modal, Skeleton, ErrorBox, Brand } from './kit';
import { client, SessionExpired, wait, type AuthInput } from '@/services/preview';
import { currentWorkspace, type DocumentData } from '@/services/document';
import { adminProfile } from '@/services/admin';
import {
  home,
  getPlan,
  runClock,
  uid,
  type Role,
  type Workspace,
  type Profile,
  type Plan,
} from '@/services/core';

type Tone = 'success' | 'error' | 'info';
type FollowUp = { label: string; run: () => void };
type Snack = { message: string; id: string; tone: Tone; action?: FollowUp };
type Question = {
  title: string;
  body: ReactNode;
  confirm: string;
  cancel?: string;
  danger?: boolean;
  reason?: boolean;
  typed?: string;
  loading?: string;
  templates?: string[];
};
type Prompt = Question & { resolve: (value: string | null) => void };
export const safeReturn = (path: string | null) =>
  path && /^\/(?![\\/])/.test(path) && !path.includes('\\') ? path : '';
export const clientRoute = (s: string) => s === '/app' || s.startsWith('/app/');
export const shopRoutes = ['/feed', '/saved', '/following', '/preferences'];
export const publicRoutes = [
  '/',
  '/pricing',
  '/for-creators',
  '/for-businesses',
  '/terms',
  '/privacy',
  '/welcome',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/design-system',
];
export const initialRole = (path: string): Role =>
  path.startsWith('/admin')
    ? 'ADMIN'
    : shopRoutes.includes(path)
      ? 'CONSUMER'
      : path !== '/' && publicRoutes.includes(path)
        ? 'GUEST'
        : 'BUSINESS';
const old = [
  '/studio',
  '/posts',
  '/calendar',
  '/accounts',
  '/media',
  '/settings',
  '/analytics',
  '/automation',
  '/billing',
];
export function resolvePath(target: string, d: DocumentData) {
  const url = new URL(target, window.location.origin);
  let path = url.pathname.replace(/\/$/, '') || '/';
  if (old.some((x) => path === x || path.startsWith(x + '/'))) path = '/app' + path;
  if (
    d.role === 'ADMIN' &&
    d.ops.level === 'MODERATOR' &&
    (path === '/admin' || (path === '/' && !url.searchParams.has('site')))
  )
    return '/admin/moderation';
  if (path === '/' && d.role !== 'GUEST' && !url.searchParams.has('site')) return home(d.role);
  if (path === '/onboarding' && d.role !== 'NEW' && d.role !== 'GUEST') return home(d.role);
  if (
    !publicRoutes.includes(path) &&
    path !== '/403' &&
    path !== '/404' &&
    (path === '/onboarding' ||
      path === '/notifications' ||
      clientRoute(path) ||
      shopRoutes.includes(path) ||
      path.startsWith('/admin'))
  ) {
    if (d.role === 'GUEST') return '/login?next=' + encodeURIComponent(path + url.search);
    if (d.role === 'NEW') return '/onboarding';
  }
  return path + url.search + url.hash;
}
type Ctx = {
  data: DocumentData;
  role: Role;
  profile: Profile;
  ws: Workspace;
  plan: Plan;
  path: string;
  query: URLSearchParams;
  target: string;
  go: (url: string, replace?: boolean, force?: boolean) => void;
  update: (fn: (d: DocumentData) => void, message?: string, action?: FollowUp) => void;
  mutate: (fn: (w: Workspace, d: DocumentData) => void, message?: string, action?: FollowUp) => void;
  toast: (message: string, tone?: Tone, action?: FollowUp) => void;
  ask: (q: Question) => Promise<string | null>;
  copy: (text: string, name?: string) => Promise<void>;
  auth: (kind: 'login' | 'register', args: AuthInput) => Promise<void>;
  logout: (url?: string) => Promise<void>;
  preview: (role: Role) => Promise<void>;
  markDirty: (id: string, state: boolean) => void;
  refresh: () => Promise<void>;
  syncing: boolean;
  t: (key: string, ne?: string) => string;
};
const AppContext = createContext<Ctx | null>(null);
export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error('Workspace not mounted');
  return value;
}
/** Keep server-resolvable links, while sharing the editor's navigation guard. */
export function RouteLink({
  href,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const { go } = useApp();
  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      onNavigate={(event) => {
        event.preventDefault();
        go(href);
      }}
    />
  );
}
export function useDirty(isDirty: boolean) {
  const { markDirty } = useApp();
  const id = useId();
  useEffect(() => {
    markDirty(id, isDirty);
    return () => markDirty(id, false);
  }, [id, isDirty, markDirty]);
  return () => markDirty(id, false);
}
function Confirm({ prompt, close }: { prompt: Prompt; close: (answer: string | null) => void }) {
  const [reason, setReason] = useState('');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [choice, setChoice] = useState(prompt.templates?.[0] || '');
  const valid =
    (!prompt.reason || !!reason.trim() || !!choice) && (!prompt.typed || typed === prompt.typed);
  async function accept() {
    if (!valid || busy) return;
    if (prompt.loading) {
      setBusy(true);
      await wait(260);
    }
    close([choice, reason.trim()].filter(Boolean).join(' · ') || 'Confirmed');
  }
  return (
    <Modal
      title={prompt.title}
      onClose={() => close(null)}
      size="narrow"
      busy={busy}
      footer={
        <>
          <Button variant="outline" disabled={busy} onClick={() => close(null)}>
            {prompt.cancel || 'Cancel'}
          </Button>
          <Button
            variant={prompt.danger ? 'danger' : 'primary'}
            icon={prompt.danger ? TriangleAlert : undefined}
            busy={busy ? prompt.loading : undefined}
            disabled={!valid}
            onClick={accept}
          >
            {prompt.confirm}
          </Button>
        </>
      }
    >
      <div className="flow">
        <div className="muted leading-relaxed">{prompt.body}</div>
        {prompt.templates && (
          <Field label="Reason">
            <select value={choice} onChange={(e) => setChoice(e.target.value)}>
              {prompt.templates.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
        )}
        {prompt.reason && (
          <Field
            label={choice ? 'Additional note (optional)' : 'Reason for this action'}
            helper="This will be recorded in the audit log."
          >
            <textarea
              data-initial
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              maxLength={600}
              placeholder="Add context for your team"
            />
          </Field>
        )}
        {prompt.typed && (
          <Field label={`Type ${prompt.typed} to confirm`}>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} />
          </Field>
        )}
      </div>
    </Modal>
  );
}
const messageOf = (e: unknown) =>
  e instanceof Error ? e.message : 'Something went wrong. Please try again.';
export function AppState({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DocumentData>();
  const latest = useRef<DocumentData | null>(null);
  const [target, setTarget] = useState('/');
  const current = useRef('/');
  const dirty = useRef(false);
  const editors = useRef(new Set<string>());
  const markDirty = useCallback((id: string, state: boolean) => {
    if (state) editors.current.add(id);
    else editors.current.delete(id);
    dirty.current = editors.current.size > 0;
  }, []);
  const [problem, setProblem] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [dialog, setDialog] = useState<Prompt>();
  const [snacks, setSnacks] = useState<Snack[]>([]);
  const queue = useRef(Promise.resolve());
  const started = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = useCallback((message: string, tone: Tone = 'success', action?: FollowUp) => {
    const id = uid();
    setSnacks((arr) => [
      ...(window.innerWidth < 700 ? [] : arr.slice(-1)),
      { id, message, tone, action },
    ]);
    setTimeout(() => setSnacks((a) => a.filter((n) => n.id !== id)), 4200);
  }, []);
  const ask = useCallback(
    (q: Question) => new Promise<string | null>((resolve) => setDialog({ ...q, resolve })),
    [],
  );
  const commit = useCallback((d: DocumentData) => {
    latest.current = d;
    setData(d);
  }, []);
  const go = useCallback(
    async (url: string, replace = false, force = false) => {
      const next = latest.current ? resolvePath(url, latest.current) : url;
      if (dirty.current && next !== current.current && !force) {
        const ok = await ask({
          title: 'Discard unsaved changes?',
          body: 'Your latest edits haven’t been saved. Discard them to leave this page.',
          cancel: 'Keep editing',
          confirm: 'Discard',
          danger: true,
        });
        if (!ok) return;
      }
      if (next !== current.current || force) {
        editors.current.clear();
        dirty.current = false;
      }
      const same = current.current.split(/[?#]/)[0] === next.split(/[?#]/)[0];
      if (replace) history.replaceState(null, '', next);
      else if (next !== current.current) history.pushState(null, '', next);
      current.current = next;
      setTarget(next);
      requestAnimationFrame(() => {
        if (next.includes('#'))
          document.getElementById(next.split('#').pop()!)?.scrollIntoView({ behavior: 'smooth' });
        else if (!same || force) {
          document.getElementById('main-scroll')?.scrollTo(0, 0);
          window.scrollTo(0, 0);
        }
      });
    },
    [ask],
  );
  const expired = useCallback(async () => {
    const back = current.current;
    toast('Your session expired. Please sign in again.', 'error');
    const d = await client.logout();
    commit(d);
    go('/login?next=' + encodeURIComponent(back), true, true);
  }, [commit, go, toast]);
  const save = useCallback(
    (d: DocumentData) => {
      queue.current = queue.current.then(async () => {
        try {
          await client.save(d);
          setSaveError(false);
        } catch (e) {
          if (e instanceof SessionExpired) await expired();
          else {
            setSaveError(true);
            toast('Unable to save. Check your connection.', 'error');
          }
        }
      });
    },
    [expired, toast],
  );
  const update = useCallback(
    (fn: (d: DocumentData) => void, message?: string, action?: FollowUp) => {
      if (!latest.current) return;
      const draft = structuredClone(latest.current);
      fn(draft);
      commit(draft);
      save(draft);
      if (message) toast(message, 'success', action);
    },
    [commit, save, toast],
  );
  const mutate = useCallback(
    (fn: (w: Workspace, d: DocumentData) => void, message?: string, action?: FollowUp) =>
      update((d) => fn(currentWorkspace(d), d), message, action),
    [update],
  );
  const load = useCallback(
    async (initial = false) => {
      if (initial) setProblem('');
      else setSyncing(true);
      try {
        await queue.current;
        const d = await client.load(initialRole(location.pathname));
        const changed = runClock(d.work, 'BUSINESS', d.notices);
        const creatorChanged = runClock(d.creator, 'CREATOR', d.notices);
        if (changed || creatorChanged) save(d);
        if (initial || !dirty.current) commit(d);
        if (initial) {
          current.current = location.pathname + location.search + location.hash;
          go(current.current, true, true);
        } else toast('Workspace refreshed');
      } catch (e) {
        if (e instanceof SessionExpired) await expired();
        else if (initial) setProblem(messageOf(e));
        else toast(messageOf(e), 'error', { label: 'Try again', run: () => window.location.reload() });
      } finally {
        setSyncing(false);
      }
    },
    [commit, expired, go, save, toast],
  );
  useEffect(() => {
    if (!started.current) {
      started.current = true;
      void load(true);
    }
    const pop = () => {
      const to = location.pathname + location.search + location.hash;
      if (dirty.current) history.pushState(null, '', current.current);
      go(to, true);
    };
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a');
      if (
        !a ||
        e.defaultPrevented ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey ||
        e.button !== 0 ||
        a.target === '_blank' ||
        a.hasAttribute('download') ||
        a.origin !== location.origin ||
        !a.getAttribute('href')
      )
        return;
      if (a.getAttribute('href') === '#content') return;
      e.preventDefault();
      go(a.pathname + a.search + a.hash);
    };
    const unload = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener('popstate', pop);
    document.addEventListener('click', click);
    window.addEventListener('beforeunload', unload);
    let polling = false;
    timer.current = setInterval(async () => {
      if (
        polling ||
        !latest.current ||
        document.hidden ||
        ['GUEST', 'NEW'].includes(latest.current.role)
      )
        return;
      polling = true;
      try {
        await queue.current;
        const current = latest.current;
        const draft = structuredClone(current);
        const due = runClock(draft.work, 'BUSINESS', draft.notices);
        const dueCreator = runClock(draft.creator, 'CREATOR', draft.notices);
        if (due || dueCreator) {
          commit(draft);
          save(draft);
          if ((draft.role === 'BUSINESS' && due) || (draft.role === 'CREATOR' && dueCreator))
            toast('Publishing status updated', 'info', {
              label: 'View',
              run: () => go('/notifications'),
            });
          return;
        }
        const notices = await client.notifications();
        if (current === latest.current && JSON.stringify(current.notices) !== JSON.stringify(notices))
          commit({ ...current, notices });
      } catch (error) {
        if (error instanceof SessionExpired) await expired();
      } finally {
        polling = false;
      }
    }, 30000);
    return () => {
      if (timer.current) clearInterval(timer.current);
      window.removeEventListener('popstate', pop);
      document.removeEventListener('click', click);
      window.removeEventListener('beforeunload', unload);
    };
  }, [go, load, commit, toast, save, expired]);
  const path = target.split(/[?#]/)[0];
  const query = new URLSearchParams(target.split('?')[1]?.split('#')[0]);
  async function auth(kind: 'register' | 'login', args: AuthInput) {
    await queue.current;
    const d = await client[kind](args);
    if (kind === 'register' && data?.language === 'ne') {
      d.language = 'ne';
      save(d);
    }
    commit(d);
    const next = safeReturn(query.get('next'));
    if (kind === 'register' && next) sessionStorage.setItem('after-setup', next);
    go(kind === 'register' ? '/onboarding' : next || home(d.role), true, true);
    if (kind === 'login') toast('Welcome back');
  }
  async function logout(url = '/login') {
    const ok = await ask({
      title: 'Sign out of Redflie on this device?',
      body: dirty.current
        ? 'Your unsaved edits will be discarded.'
        : 'You can sign in again whenever you’re ready.',
      confirm: 'Sign out',
      loading: 'Signing out…',
    });
    if (!ok) return;
    try {
      await queue.current;
      const d = await client.logout();
      commit(d);
      go(url, true, true);
      toast('Signed out', 'info');
    } catch (e) {
      toast(messageOf(e), 'error');
    }
  }
  async function preview(role: Role) {
    if (
      dirty.current &&
      !(await ask({
        title: 'Discard unsaved changes?',
        body: 'Your changes will not be saved when you switch workspaces.',
        cancel: 'Keep editing',
        confirm: 'Discard',
        danger: true,
      }))
    )
      return;
    try {
      if (data?.demo && data.role !== 'GUEST') {
        update((d) => {
          d.role = role;
        });
      } else {
        await queue.current;
        commit(await client.preview(role));
      }
      go(home(role), false, true);
    } catch (e) {
      toast(messageOf(e), 'error');
    }
  }
  async function copy(text: string, name = 'Copied to clipboard') {
    try {
      await navigator.clipboard.writeText(text);
      toast(name);
    } catch {
      await ask({
        title: 'Copy text',
        body: (
          <textarea
            aria-label="Copy this text"
            readOnly
            value={text}
            rows={5}
            onFocus={(e) => e.target.select()}
          />
        ),
        confirm: 'Done',
      });
    }
  }
  useEffect(() => {
    document.documentElement.lang = data?.language || 'en';
  }, [data?.language]);
  if (!data)
    return (
      <div className="boot">
        <Brand />
        {problem ? <ErrorBox message={problem} retry={() => load(true)} /> : <Skeleton />}
      </div>
    );
  const role = data.role,
    ws = currentWorkspace(data),
    profile =
      role === 'ADMIN'
        ? adminProfile
        : role === 'CONSUMER'
          ? data.shop.profile
          : role === 'NEW'
            ? data.newProfile
            : ws.profile;
  const t = (key: string, ne?: string) => translate(data.language, key, ne);
  return (
    <AppContext.Provider
      value={{
        data,
        role,
        profile,
        ws,
        plan: getPlan(ws),
        path,
        query,
        target,
        go,
        update,
        mutate,
        toast,
        ask,
        copy,
        auth,
        logout,
        preview,
        markDirty,
        refresh: () => load(false),
        syncing,
        t,
      }}
    >
      <LocaleContext.Provider value={t}>
        <a className="skip-link" href="#content">
          Skip to content
        </a>
        {saveError && (
          <div className="persist-error" role="alert">
            Your changes aren’t synced. <button onClick={() => save(data)}>Try again</button>
          </div>
        )}
        {children}
        {dialog && (
          <Confirm
            prompt={dialog}
            close={(a) => {
              setDialog(undefined);
              dialog.resolve(a);
            }}
          />
        )}
        <div className="toasts" aria-live="polite">
          {snacks.map((n) => {
            const Icon = n.tone === 'error' ? CircleAlert : n.tone === 'info' ? Info : CircleCheck;
            const remove = () => setSnacks((a) => a.filter((s) => s.id !== n.id));
            return (
              <div className={'toast ' + n.tone} key={n.id}>
                <Icon size={20} />
                <span>{t(n.message)}</span>
                {n.action && (
                  <button
                    onClick={() => {
                      remove();
                      n.action!.run();
                    }}
                  >
                    {n.action.label}
                  </button>
                )}
                <IconButton label="Dismiss message" icon={X} onClick={remove} />
              </div>
            );
          })}
        </div>
      </LocaleContext.Provider>
    </AppContext.Provider>
  );
}
