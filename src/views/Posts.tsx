'use client';
import { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Copy,
  CopyPlus,
  Files,
  PenLine,
  Plus,
  RotateCw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  ago,
  canUse,
  editable,
  getMedia,
  label,
  notice,
  platforms,
  postTime,
  problem,
  targetAccounts,
  uid,
  when,
  type Post,
} from '@/services/core';
import { baseFilters, previewAdapter, unavailableMetrics, wait, type Filters } from '@/services/preview';
import { useApp } from '@/ui/state';
import {
  Alert,
  Avatar,
  Button,
  Empty,
  Field,
  Header,
  InlineLink,
  MediaView,
  Menu,
  Modal,
  Pagination,
  Panel,
  Pill,
  PlatformMark,
  SearchBox,
  Select,
  Status,
  Tabs,
  cx,
  toggleItem,
} from '@/ui/kit';
import { Gallery } from './Creative';
import './publishing.css';

const stages = [
  { id: '', label: 'All' },
  { id: 'DRAFT', label: 'Drafts' },
  { id: 'SCHEDULED', label: 'Scheduled' },
  { id: 'PUBLISHED', label: 'Published' },
  { id: 'FAILED', label: 'Needs attention' },
  { id: 'CANCELLED', label: 'Cancelled' },
];
function usePostActions() {
  const { mutate, role, ask, go, toast } = useApp();
  const [busy, setBusy] = useState('');
  async function retry(ids: string[]) {
    setBusy(ids[0]);
    await wait(500);
    let failed = 0;
    mutate((w, d) => {
      for (const p of w.posts) {
        if (!ids.includes(p.id) || !problem(p)) continue;
        const usable = targetAccounts(w, p).filter(canUse).length;
        if (!usable) {
          failed++;
          continue;
        }
        p.status = usable === p.targets.length ? 'PUBLISHED' : 'PARTIALLY_PUBLISHED';
        p.error = p.status === 'PUBLISHED' ? undefined : 'Reconnect inactive accounts.';
        p.published = ago(0);
        d.notices.unshift(
          notice(
            role,
            p.error ? 'Some targets need attention' : 'Post published',
            p.title,
            '/app/posts?post=' + p.id,
            'post',
          ),
        );
      }
    });
    setBusy('');
    if (failed)
      toast('Reconnect the affected accounts before retrying.', 'error', {
        label: 'Accounts',
        run: () => go('/app/accounts'),
      });
    else toast('Retried failed targets in preview');
  }
  async function remove(ids: string[]) {
    if (
      !(await ask({
        title: ids.length === 1 ? 'Delete this post?' : `Delete ${ids.length} posts?`,
        body: 'This removes the post and its targets. Published copies on social networks are not affected.',
        confirm: 'Delete',
        danger: true,
        loading: 'Deleting…',
      }))
    )
      return false;
    mutate(
      (w, d) => {
        w.posts = w.posts.filter((p) => !ids.includes(p.id));
        d.shop.saved = d.shop.saved.filter((id) => !ids.includes(id));
        d.notices = d.notices.filter((n) => !ids.some((id) => n.link === '/app/posts?post=' + id));
      },
      ids.length === 1 ? 'Post deleted' : 'Posts deleted',
    );
    return true;
  }
  function duplicate(p: Post) {
    const id = uid();
    mutate(
      (w) =>
        w.posts.unshift({
          ...p,
          id,
          created: ago(0),
          status: 'DRAFT',
          title: p.title + ' · Copy',
          scheduled: undefined,
          published: undefined,
          error: undefined,
        }),
      'Saved a duplicate draft',
      { label: 'Edit', run: () => go('/app/studio/' + id) },
    );
  }
  return { retry, remove, duplicate, busy };
}
export function InsightMetrics({
  metrics = unavailableMetrics,
}: {
  metrics?: Record<string, number | null>;
}) {
  return (
    <div className="insight-grid">
      {Object.entries(metrics).map(([name, value]) => (
        <div key={name}>
          <span>{name}</span>
          <strong>{value === null ? '-' : value.toLocaleString()}</strong>
          {value === null && <small>Not provided by this platform.</small>}
        </div>
      ))}
    </div>
  );
}
function Destinations({ post, compact = false }: { post: Post; compact?: boolean }) {
  const { ws } = useApp();
  const targets = targetAccounts(ws, post);
  if (!targets.length) return <small>No targets selected</small>;
  return (
    <div className={cx('destinations', compact && 'tiny')}>
      {targets.map((a, i) => {
        const status =
          post.status === 'PUBLISHED' || (post.status === 'PARTIALLY_PUBLISHED' && i === 0)
            ? 'Sent'
            : problem(post)
              ? 'Failed'
              : post.status === 'SCHEDULED'
                ? 'Queued'
                : label(post.status);
        const error = status === 'Failed' ? post.error : undefined;
        return (
          <div key={a.id} title={error || `${a.name} · ${status}`}>
            {compact ? (
              <PlatformMark platform={a.platform} size={16} />
            ) : (
              <Avatar name={a.name} src={a.avatar} platform={a.platform} size={38} />
            )}
            <span className="min-w-0">
              <span className="clip">@{a.handle}</span>
              {error && !compact && <small className="danger-text">{error}</small>}
            </span>
            {compact ? (
              <small className={error ? 'danger-text' : ''}>{status}</small>
            ) : (
              <Status value={status} />
            )}
          </div>
        );
      })}
    </div>
  );
}
export function PostDrawer({ post, close }: { post: Post; close: () => void }) {
  const { ws, copy } = useApp();
  const { retry, remove, busy } = usePostActions();
  return (
    <Modal
      title={
        <>
          {'Post details'} <Status value={post.status} />
        </>
      }
      drawer
      onClose={close}
      footer={
        <>
          <Button
            variant="danger"
            icon={Trash2}
            onClick={async () => {
              if (await remove([post.id])) close();
            }}
          >
            Delete post
          </Button>
          {problem(post) && (
            <Button icon={RotateCw} onClick={() => retry([post.id])} busy={busy ? 'Retrying…' : ''}>
              Retry failed targets
            </Button>
          )}
          {editable(post) && (
            <Button href={'/app/studio/' + post.id} icon={PenLine}>
              Edit post
            </Button>
          )}
        </>
      }
    >
      <div className="flow">
        <Gallery items={getMedia(ws, post)} alt={post.title} />
        <div className="spread">
          <h3>Caption</h3>
          <Button
            icon={Copy}
            size="sm"
            variant="ghost"
            onClick={() => copy(post.caption, 'Caption copied')}
          >
            Copy caption
          </Button>
        </div>
        <p className="whitespace-pre-wrap">{post.caption}</p>
        <div className="well flow">
          <div className="spread">
            <span>Created</span>
            <b>{when(post.created)}</b>
          </div>
          {post.scheduled && (
            <div className="spread">
              <span>Scheduled</span>
              <b>{when(post.scheduled)}</b>
            </div>
          )}
          {post.published && (
            <div className="spread">
              <span>Published</span>
              <b>{when(post.published)}</b>
            </div>
          )}
          <small>Asia/Kathmandu (GMT+5:45)</small>
        </div>
        <h3>Destinations</h3>
        <Destinations post={post} />
        {problem(post) && (
          <Alert tone="error" action={<InlineLink href="/app/accounts">Reconnect</InlineLink>}>
            {post.error || 'One or more targets failed.'}
          </Alert>
        )}
        <h3>Post insights</h3>
        <InsightMetrics />
        <small>Platform insights depend on Meta permissions and can take time to appear.</small>
      </div>
    </Modal>
  );
}
export function FilterPanel({
  filters,
  apply,
  close,
  calendar = false,
}: {
  filters: Filters;
  apply: (f: Filters) => void;
  close: () => void;
  calendar?: boolean;
}) {
  const { ws } = useApp();
  const [f, set] = useState(filters);
  const patch = (v: Partial<Filters>) => set({ ...f, ...v });
  const invalid = !!(f.until && f.from && f.until < f.from);
  return (
    <Modal
      title={calendar ? 'Calendar filters' : 'More filters'}
      size="narrow"
      onClose={close}
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              apply({ ...baseFilters });
              close();
            }}
          >
            Clear filters
          </Button>
          <Button
            onClick={() => {
              apply(f);
              close();
            }}
            disabled={invalid}
            title={invalid ? 'Check the date range' : 'Apply filters'}
          >
            Apply filters
          </Button>
        </>
      }
    >
      <div className="flow">
        <Field label="Account">
          <Select
            label="Filter by account"
            value={f.account}
            placeholder="All accounts"
            options={ws.accounts.map((a) => ({ id: a.id, label: a.platform + ' · @' + a.handle }))}
            onChange={(account) => patch({ account })}
          />
        </Field>
        <Field label="Platform">
          <Select
            label="Filter by platform"
            value={f.platform}
            placeholder="All platforms"
            options={platforms}
            onChange={(platform) => patch({ platform })}
          />
        </Field>
        {calendar ? (
          <Field label="Status">
            <Select
              label="Status"
              options={[stages[0], stages[2], stages[3]]}
              value={f.status}
              onChange={(status) => patch({ status })}
            />
          </Field>
        ) : (
          <>
            <div className="grid-two">
              <Field label="From">
                <input type="date" value={f.from} onChange={(e) => patch({ from: e.target.value })} />
              </Field>
              <Field label="Until" error={invalid ? 'Choose a later end date.' : ''}>
                <input type="date" value={f.until} onChange={(e) => patch({ until: e.target.value })} />
              </Field>
            </div>
            <Field label="Sort">
              <Select
                label="Sort posts"
                options={['Newest first', 'Oldest first', 'Scheduled soonest']}
                value={f.sort}
                onChange={(sort) => patch({ sort })}
              />
            </Field>
          </>
        )}
      </div>
    </Modal>
  );
}
export default function Posts() {
  const { ws, copy, query, go } = useApp();
  const { retry, remove, duplicate, busy } = usePostActions();
  const queryValues = () =>
    Object.fromEntries(Object.entries(baseFilters).map(([k, v]) => [k, query.get(k) || v])) as Filters;
  const f = queryValues();
  const [search, setSearch] = useState({ from: f.q, text: f.q });
  const q = search.from === f.q ? search.text : f.q;
  const typing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [panel, setPanel] = useState(false);
  const [selected, select] = useState<string[]>([]);
  const [size, setSize] = useState(10);
  const [page, setPage] = useState(1);
  const openId = query.get('post');
  const detail = ws.posts.find((p) => p.id === openId);
  function sync(next: Filters, post?: string, replace = true) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) {
      if (v !== baseFilters[k as keyof Filters]) params.set(k, v);
    }
    if (post) params.set('post', post);
    go('/app/posts' + (params.size ? '?' + params.toString() : ''), replace);
  }
  function filter(next: Filters) {
    clearTimeout(typing.current);
    setSearch({ from: next.q, text: next.q });
    setPage(1);
    select([]);
    sync(next);
  }
  function setQ(value: string) {
    clearTimeout(typing.current);
    setSearch({ from: f.q, text: value });
    typing.current = setTimeout(() => filter({ ...f, q: value }), 190);
  }
  useEffect(() => () => clearTimeout(typing.current), []);
  const posts = previewAdapter.posts(ws, f).data;
  const active = Math.min(page, Math.ceil(posts.length / size) || 1);
  const visible = posts.slice((active - 1) * size, active * size);
  const chips = (Object.keys(f) as (keyof Filters)[]).filter(
    (k) => f[k] !== baseFilters[k] && k !== 'q' && k !== 'status',
  );
  const chosen = ws.posts.filter((p) => selected.includes(p.id));
  const failed = chosen.filter(problem).map((p) => p.id);
  const newPost = (
    <Button href="/app/studio" icon={Plus}>
      New post
    </Button>
  );
  return (
    <>
      <Header
        title="Posts"
        badge={<Pill>{posts.length}</Pill>}
        sub="All your content, from first drafts to published posts."
        actions={newPost}
      />
      <Panel className="post-page">
        <div className="flow">
          <div className="actions">
            <SearchBox value={q} onChange={setQ} placeholder="Search posts" />
            <Button variant="outline" icon={SlidersHorizontal} onClick={() => setPanel(true)}>
              More filters{chips.length ? ` (${chips.length})` : ''}
            </Button>
            {chips.length || q || f.status ? (
              <Button variant="ghost" onClick={() => filter({ ...baseFilters })}>
                Clear filters
              </Button>
            ) : null}
          </div>
          {chips.length > 0 && (
            <div className="actions">
              {chips.map((k) => (
                <button
                  className="chip"
                  key={k}
                  aria-label={'Remove ' + k + ' filter'}
                  onClick={() => filter({ ...f, [k]: baseFilters[k] })}
                >
                  {label(k)}: {k === 'account' ? ws.accounts.find((a) => a.id === f[k])?.platform : f[k]}
                  <X size={13} />
                </button>
              ))}
            </div>
          )}
          <Tabs
            label="Post status"
            kind="underline"
            value={f.status}
            options={stages}
            onChange={(status) => filter({ ...f, q, status })}
          />
          {visible.length > 0 && (
            <div className={cx('spread bulk-strip', !!chosen.length && 'bulk-on')}>
              <label className="row">
                <input
                  type="checkbox"
                  aria-label="Select posts on this page"
                  checked={visible.every((p) => selected.includes(p.id))}
                  onChange={(e) =>
                    select(
                      e.target.checked
                        ? Array.from(new Set([...selected, ...visible.map((p) => p.id)]))
                        : selected.filter((id) => !visible.some((p) => p.id === id)),
                    )
                  }
                />
                {chosen.length ? chosen.length + ' selected' : 'Select page'}
              </label>
              {!!chosen.length && (
                <div className="actions">
                  {failed.length > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      busy={busy ? 'Retrying…' : ''}
                      onClick={async () => {
                        await retry(failed);
                        select([]);
                      }}
                    >
                      Retry failed
                    </Button>
                  )}
                  <Button
                    variant="danger"
                    icon={Trash2}
                    size="sm"
                    onClick={async () => {
                      if (await remove(chosen.map((p) => p.id))) select([]);
                    }}
                  >
                    Delete
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => select([])}>
                    Clear
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
        {!visible.length ? (
          <Empty
            icon={ws.posts.length ? Search : Files}
            title={ws.posts.length ? 'No posts match these filters' : 'Create your first post'}
            sub={
              ws.posts.length
                ? 'Try another search or change the date range.'
                : 'A short brief is all you need to begin.'
            }
          >
            {ws.posts.length ? (
              <Button onClick={() => filter({ ...baseFilters })}>Clear filters</Button>
            ) : (
              newPost
            )}
          </Empty>
        ) : (
          visible.map((p) => (
            <article className="post-line" key={p.id}>
              <input
                type="checkbox"
                checked={selected.includes(p.id)}
                aria-label={'Select ' + p.title}
                onChange={() => select(toggleItem(selected, p.id))}
              />
              <button
                onClick={() => sync(f, p.id, false)}
                aria-label={'Open ' + p.title}
                className="post-thumb-lg"
              >
                <MediaView item={getMedia(ws, p)[0]} alt={p.title} />
              </button>
              <div className="post-main">
                <div className="actions">
                  <Status value={p.status} />
                  <small>{when(postTime(p))}</small>
                </div>
                <button className="snippet" onClick={() => sync(f, p.id, false)}>
                  {p.caption}
                </button>
                <Destinations post={p} compact />
              </div>
              <div className="actions post-ops">
                {editable(p) && (
                  <Button size="sm" variant="outline" icon={PenLine} href={'/app/studio/' + p.id}>
                    Edit
                  </Button>
                )}
                {problem(p) && (
                  <Button
                    variant="outline"
                    busy={busy === p.id ? 'Retrying…' : ''}
                    size="sm"
                    icon={RotateCw}
                    onClick={() => retry([p.id])}
                  >
                    Retry
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => sync(f, p.id, false)}>
                  View <ChevronRight size={14} />
                </Button>
                <Menu
                  label={'Actions for ' + p.title}
                  items={[
                    { name: 'Copy caption', icon: Copy, run: () => copy(p.caption, 'Caption copied') },
                    { name: 'Duplicate', icon: CopyPlus, run: () => duplicate(p) },
                    {
                      name: 'Delete',
                      danger: true,
                      divider: true,
                      icon: Trash2,
                      run: () => remove([p.id]),
                    },
                  ]}
                />
              </div>
            </article>
          ))
        )}
        <Pagination
          page={active}
          total={posts.length}
          size={size}
          setPage={(n) => {
            setPage(n);
            document.getElementById('main-scroll')?.scrollTo(0, 0);
          }}
          setSize={setSize}
        />
      </Panel>
      {panel && <FilterPanel filters={f} close={() => setPanel(false)} apply={filter} />}
      {detail ? (
        <PostDrawer post={detail} close={() => sync(f)} />
      ) : (
        openId && (
          <Modal title="Post not found" onClose={() => sync(f)}>
            <p>This post is no longer available.</p>
          </Modal>
        )
      )}
    </>
  );
}
