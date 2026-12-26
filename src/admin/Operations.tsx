'use client';
import { useState } from 'react';
import {
  Ban,
  Check,
  CircleAlert,
  Copy,
  Eye,
  EyeOff,
  Flag,
  History,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
  TriangleAlert,
  Unplug,
  UserRound,
  X,
} from 'lucide-react';
import { owner, type Connection, type Job, type Report } from '@/services/admin';
import {
  ago,
  at,
  beforeDate,
  fmt,
  local,
  notice,
  platforms,
  relative,
  today,
  when,
} from '@/services/core';
import {
  Alert,
  Avatar,
  Button,
  Empty,
  Header,
  InlineLink,
  MediaView,
  Menu,
  Modal,
  Panel,
  Pill,
  PlatformMark,
  Status,
  Tabs,
  toggleItem,
  useDebounce,
  type MenuItem,
} from '@/ui/kit';
import {
  DataGrid,
  FilterBar,
  UserCell,
  optionsOf,
  useOps,
  type Column,
  type FilterValues,
} from './common';
import './operations.css';

const reasons = [
  'Misleading offer',
  'Spam or repeated content',
  'Harmful content',
  'Incorrect report',
  'Other policy concern',
];
const moderateTabs = ['Open', 'Resolved', 'Dismissed'];
export function Moderation() {
  const { ops, readOnly, requires, can, sensitive } = useOps();
  const [tab, setTab] = useState('Open');
  const [term, setTerm] = useState('');
  const q = useDebounce(term).trim().toLowerCase();
  const [filters, setFilters] = useState<FilterValues>({});
  const [selected, select] = useState<string[]>([]);
  const f = filters;
  const matches = ops.reports.filter((r) => {
    const u = owner(ops, r.user);
    return (
      r.status === tab &&
      (!f.reason || r.reason === f.reason) &&
      (!f.category || u.category === f.category) &&
      (!f.town || u.town === f.town) &&
      (!f.date || local(r.at).startsWith(f.date)) &&
      [r.id, r.post, r.caption, u.name, u.business].join(' ').toLowerCase().includes(q)
    );
  });
  function clear() {
    setFilters({});
    setTerm('');
    select([]);
  }
  async function act(rows: Report[], action: string) {
    const hiding = action === 'Hide post',
      remove = action === 'Remove post',
      restore = action === 'Restore',
      warn = action === 'Warn author',
      flag = action === 'Escalate';
    const detail =
      hiding || remove
        ? 'These posts will disappear from the local preview feed. External copies are unaffected.'
        : restore
          ? 'The post will be visible in the local feed again.'
          : warn
            ? 'A warning will appear in the author’s in-app notification preview.'
            : flag
              ? 'Raise priority and move the report to the top of the open queue.'
              : 'Close the report without changing post visibility.';
    if (
      await sensitive({
        action,
        entity: rows.map((r) => r.id).join(','),
        title: rows.length === 1 ? action + '?' : action + ` · ${rows.length} selected?`,
        body: detail,
        danger: remove || hiding,
        templates:
          action === 'Dismiss report'
            ? ['No violation', 'Duplicate report', 'Insufficient evidence']
            : reasons,
        patch: (o, d) => {
          for (const item of rows) {
            const r = o.reports.find((x) => x.id === item.id)!;
            if (warn) {
              if (r.user === d.work.profile.id || r.user === 'u3')
                d.notices.unshift(
                  notice(
                    r.user === 'u3' ? 'CREATOR' : 'BUSINESS',
                    'A post was reported',
                    `Review your post for ${r.reason.toLowerCase()}.`,
                    r.user === 'u0' ? '/app/posts?post=' + r.post : undefined,
                    'error',
                  ),
                );
            } else if (flag) {
              r.priority = 'High';
              r.status = 'Open';
              o.reports = [r, ...o.reports.filter((x) => x.id !== r.id)];
            } else {
              r.status = action === 'Dismiss report' ? 'Dismissed' : 'Resolved';
              if (restore) r.visibility = 'Visible';
              if (remove) r.visibility = 'Removed';
              if (hiding) r.visibility = 'Hidden';
            }
          }
        },
        message: warn
          ? 'Preview warning recorded'
          : flag
            ? 'Report escalated'
            : 'Moderation decision saved',
      })
    )
      select([]);
  }
  const picks = matches.filter((r) => selected.includes(r.id));
  return (
    <>
      <Header
        title="Moderation"
        badge={<Pill tone="warn">{ops.reports.filter((r) => r.status === 'Open').length} open</Pill>}
        sub="Review reported posts and protect the local feed."
      />
      <div className="flow">
        <Panel>
          <Tabs
            kind="underline"
            label="Report status"
            value={tab}
            options={moderateTabs}
            onChange={(v) => {
              setTab(v);
              select([]);
            }}
          />
          <FilterBar
            value={filters}
            apply={(v) => {
              setFilters(v);
              select([]);
            }}
            search={term}
            setSearch={setTerm}
            placeholder="Search post or author"
            fields={[
              ['reason', 'Report reason', optionsOf(ops.reports.map((r) => r.reason))],
              ['category', 'Category', optionsOf(ops.users.map((u) => u.category))],
              ['town', 'Town', optionsOf(ops.users.map((u) => u.town))],
              ['date', 'Report date', 'date'],
            ]}
          />
          {picks.length > 0 && (
            <div className="admin-bulk">
              <b>{picks.length} selected</b>
              <div className="actions">
                {(tab === 'Open' ? ['Hide post', 'Escalate', 'Dismiss report'] : ['Restore']).map(
                  (a) => (
                    <Button
                      size="sm"
                      variant={a === 'Hide post' ? 'danger' : 'outline'}
                      key={a}
                      onClick={() => act(picks, a)}
                    >
                      {a}
                    </Button>
                  ),
                )}
                <Button variant="ghost" size="sm" onClick={() => select([])}>
                  Clear
                </Button>
              </div>
            </div>
          )}
          {!matches.length ? (
            <Empty
              title={
                q || Object.values(f).some(Boolean)
                  ? 'No reports match these filters'
                  : 'No reports waiting.'
              }
              icon={ShieldAlert}
            >
              {(q || Object.values(f).some(Boolean)) && <Button onClick={clear}>Clear filters</Button>}
            </Empty>
          ) : (
            matches.map((r) => {
              const u = owner(ops, r.user);
              return (
                <article key={r.id} className="report-item">
                  <div className="spread flex-wrap">
                    <div className="actions">
                      {!readOnly && (
                        <input
                          type="checkbox"
                          checked={selected.includes(r.id)}
                          aria-label={'Select ' + r.id}
                          onChange={() => select(toggleItem(selected, r.id))}
                        />
                      )}
                      <b>{r.id}</b>
                      <Pill tone={r.priority === 'High' ? 'error' : 'warn'}>{r.priority} priority</Pill>
                      <span className="muted">
                        {r.count} reports · {r.count} people
                      </span>
                    </div>
                    <small>{relative(r.at)}</small>
                  </div>
                  <div className="report-info">
                    <MediaView item={r.image} alt={r.caption} />
                    <div>
                      <div className="spread flex-wrap">
                        <div className="row">
                          <Avatar name={u.business} src={u.avatar} size={35} />
                          <div>
                            <b>{u.business}</b>
                            <small className="block">
                              {u.category} · {u.town}
                            </small>
                          </div>
                        </div>
                        {can('users', false) && (
                          <InlineLink href={'/admin/users/' + u.id}>Open author</InlineLink>
                        )}
                      </div>
                      <p>{r.caption}</p>
                      <div className="actions">
                        <Pill tone="warn">{r.reason}</Pill>
                        <Status value={r.visibility} />
                      </div>
                    </div>
                  </div>
                  <div className="actions">
                    {r.visibility !== 'Visible' ? (
                      <Button
                        size="sm"
                        icon={RotateCcw}
                        onClick={() => act([r], 'Restore')}
                        disabled={readOnly}
                        title={readOnly ? requires : 'Restore'}
                      >
                        Restore
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        icon={EyeOff}
                        variant="outline"
                        onClick={() => act([r], 'Hide post')}
                        disabled={readOnly}
                        title={readOnly ? requires : 'Hide post'}
                      >
                        Hide post
                      </Button>
                    )}
                    {r.status === 'Open' && (
                      <>
                        <Button
                          size="sm"
                          icon={CircleAlert}
                          variant="outline"
                          disabled={readOnly}
                          title={readOnly ? requires : 'Warn author'}
                          onClick={() => act([r], 'Warn author')}
                        >
                          Warn author
                        </Button>
                        <Button
                          size="sm"
                          icon={Check}
                          variant="outline"
                          disabled={readOnly}
                          title={readOnly ? requires : 'Dismiss report'}
                          onClick={() => act([r], 'Dismiss report')}
                        >
                          Dismiss report
                        </Button>
                        <Button
                          size="sm"
                          icon={Flag}
                          disabled={readOnly}
                          title={readOnly ? requires : 'Escalate'}
                          variant="ghost"
                          onClick={() => act([r], 'Escalate')}
                        >
                          Escalate
                        </Button>
                      </>
                    )}
                    {r.visibility !== 'Removed' && (
                      <Button
                        size="sm"
                        icon={Trash2}
                        variant="danger"
                        disabled={readOnly}
                        title={readOnly ? requires : 'Remove post'}
                        onClick={() => act([r], 'Remove post')}
                      >
                        Remove post
                      </Button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </Panel>
      </div>
    </>
  );
}
const accountTabs = ['All', 'Expiring soon', 'Errors', 'Inactive'];
export function SocialAccounts() {
  const { ops, query, readOnly, requires, sensitive } = useOps();
  const [tab, setTab] = useState(query.get('tab') || 'All');
  const [term, setTerm] = useState('');
  const q = useDebounce(term).trim().toLowerCase();
  const [filters, setFilters] = useState<FilterValues>({});
  const [details, setDetails] = useState('');
  const view = ops.accounts.find((a) => a.id === details);
  const rows = ops.accounts.filter((a) => {
    const user = owner(ops, a.user);
    return (
      (tab === 'All' ||
        (tab === 'Expiring soon' && beforeDate(a.expiry, 7)) ||
        (tab === 'Errors' && a.error) ||
        (tab === 'Inactive' && !a.active)) &&
      (!filters.platform || a.platform === filters.platform) &&
      [a.name, a.handle, user.email, user.name].join(' ').toLowerCase().includes(q)
    );
  });
  const clear = () => {
    setTerm('');
    setFilters({});
    setTab('All');
  };
  async function action(a: Connection, what: string) {
    const revoke = what === 'Disconnect',
      refresh = what === 'Refresh token';
    if (
      await sensitive({
        action: what,
        title: `${what} · @${a.handle}?`,
        entity: a.id,
        danger: revoke || what === 'Mark inactive',
        body: revoke
          ? 'This removes the sample profile from the admin directory. No provider request is made.'
          : refresh
            ? 'This refreshes the sample expiry, not a live Meta token.'
            : 'Update publishing availability for this preview account.',
        patch: (o) => {
          if (revoke) {
            o.accounts = o.accounts.filter((x) => x.id !== a.id);
            o.jobs
              .filter((j) => j.account === a.id && j.status === 'Queued')
              .forEach((j) => {
                j.status = 'Cancelled';
                j.next = '';
              });
            return;
          }
          const conn = o.accounts.find((x) => x.id === a.id)!;
          if (refresh) {
            conn.expiry = at(60);
            conn.refreshed = ago(0);
            conn.error = '';
          } else conn.active = !a.active;
        },
        message: revoke ? 'Disconnected from preview' : 'Account preview updated',
      })
    )
      setDetails('');
  }
  const actions = (a: Connection): MenuItem[] => [
    { name: 'View details', icon: Eye, run: () => setDetails(a.id) },
    { name: 'View owner', href: '/admin/users/' + a.user, icon: UserRound },
    { name: 'View errors', icon: TriangleAlert, run: () => setDetails(a.id) },
    {
      name: 'Refresh token',
      icon: RefreshCw,
      disabled: readOnly ? requires : undefined,
      run: () => action(a, 'Refresh token'),
    },
    {
      name: a.active ? 'Mark inactive' : 'Activate',
      icon: a.active ? Pause : Play,
      disabled: readOnly ? requires : undefined,
      run: () => action(a, a.active ? 'Mark inactive' : 'Activate'),
    },
    {
      name: 'Disconnect',
      danger: true,
      icon: Unplug,
      divider: true,
      disabled: readOnly ? requires : undefined,
      run: () => action(a, 'Disconnect'),
    },
  ];
  const columns: Column<Connection>[] = [
    {
      name: 'Account',
      sort: (a) => a.name,
      cell: (a) => (
        <button className="table-user text-left" onClick={() => setDetails(a.id)}>
          <PlatformMark platform={a.platform} size={27} />
          <span>
            <b>{a.name}</b>
            <small>@{a.handle}</small>
          </span>
        </button>
      ),
    },
    { name: 'Owner', cell: (a) => owner(ops, a.user).name },
    { name: 'Status', cell: (a) => <Status value={a.active ? 'Active' : 'Inactive'} /> },
    {
      name: 'Token expiry',
      cell: (a) => <span className={a.error ? 'danger-text' : ''}>{fmt(a.expiry)}</span>,
      sort: (a) => a.expiry,
    },
    { name: 'Last refresh', cell: (a) => relative(a.refreshed) },
    { name: 'Last error', cell: (a) => a.error || '-' },
    {
      name: 'Actions',
      cell: (a) => <Menu label={'Account actions for ' + a.handle} items={actions(a)} />,
    },
  ];
  const errors = ops.jobs.filter((j) => j.account === details && j.error);
  return (
    <>
      <Header title="Social accounts" sub="Provider readiness, token expiry and connection health." />
      <div className="flow">
        <div className="grid-three">
          {platforms.map((p) => (
            <Panel key={p}>
              <div className="row">
                <PlatformMark platform={p} size={31} />
                <div>
                  <b>{p}</b>
                  <small className="block">OAuth · Not configured</small>
                </div>
              </div>
            </Panel>
          ))}
          <Panel>
            <b>Roadmap</b>
            <small className="block mt-1">TikTok, Threads, X, LinkedIn, YouTube, Pinterest</small>
          </Panel>
        </div>
        <Panel>
          <Tabs
            kind="underline"
            label="Account health"
            options={accountTabs}
            value={tab}
            onChange={setTab}
          />
          <FilterBar
            value={filters}
            apply={setFilters}
            fields={[['platform', 'Platform', platforms]]}
            search={term}
            setSearch={setTerm}
            placeholder="Search user or account"
          />
          <DataGrid
            rows={rows}
            columns={columns}
            empty="No accounts match these filters"
            clear={clear}
          />
        </Panel>
      </div>
      {view && (
        <Modal
          drawer
          title="Account details"
          onClose={() => setDetails('')}
          footer={
            <>
              <Button
                variant="danger"
                icon={Unplug}
                disabled={readOnly}
                title={readOnly ? requires : 'Revoke access'}
                onClick={() => action(view, 'Disconnect')}
              >
                Revoke
              </Button>
              <Button
                icon={RefreshCw}
                disabled={readOnly}
                title={readOnly ? requires : 'Refresh token'}
                onClick={() => action(view, 'Refresh token')}
              >
                Refresh token
              </Button>
            </>
          }
        >
          <div className="flow">
            <div className="row">
              <PlatformMark platform={view.platform} size={38} />
              <div>
                <h3>{view.name}</h3>
                <small>
                  @{view.handle} · {view.platform}
                </small>
              </div>
            </div>
            <div className="well flow">
              <p>Account ID · {view.id}</p>
              <p>Token expires {fmt(view.expiry)}</p>
              <p>Last refresh · {when(view.refreshed)}</p>
              <InlineLink href={'/admin/users/' + view.user}>View owner</InlineLink>
            </div>
            <h3>Recent publishing errors</h3>
            {view.error && <Alert tone="error">{view.error}</Alert>}
            {errors.length ? (
              errors.map((j) => (
                <a key={j.id} href={'/admin/publishing?post=' + j.id} className="table-link">
                  {j.id} · {j.error}
                </a>
              ))
            ) : (
              <small>No recorded errors.</small>
            )}
            <h3>Refresh history</h3>
            <p>Latest refresh · {when(view.refreshed)}</p>
          </div>
        </Modal>
      )}
    </>
  );
}
const jobTabs = ['Failed', 'Queued', 'Publishing', 'Published today', 'Outbox events', 'Cancelled'];
export function Publishing() {
  const { ops, readOnly, requires, sensitive, copy, query, go } = useOps();
  const [filters, setFilters] = useState<FilterValues>({});
  const [term, setTerm] = useState('');
  const q = useDebounce(term).trim().toLowerCase();
  const [selected, select] = useState<string[]>([]);
  const [tab, setTab] = useState(query.get('tab') || 'Failed');
  const [details, setDetails] = useState(query.get('post') || '');
  const view = ops.jobs.find((j) => j.id === details);
  const connection = (j: Job) => ops.accounts.find((a) => a.id === j.account);
  const accountName = (j: Job) => (connection(j)?.handle ? '@' + connection(j)?.handle : 'Disconnected');
  const rows = ops.jobs.filter((j) => {
    const u = owner(ops, j.user);
    return (
      (tab === 'Published today'
        ? j.status === 'Published' && local(j.at).startsWith(today())
        : j.status === tab) &&
      (!filters.platform || connection(j)?.platform === filters.platform) &&
      (!filters.user || u.name === filters.user) &&
      (!filters.date || local(j.at).startsWith(filters.date)) &&
      (!filters.error || j.error === filters.error) &&
      [j.caption, u.name, u.email, j.id, accountName(j)].join(' ').toLowerCase().includes(q)
    );
  });
  const picks = rows.filter((j) => selected.includes(j.id));
  function clear() {
    setFilters({});
    setTerm('');
    select([]);
  }
  function close() {
    setDetails('');
    if (query.has('post')) go('/admin/publishing', true);
  }
  async function execute(jobs: Job[], action: string) {
    const cancel = action === 'Cancel';
    const ids = jobs.map((j) => j.id);
    const one = jobs.length === 1;
    const ok = await sensitive({
      entity: ids.join(','),
      action: cancel ? 'Cancel job' : action === 'Retry' ? 'Retry job' : 'Requeue job',
      title: one ? `${action} ${ids[0]}?` : `${action} ${ids.length} jobs?`,
      body: cancel
        ? 'The pending delivery will be cancelled in the preview queue.'
        : 'Move the selected delivery back into the sample queue for another attempt. This will not publish to a live account.',
      confirm: cancel ? 'Cancel job' : action,
      danger: cancel,
      patch: (o) => {
        for (const j of o.jobs) {
          if (!ids.includes(j.id)) continue;
          j.status = cancel ? 'Cancelled' : 'Queued';
          j.at = ago(0);
          j.next = cancel ? '' : ago(-2);
          j.history.unshift(`${when(j.at)} · ${cancel ? 'Cancelled' : action + ' requested'}`);
          if (!cancel) {
            j.attempts++;
            j.error = '';
            j.detail = '';
          }
        }
      },
      message: cancel ? 'Job cancelled' : one ? 'Job queued for retry' : 'Jobs queued for retry',
    });
    if (ok) {
      select([]);
      close();
      if (!cancel) {
        setTab('Queued');
        setTerm('');
        setFilters({});
      }
    }
  }
  const more = (j: Job): (MenuItem | false)[] => [
    { name: 'View post', icon: Eye, run: () => setDetails(j.id) },
    { name: 'View user', icon: UserRound, href: '/admin/users/' + j.user },
    ['Failed', 'Cancelled'].includes(j.status) && {
      name: 'Requeue',
      icon: RefreshCw,
      disabled: readOnly ? requires : undefined,
      run: () => execute([j], 'Requeue'),
    },
    ['Failed', 'Queued', 'Publishing'].includes(j.status) && {
      name: 'Cancel',
      icon: X,
      danger: true,
      disabled: readOnly ? requires : undefined,
      run: () => execute([j], 'Cancel'),
    },
  ];
  const columns: Column<Job>[] = [
    {
      name: 'Post',
      cell: (j) => (
        <button className="job-title" onClick={() => setDetails(j.id)}>
          <b>{j.id}</b>
          <small>{j.caption}</small>
        </button>
      ),
    },
    {
      name: 'Target account',
      cell: (j) => (
        <div className="row">
          {connection(j) && <PlatformMark platform={connection(j)!.platform} size={18} />}
          {accountName(j)}
        </div>
      ),
    },
    { name: 'Status', cell: (j) => <Status value={j.status} /> },
    { name: 'Attempts', sort: (j) => j.attempts, cell: (j) => j.attempts },
    {
      name: 'Error code',
      cell: (j) =>
        j.error ? (
          <button className="code-pill" onClick={() => setDetails(j.id)}>
            {j.error}
          </button>
        ) : (
          '-'
        ),
    },
    { name: 'Next attempt', cell: (j) => (j.next ? relative(j.next) : '-') },
    { name: 'Updated', cell: (j) => relative(j.at), sort: (j) => j.at },
    {
      name: 'Actions',
      cell: (j) => (
        <div className="row">
          {j.status === 'Failed' && (
            <Button
              size="sm"
              variant="outline"
              icon={RefreshCw}
              disabled={readOnly}
              title={readOnly ? requires : 'Retry failed delivery'}
              onClick={() => execute([j], 'Retry')}
            >
              Retry
            </Button>
          )}
          <Menu label={'Job actions ' + j.id} items={more(j)} />
        </div>
      ),
    },
  ];
  const tabList = tab === 'Published' ? [...jobTabs, 'Published'] : jobTabs;
  return (
    <>
      <Header
        title="Publishing queue"
        sub="Inspect delivery attempts, review errors and retry failed jobs."
        badge={
          <Pill tone="error" dot>
            {ops.jobs.filter((j) => j.status === 'Failed').length} failed
          </Pill>
        }
      />
      <Panel className="queue-panel">
        <Tabs
          kind="underline"
          options={tabList}
          label="Queue status"
          value={tab}
          onChange={(v) => {
            clear();
            setTab(v);
          }}
        />
        <FilterBar
          fields={[
            ['platform', 'Platform', platforms],
            ['user', 'User', optionsOf(ops.users.map((u) => u.name))],
            ['date', 'Updated date', 'date'],
            ['error', 'Error code', optionsOf(ops.jobs.map((j) => j.error))],
          ]}
          value={filters}
          apply={(v) => {
            select([]);
            setFilters(v);
          }}
          search={term}
          setSearch={setTerm}
          placeholder="Search post ID or user"
        />
        <DataGrid
          rows={rows}
          columns={columns}
          selected={selected}
          select={tab === 'Failed' && !readOnly ? select : undefined}
          bulk={
            <Button
              icon={RefreshCw}
              size="sm"
              disabled={!picks.length}
              onClick={() => execute(picks, 'Retry')}
            >
              Retry selected
            </Button>
          }
          empty={
            q || Object.values(filters).some(Boolean)
              ? 'No jobs match these filters'
              : tab === 'Failed'
                ? 'No failed jobs'
                : `No ${tab.toLowerCase()} jobs`
          }
          clear={q || Object.values(filters).some(Boolean) ? clear : undefined}
        />
      </Panel>
      {view && (
        <Modal
          drawer
          title={'Delivery ' + view.id}
          onClose={close}
          footer={
            <>
              {['Queued', 'Publishing', 'Failed'].includes(view.status) && (
                <Button
                  variant="danger"
                  icon={Ban}
                  disabled={readOnly}
                  title={readOnly ? requires : 'Cancel delivery'}
                  onClick={() => execute([view], 'Cancel')}
                >
                  Cancel
                </Button>
              )}
              {['Failed', 'Cancelled'].includes(view.status) && (
                <Button
                  variant="outline"
                  icon={RotateCcw}
                  disabled={readOnly}
                  title={readOnly ? requires : 'Requeue job'}
                  onClick={() => execute([view], 'Requeue')}
                >
                  Requeue
                </Button>
              )}
              {view.status === 'Failed' && (
                <Button
                  icon={RefreshCw}
                  disabled={readOnly}
                  title={readOnly ? requires : 'Retry delivery'}
                  onClick={() => execute([view], 'Retry')}
                >
                  Retry
                </Button>
              )}
            </>
          }
        >
          <div className="flow">
            <div className="spread">
              <Status value={view.status} />
              <small>Updated {when(view.at)}</small>
            </div>
            <h3>Post</h3>
            <p className="whitespace-pre-line">{view.caption}</p>
            <div className="well flow">
              <UserCell user={owner(ops, view.user)} />
              <div className="row">
                {connection(view) && <PlatformMark platform={connection(view)!.platform} />}
                <b>{accountName(view)}</b>
              </div>
              <small>Target URL · Not provided by this platform</small>
            </div>
            {view.detail && (
              <>
                <div className="spread">
                  <h3>Provider response</h3>
                  <Button
                    icon={Copy}
                    size="sm"
                    variant="outline"
                    onClick={() => copy(view.error + ' · ' + view.detail, 'Error copied')}
                  >
                    Copy error
                  </Button>
                </div>
                <Alert tone="error">
                  <b>{view.error}</b>
                  <p>{view.detail}</p>
                </Alert>
              </>
            )}
            <h3>Attempt history · {view.attempts}</h3>
            {view.history.map((v, i) => (
              <div className="row" key={i}>
                <History size={17} />
                {v}
              </div>
            ))}
            {view.next && <p>Next attempt {when(view.next)}</p>}
            <small>Preview records only. Provider credentials and raw tokens are never displayed.</small>
          </div>
        </Modal>
      )}
    </>
  );
}
