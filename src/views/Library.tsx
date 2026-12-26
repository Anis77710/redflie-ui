'use client';
import WebImage from 'next/image';
import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Film,
  Image as ImageIcon,
  Link2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Unplug,
  Upload,
} from 'lucide-react';
import {
  Alert,
  Avatar,
  Button,
  Empty,
  Field,
  Header,
  IconButton,
  InlineLink,
  MediaView,
  Menu,
  Modal,
  Pagination,
  Panel,
  Password,
  Pill,
  PlatformMark,
  SearchBox,
  Select,
  Status,
  Switch,
  Tabs,
  cx,
  toggleItem,
  useDebounce,
} from '@/ui/kit';
import { RouteLink, useApp } from '@/ui/state';
import {
  ago,
  at,
  canUse,
  daysUntil,
  expired,
  fmt,
  instant,
  local,
  money,
  platforms,
  roadmap,
  uid,
  validUrl,
  type Account,
  type MediaItem,
  type Platform,
} from '@/services/core';
import { wait } from '@/services/preview';
import './library.css';

type CloseProps = { close: () => void };
export function ConnectDrawer({
  close,
  account,
  onConnect,
}: { account?: Account; onConnect?: (a: Account) => void } & CloseProps) {
  const { mutate, ws, plan } = useApp();
  const [tab, setTab] = useState(account ? 'Manual token' : 'One-click');
  const [item, set] = useState<Account>(
    account || {
      id: uid(),
      name: ws.profile.business,
      handle: '',
      avatar: '',
      platform: 'Instagram',
      active: true,
      externalId: '',
      method: 'Manual',
      expiry: '',
    },
  );
  const [token, setToken] = useState('');
  const [refresh, setRefresh] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const over = !account && ws.accounts.length >= plan.accounts;
  function patch(args: Partial<Account>) {
    set({ ...item, ...args });
    setError('');
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (over || busy) return;
    if (
      !item.externalId.trim() ||
      !item.name.trim() ||
      !item.handle.replace(/^@/, '').trim() ||
      (!token.trim() && !account)
    )
      return setError('Enter an account ID, username, display name and sample token.');
    if (item.avatar && !validUrl(item.avatar) && !item.avatar.startsWith('/art/'))
      return setError('Enter a valid avatar URL.');
    if (
      ws.accounts.some(
        (a) => a.id !== item.id && a.platform === item.platform && a.externalId === item.externalId,
      )
    )
      return setError('This account is already connected.');
    setBusy(true);
    await wait();
    const accountData = {
      ...item,
      handle: item.handle.trim().replace(/^@/, ''),
      name: item.name.trim(),
    };
    mutate(
      (w) => {
        if (account) w.accounts = w.accounts.map((a) => (a.id === item.id ? accountData : a));
        else w.accounts.push(accountData);
      },
      account ? 'Account updated' : 'Preview account added',
    );
    setToken('');
    setRefresh('');
    onConnect?.(accountData);
    close();
  }
  return (
    <Modal
      drawer
      title={account ? 'Edit account' : 'Connect account'}
      busy={busy}
      onClose={close}
      footer={
        tab === 'Manual token' && !over ? (
          <>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button form="account-form" type="submit" busy={busy ? 'Saving…' : ''}>
              {account ? 'Save changes' : 'Connect account'}
            </Button>
          </>
        ) : undefined
      }
    >
      <form id="account-form" onSubmit={submit} className="flow">
        {over ? (
          <Alert tone="warn">
            Your {plan.name} plan allows {plan.accounts} accounts. Disconnect an account or{' '}
            <RouteLink className="text-link" href="/app/billing">
              view plans
            </RouteLink>
            .
          </Alert>
        ) : (
          <>
            {!account && (
              <Tabs
                value={tab}
                onChange={setTab}
                label="Connection method"
                options={['One-click', 'Manual token']}
              />
            )}
            {tab === 'One-click' ? (
              <>
                <div className="meta-art">
                  <PlatformMark size={55} platform="Instagram" />
                  <Link2 size={26} />
                  <PlatformMark size={55} platform="Facebook" />
                </div>
                <h2>Connect through Meta</h2>
                <p className="muted">
                  With Meta sign-in, you can give Redflie permission to import the Pages and Instagram
                  professional accounts you manage.
                </p>
                {[...platforms].reverse().map((p) => (
                  <Button
                    key={p}
                    variant="outline"
                    disabled
                    title="Meta sign-in isn’t configured on this server"
                  >
                    <PlatformMark platform={p} />
                    Continue with {p}
                  </Button>
                ))}
                <Alert tone="warn">
                  Meta sign-in isn’t configured on this server. Use a manual token instead.
                </Alert>
                <Button onClick={() => setTab('Manual token')} end={ArrowRight}>
                  Use manual token
                </Button>
              </>
            ) : (
              <>
                <Alert>
                  Preview only. Use a sample value, not a real access token. Token fields are discarded
                  and no network account is connected.
                </Alert>
                {!account ? (
                  <>
                    <Field label="Platform">
                      <Select
                        value={item.platform}
                        options={[
                          { id: 'Instagram', label: 'Instagram Professional' },
                          { id: 'Facebook', label: 'Facebook Page' },
                        ]}
                        label="Platform"
                        onChange={(v) => patch({ platform: v as Platform })}
                      />
                    </Field>
                    <Field label="Platform account ID">
                      <input
                        value={item.externalId}
                        placeholder="e.g. 1024190"
                        onChange={(e) => patch({ externalId: e.target.value })}
                      />
                    </Field>
                  </>
                ) : (
                  <div className="row">
                    <PlatformMark platform={item.platform} />
                    <b>{item.platform}</b>
                    <small>ID {item.externalId}</small>
                  </div>
                )}
                <div className="grid-two">
                  <Field label="Username">
                    <input
                      value={item.handle}
                      placeholder="@yourshop"
                      onChange={(e) => patch({ handle: e.target.value })}
                    />
                  </Field>
                  <Field label="Display name">
                    <input value={item.name} onChange={(e) => patch({ name: e.target.value })} />
                  </Field>
                </div>
                <div className="row">
                  <Avatar name={item.name} src={item.avatar} size={50} />
                  <Field label="Avatar URL (optional)">
                    <input
                      value={item.avatar}
                      placeholder="https://"
                      onChange={(e) => patch({ avatar: e.target.value })}
                    />
                  </Field>
                </div>
                <Field
                  label="Access token"
                  helper={account ? 'Leave blank to keep current.' : 'Enter a sample value only.'}
                >
                  <Password
                    minimum={1}
                    autoComplete="off"
                    placeholder="Sample token"
                    value={token}
                    onChange={setToken}
                  />
                </Field>
                <Field label="Refresh token (optional)">
                  <Password
                    minimum={1}
                    autoComplete="off"
                    value={refresh}
                    placeholder="Sample refresh token"
                    onChange={setRefresh}
                  />
                </Field>
                <Field label="Token expires" helper="Asia/Kathmandu">
                  <input
                    type="datetime-local"
                    value={item.expiry ? local(item.expiry) : ''}
                    onChange={(e) => patch({ expiry: e.target.value ? instant(e.target.value) : '' })}
                  />
                </Field>
                <label className="row">
                  <input
                    type="checkbox"
                    checked={item.active}
                    onChange={(e) => patch({ active: e.target.checked })}
                  />{' '}
                  Active
                </label>
                {error && <Alert tone="error">{error}</Alert>}
              </>
            )}
          </>
        )}
      </form>
    </Modal>
  );
}
export function Accounts() {
  const { ws, mutate, plan, ask, query, go, toast } = useApp();
  const [panel, setPanel] = useState<Account | 'new' | 'help' | null>(
    query.has('connect') ? 'new' : null,
  );
  const [busy, setBusy] = useState('');
  useEffect(() => {
    if (query.has('oauth')) {
      toast(
        query.get('oauth') === 'success'
          ? 'Account connected'
          : 'Connection failed: ' + (query.get('reason') || 'Meta sign-in unavailable'),
        query.get('oauth') === 'success' ? 'success' : 'error',
      );
      go('/app/accounts', true);
    }
  }, [query, go, toast]);
  const close = () => {
    setPanel(null);
    if (query.has('connect')) go('/app/accounts', true);
  };
  async function disconnect(a: Account) {
    if (
      !(await ask({
        title: `Disconnect @${a.handle}?`,
        body: 'Redflie will stop posting to this account and remove it from posts that target it.',
        confirm: 'Disconnect',
        danger: true,
        loading: 'Disconnecting…',
      }))
    )
      return;
    mutate((w) => {
      w.accounts = w.accounts.filter((x) => x.id !== a.id);
      w.posts.forEach((p) => {
        p.targets = p.targets.filter((id) => id !== a.id);
      });
    }, 'Account disconnected');
  }
  async function renew(a: Account) {
    setBusy(a.id);
    await wait(460);
    mutate((w) => {
      const acc = w.accounts.find((b) => b.id === a.id)!;
      acc.refreshed = ago(0);
      acc.expiry = at(60);
    }, 'Preview token expiry refreshed');
    setBusy('');
  }
  const add = (
    <Button icon={Plus} onClick={() => setPanel('new')}>
      Connect account
    </Button>
  );
  return (
    <>
      <Header title="Accounts" sub="The profiles your posts can go to." actions={add} />
      <div className="flow">
        <Panel className="plan-strip">
          <div className="spread flex-wrap">
            <div className="actions">
              <Pill tone="red-tint">{plan.name} plan</Pill>
              <b>{money(plan.price)}/month</b>
              <span className="muted">
                {ws.accounts.filter(canUse).length} active · {ws.accounts.length} of {plan.accounts}{' '}
                connected
              </span>
            </div>
            <InlineLink href="/app/billing">Manage plan</InlineLink>
          </div>
        </Panel>
        {ws.accounts.length ? (
          <div className="grid-two">
            {ws.accounts.map((a) => {
              const days = daysUntil(a.expiry);
              return (
                <Panel key={a.id} className="social-account flow">
                  <div className="spread">
                    <div className="row">
                      <Avatar src={a.avatar} name={a.name} platform={a.platform} size={52} />
                      <div>
                        <h3>{a.name}</h3>
                        <span className="muted break">@{a.handle}</span>
                      </div>
                    </div>
                    <Switch
                      label={'Activate ' + a.name + ' on ' + a.platform}
                      checked={a.active}
                      onChange={(v) =>
                        mutate(
                          (w) => {
                            w.accounts.find((b) => b.id === a.id)!.active = v;
                          },
                          v ? 'Account activated' : 'Account paused',
                        )
                      }
                    />
                  </div>
                  <div className="spread flex-wrap">
                    <span className="row">
                      <PlatformMark platform={a.platform} />
                      {a.platform === 'Instagram' ? 'Instagram Professional' : 'Facebook Page'}
                    </span>
                    <Status value={a.active ? 'Active' : 'Paused'} />
                  </div>
                  <div className={cx('row well', expired(a) && 'danger-text')}>
                    <Clock size={17} />
                    {!a.expiry
                      ? 'No token expiry provided'
                      : days <= 0
                        ? 'Token expired, reconnect'
                        : `Token expires in ${days} days`}
                  </div>
                  <div className="actions">
                    <Button size="sm" variant="outline" onClick={() => setPanel(a)} icon={Pencil}>
                      Edit
                    </Button>
                    {a.method === 'Meta' && (
                      <Button
                        size="sm"
                        variant="outline"
                        busy={busy === a.id ? 'Refreshing…' : ''}
                        icon={RefreshCw}
                        onClick={() => (expired(a) ? setPanel(a) : renew(a))}
                      >
                        {expired(a) ? 'Reconnect' : 'Refresh token'}
                      </Button>
                    )}
                    <Button size="sm" variant="danger" icon={Unplug} onClick={() => disconnect(a)}>
                      Disconnect
                    </Button>
                  </div>
                </Panel>
              );
            })}
          </div>
        ) : (
          <Panel>
            <Empty
              title="Connect your first account"
              icon={Link2}
              sub="Choose a Facebook Page or an Instagram professional profile."
            >
              {add}
              <Button variant="outline" onClick={() => setPanel('help')}>
                How connecting works
              </Button>
            </Empty>
          </Panel>
        )}
        <Panel
          title="Platform readiness"
          action={
            <Button icon={CircleHelp} size="sm" variant="ghost" onClick={() => setPanel('help')}>
              How connecting works
            </Button>
          }
        >
          <div className="platform-grid">
            {[...platforms, ...roadmap].map((p, i) => (
              <div className="spread" key={p}>
                <div className="row">
                  {i < 2 ? <PlatformMark platform={p} size={28} /> : <span className="roadmap-dot" />}
                  <div>
                    <b>
                      {p}
                      {i === 0 ? ' Professional' : i === 1 ? ' Page' : ''}
                    </b>
                    <small className="block">
                      {i < 2 ? 'Manual preview · OAuth needs setup' : 'Coming soon'}
                    </small>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={i >= 2}
                  title={i < 2 ? 'Connect account' : 'Publishing on ' + p + ' is coming soon'}
                  onClick={() => setPanel('new')}
                >
                  Connect
                </Button>
              </div>
            ))}
          </div>
        </Panel>
      </div>
      {panel === 'help' ? (
        <Modal title="How connecting works" onClose={close} drawer>
          <div className="flow">
            <h3>1. Choose a Meta profile</h3>
            <p>
              Use a Facebook Page or a professional Instagram profile. Personal accounts can’t publish
              through this workspace.
            </p>
            <h3>2. Grant access</h3>
            <p>
              Meta sign-in requires provider setup. In this preview, manual connections accept sample
              details only.
            </p>
            <h3>3. Choose your destinations</h3>
            <p>Active accounts appear in Studio. You can pause or disconnect them here.</p>
            <Button onClick={() => setPanel('new')}>Connect account</Button>
          </div>
        </Modal>
      ) : (
        panel && <ConnectDrawer close={close} account={panel === 'new' ? undefined : panel} />
      )}
    </>
  );
}
function mime(url: string) {
  const ext = url.split(/[?#]/)[0].split('.').pop()?.toLowerCase() || '';
  return (
    (
      {
        mp4: 'video/mp4',
        mov: 'video/quicktime',
        webm: 'video/webm',
        png: 'image/png',
        gif: 'image/gif',
        webp: 'image/webp',
        avif: 'image/avif',
      } as Record<string, string>
    )[ext] || 'image/jpeg'
  );
}
export function AddMedia({ close, onAdded }: CloseProps & { onAdded?: (m: MediaItem) => void }) {
  const { mutate, ws } = useApp();
  const [url, setUrl] = useState('');
  const delayed = useDebounce(url.trim(), 400);
  const [type, setType] = useState('image/jpeg');
  const [kb, setKb] = useState('');
  const [dims, setDims] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const valid = validUrl(delayed);
  const video = type.startsWith('video');
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!validUrl(url)) return setError('Paste a valid https:// or http:// link.');
    if (ws.media.some((m) => m.url === url.trim()))
      return setError('This URL is already in your library.');
    if (!/^(video|image)\//.test(type)) return setError('Choose an image or video MIME type.');
    const item: MediaItem = {
      id: uid(),
      name: decodeURIComponentSafe(new URL(url).pathname.split('/').pop() || 'Hosted media'),
      url: url.trim(),
      at: ago(0),
      type,
      kb: kb ? +kb : undefined,
      width: dims[0],
      height: dims[1],
    };
    setBusy(true);
    await wait();
    mutate((w) => {
      w.media.unshift(item);
    }, 'Media added');
    onAdded?.(item);
    close();
  }
  return (
    <Modal
      title="Add media"
      drawer={!onAdded}
      onClose={close}
      busy={busy}
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button busy={busy ? 'Adding…' : ''} form="media-form" type="submit" disabled={!url.trim()}>
            {onAdded ? 'Add to library' : 'Add media'}
          </Button>
        </>
      }
    >
      <form className="flow" id="media-form" onSubmit={save}>
        <Alert>
          Redflie currently stores a link to a file you already host. Direct uploads are coming soon.
        </Alert>
        <div className="actions">
          <Pill tone="red-tint">From URL</Pill>
          <Button
            disabled
            variant="ghost"
            size="sm"
            icon={Upload}
            title="Direct uploads are coming soon"
          >
            Upload file
          </Button>
        </div>
        <Field label="Image or video URL" error={error}>
          <input
            data-initial
            type="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setType(mime(e.target.value));
              setError('');
              setDims([]);
            }}
            placeholder="https://example.com/saree.jpg"
            required
          />
        </Field>
        {valid && (
          <div className="media-preview">
            {video ? (
              <video
                src={delayed}
                controls
                onLoadedMetadata={(e) =>
                  setDims([e.currentTarget.videoWidth, e.currentTarget.videoHeight])
                }
                onError={() => setDims([-1, -1])}
              />
            ) : (
              <WebImage
                unoptimized
                width={400}
                height={220}
                loading="eager"
                src={delayed}
                alt="Linked file preview"
                referrerPolicy="no-referrer"
                onLoad={(e) => setDims([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])}
                onError={() => setDims([-1, -1])}
              />
            )}
            <small>
              {dims[0] > 0
                ? dims.join(' × ') + ' px'
                : dims[0] === -1
                  ? 'Preview unavailable. Verify this is a public file URL.'
                  : 'Loading preview…'}
            </small>
          </div>
        )}
        <div className="grid-two">
          <Field label="MIME type">
            <input value={type} onChange={(e) => setType(e.target.value)} />
          </Field>
          <Field label="Size in KB (optional)">
            <input
              min="1"
              type="number"
              value={kb}
              onChange={(e) => setKb(e.target.value)}
              placeholder="e.g. 320"
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
function decodeURIComponentSafe(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
function details(item: MediaItem) {
  return [
    item.width && item.width > 0 ? `${item.width} × ${item.height}` : item.type,
    item.kb ? `${item.kb} KB` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}
export function MediaLibrary({
  picker,
  initial = [],
  startAdd = false,
  close,
}: {
  picker?: (ids: string[]) => void;
  initial?: string[];
  startAdd?: boolean;
  close?: () => void;
}) {
  const { ws, mutate, copy, ask } = useApp();
  const [q, setQ] = useState('');
  const query = useDebounce(q);
  const [kind, setKind] = useState('All');
  const [sort, setSort] = useState('Newest first');
  const [add, setAdd] = useState(startAdd);
  const [view, setView] = useState('');
  const [selected, select] = useState<string[]>(initial);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(false);
  const list = ws.media
    .filter(
      (m) =>
        [m.url, m.name].join(' ').toLowerCase().includes(query.toLowerCase()) &&
        (kind === 'All' || m.type.startsWith(kind === 'Images' ? 'image' : 'video')),
    )
    .sort((a, b) => (sort === 'Newest first' ? b.at.localeCompare(a.at) : a.at.localeCompare(b.at)));
  const current = list.find((m) => m.id === view);
  const pageSize = picker ? 9 : 12;
  const active = Math.min(page, Math.ceil(list.length / pageSize) || 1);
  function toggle(id: string) {
    if (picker && selected.length >= 10 && !selected.includes(id)) {
      setLimit(true);
      return;
    }
    select(toggleItem(selected, id));
    setLimit(false);
  }
  const copyUrl = (url: string) => copy(new URL(url, location.origin).href, 'URL copied');
  async function remove(ids: string[]) {
    if (
      !(await ask({
        title: ids.length > 1 ? `Delete ${ids.length} media items?` : 'Delete this media?',
        body: 'This removes the selection from your library and detaches it from any posts. The hosted file itself stays where it is.',
        confirm: 'Delete',
        danger: true,
        loading: 'Deleting…',
      }))
    )
      return;
    mutate((w) => {
      w.media = w.media.filter((m) => !ids.includes(m.id));
      w.posts.forEach((p) => {
        p.media = p.media.filter((id) => !ids.includes(id));
      });
    }, 'Media deleted');
    select(selected.filter((id) => !ids.includes(id)));
    setView('');
  }
  const openAdd = (
    <Button icon={Plus} onClick={() => setAdd(true)}>
      {picker ? 'Add from URL' : 'Add media'}
    </Button>
  );
  const body = (
    <div className="flow">
      <div className="actions">
        <SearchBox
          value={q}
          placeholder="Search filename or URL"
          onChange={(v) => {
            setQ(v);
            setPage(1);
          }}
        />
        <Tabs
          label="Media type"
          options={['All', 'Images', 'Videos']}
          value={kind}
          onChange={(v) => {
            setKind(v);
            setPage(1);
          }}
        />
        {!picker ? (
          <Select
            label="Sort media"
            options={['Newest first', 'Oldest first']}
            value={sort}
            onChange={setSort}
          />
        ) : (
          openAdd
        )}
      </div>
      {limit && <Alert tone="warn">Choose up to 10 media items.</Alert>}
      <div className="spread flex-wrap">
        <span className="muted">
          {list.length} items{selected.length > 0 ? ` · ${selected.length} selected` : ''}
        </span>
        {selected.length > 0 && (
          <div className="row">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                select([]);
                setLimit(false);
              }}
            >
              Clear
            </Button>
            {!picker && (
              <Button size="sm" variant="danger" icon={Trash2} onClick={() => remove(selected)}>
                Delete
              </Button>
            )}
          </div>
        )}
      </div>
      {list.length ? (
        <div className={cx('media-grid', !!picker && 'picking')}>
          {list.slice((active - 1) * pageSize, active * pageSize).map((m) => {
            const chosen = selected.includes(m.id);
            return (
              <article className="library-item" key={m.id}>
                <div className={cx('library-image', chosen && 'selected')}>
                  <button
                    aria-label={(picker ? 'Select ' : 'Preview ') + m.name}
                    aria-pressed={picker ? chosen : undefined}
                    onClick={() => (picker ? toggle(m.id) : setView(m.id))}
                  >
                    <MediaView item={m} alt={m.name} />
                    {m.type.startsWith('video') && <Film size={22} className="video-type" />}
                    {!picker && (
                      <span className="preview-hover">
                        <Eye size={24} />
                      </span>
                    )}
                  </button>
                  <input
                    type="checkbox"
                    checked={chosen}
                    aria-label={'Select ' + m.name}
                    onChange={() => toggle(m.id)}
                  />
                </div>
                <div className="spread">
                  <span className="min-w-0">
                    <b className="clip">{m.name}</b>
                    {!picker && <small className="clip">{details(m)}</small>}
                  </span>
                  {!picker && (
                    <Menu
                      items={[
                        { name: 'Preview', icon: Eye, run: () => setView(m.id) },
                        { name: 'Use in post', icon: Plus, href: '/app/studio?media=' + m.id },
                        { name: 'Copy URL', icon: Copy, run: () => copyUrl(m.url) },
                        {
                          name: 'Delete',
                          danger: true,
                          divider: true,
                          icon: Trash2,
                          run: () => remove([m.id]),
                        },
                      ]}
                    />
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty
          icon={ImageIcon}
          title={ws.media.length ? 'No media matches these filters' : 'No media yet'}
        >
          {ws.media.length ? (
            <Button
              onClick={() => {
                setQ('');
                setKind('All');
              }}
            >
              Clear filters
            </Button>
          ) : (
            openAdd
          )}
        </Empty>
      )}
      {list.length > pageSize && (
        <Pagination page={active} size={pageSize} total={list.length} setPage={setPage} />
      )}
    </div>
  );
  const form = add && (
    <AddMedia
      close={() => setAdd(false)}
      onAdded={
        picker
          ? (m) => {
              toggle(m.id);
              setPage(1);
              setKind('All');
              setQ('');
            }
          : undefined
      }
    />
  );
  if (picker && close)
    return (
      <>
        <Modal
          title={`Choose media · ${selected.length}/10`}
          size="wide"
          onClose={close}
          footer={
            <>
              <RouteLink
                target="_blank"
                className="inline-link mr-auto"
                href="/app/media"
                rel="noopener noreferrer"
              >
                Open media library <ExternalLink size={14} />
              </RouteLink>
              <Button variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  picker(selected);
                  close();
                }}
              >
                Done
              </Button>
            </>
          }
        >
          {body}
        </Modal>
        {form}
      </>
    );
  const next = (n: number) => setView(list[(list.indexOf(current!) + n + list.length) % list.length].id);
  return (
    <>
      <Header title="Media" sub="Your hosted images and videos, ready for Studio." actions={openAdd} />
      <Panel>{body}</Panel>
      {form}
      {current && (
        <Modal
          title="Media preview"
          size="wide"
          onClose={() => setView('')}
          footer={
            <>
              <Button variant="danger" icon={Trash2} onClick={() => remove([current.id])}>
                Delete
              </Button>
              <Button variant="outline" icon={Copy} onClick={() => copyUrl(current.url)}>
                Copy URL
              </Button>
              <Button href={'/app/studio?media=' + current.id} icon={Plus}>
                Use in post
              </Button>
            </>
          }
        >
          <div className="media-lightbox">
            <MediaView item={current} controls alt={current.name} />
            {list.length > 1 && (
              <>
                <IconButton icon={ChevronLeft} label="Previous media" onClick={() => next(-1)} />
                <IconButton icon={ChevronRight} label="Next media" onClick={() => next(1)} />
              </>
            )}
          </div>
          <h3 className="mt-4">{current.name}</h3>
          <p className="muted">
            {current.type} · {details(current)} · Added {fmt(current.at)}
          </p>
        </Modal>
      )}
    </>
  );
}
