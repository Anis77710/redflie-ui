'use client';
import { RouteLink } from '@/ui/state';
import { useId, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Ellipsis,
  Files,
  Plus,
  RefreshCw,
  Table2,
  TrendingUp,
  TriangleAlert,
  X,
} from 'lucide-react';
import {
  bs,
  canUse,
  daysLeft,
  expired,
  festivals,
  fmt,
  getMedia,
  local,
  postStats,
  postTime,
  relative,
  targetAccounts,
  today,
  when,
  type Post,
  type Workspace,
} from '@/services/core';
import { useApp } from '@/ui/state';
import {
  Button,
  Empty,
  Header,
  IconButton,
  InlineLink,
  MediaView,
  Menu,
  Modal,
  Panel,
  Pill,
  PlatformMark,
  Status,
  Targets,
  cx,
  Alert,
  Meter,
} from '@/ui/kit';
import './dashboard.css';

export function summaryMetrics(w: Workspace) {
  const s = postStats(w);
  return [
    ['Total posts', s.total, '/app/posts'],
    ['Published', s.published, '/app/posts?status=PUBLISHED'],
    ['Scheduled', s.scheduled, '/app/posts?status=SCHEDULED'],
    ['Connected accounts', s.accounts, '/app/accounts'],
    ['Drafts', s.draft, '/app/posts?status=DRAFT'],
    ['Failed', s.failed, '/app/posts?status=FAILED'],
  ] as [string, number, string][];
}
export function OverviewStats({ all = false }: { all?: boolean }) {
  const { ws, plan, t } = useApp();
  const metrics = summaryMetrics(ws);
  const start = today(-29);
  const notes = [
    ws.posts.filter((p) => local(p.created) >= start).length,
    ws.posts.filter((p) => p.published && local(p.published) >= start).length,
    ws.posts.filter((p) => p.status === 'SCHEDULED' && p.scheduled && local(p.scheduled) < today(7))
      .length,
    ws.accounts.filter(canUse).length,
  ];
  return (
    <div className={cx('overview-stats', all && 'six')}>
      {metrics.slice(0, all ? 6 : 4).map(([name, count, href], i) => (
        <a href={href} className={cx('stat-tile', !i && 'feature-stat')} key={name}>
          <div className="spread">
            <h2>{t(name, ['कुल पोस्ट', 'प्रकाशित', 'तालिकामा', 'जोडिएका खाता', 'मस्यौदा', 'असफल'][i])}</h2>
            <span className="circle-arrow">
              <ArrowUpRight size={18} />
            </span>
          </div>
          <div className="big-num">{count}</div>
          {!all && (
            <div className="stat-foot">
              {i < 2 ? (
                <>
                  <span className="trend-chip">
                    <TrendingUp size={13} /> {notes[i]}
                  </span>
                  <span>{t('in the last 30 days', 'गत ३० दिनमा')}</span>
                </>
              ) : i === 2 ? (
                <>
                  <CalendarDays size={15} />
                  <span>
                    {notes[i]} {t('in the next 7 days', 'आगामी ७ दिनमा')}
                  </span>
                </>
              ) : (
                <>
                  <span className={cx('active-dot', notes[i] === 0 && 'empty-dot')} />
                  <span>
                    {notes[i]} {t('active', 'सक्रिय')} · {plan.accounts} {t('allowed', 'सीमा')}
                  </span>
                </>
              )}
            </div>
          )}
        </a>
      ))}
    </div>
  );
}
export function Rhythm({ analytics = false }: { analytics?: boolean }) {
  const { ws, t } = useApp();
  const [range, setRange] = useState(8);
  const [table, setTable] = useState(false);
  const weeks = Array.from({ length: range }, (_, i) => {
    const start = today((i + 1 - range) * 7 - 6);
    const end = today((i + 1 - range) * 7 + 1);
    const n = ws.posts.filter(
      (p) => p.published && local(p.published) >= start && local(p.published) < end,
    ).length;
    return { start, end, n };
  });
  const max = Math.max(1, ...weeks.map((w) => w.n));
  const total = weeks.reduce((s, v) => s + v.n, 0);
  const [focus, setFocus] = useState<number | null>(null);
  const highlighted = focus ?? Math.max(0, weeks.length - 6);
  return (
    <Panel
      title={t('Publishing rhythm', 'प्रकाशन ताल')}
      className={cx('rhythm', analytics && 'analytic-rhythm')}
      action={
        <Menu
          label="Chart options"
          className="chart-range"
          trigger={
            <>
              {table ? t('Table', 'तालिका') : t(`Last ${range} weeks`, `गत ${range} हप्ता`)}
              <ChevronDown size={14} />
            </>
          }
          items={[
            ...[4, 8, 12].map((n) => ({
              name: `Last ${n} weeks`,
              active: n === range,
              run: () => setRange(n),
            })),
            {
              name: table ? 'Show chart' : 'Show as table',
              icon: table ? ChartNoAxesColumn : Table2,
              run: () => setTable(!table),
              divider: true,
            },
            !analytics && { name: 'View analytics', href: '/app/analytics', icon: ArrowUpRight },
          ]}
        />
      }
    >
      {!total ? (
        <Empty
          compact
          icon={ChartNoAxesColumn}
          title={
            analytics ? 'Publish your first post to see activity.' : 'No published posts in this period.'
          }
        >
          <Button size="sm" href="/app/studio">
            Plan a post
          </Button>
        </Empty>
      ) : table ? (
        <div className="chart-table">
          <table className="data-table">
            <thead>
              <tr>
                <th>Week starting</th>
                <th>Published</th>
              </tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.start}>
                  <td>{fmt(w.start)}</td>
                  <td>{w.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          role="group"
          className="rhythm-bars"
          aria-label={`${total} published in ${range} weeks`}
          onMouseLeave={() => setFocus(null)}
        >
          {weeks.map((w, i) => (
            <button
              key={w.start}
              aria-label={`${fmt(w.start, 'short')}: ${w.n} published posts`}
              className={cx('bar-space', highlighted === i && 'is-hot')}
              onClick={() => setFocus(i === focus ? null : i)}
              onFocus={() => setFocus(i)}
              onBlur={() => setFocus(null)}
              onMouseEnter={() => setFocus(i)}
            >
              <span className="bar-fill-wrap">
                <span
                  className={`bar-fill bar-${i % 8}`}
                  style={{ height: Math.max(5, Math.round((w.n / max) * 96)) + '%' }}
                >
                  {i === highlighted && (
                    <span className="bar-tip">
                      {w.n}
                      <span> {t('posts', 'पोस्ट')}</span>
                    </span>
                  )}
                </span>
              </span>
              <span className="bar-label">{fmt(w.start, 'short')}</span>
            </button>
          ))}
        </div>
      )}
    </Panel>
  );
}
function AccountsMini() {
  const { ws, t } = useApp();
  return (
    <Panel
      className="mini-accounts"
      title={t('Accounts', 'खाताहरू')}
      action={
        <IconButton
          icon={ArrowUpRight}
          className="round-small"
          href="/app/accounts"
          label="Manage accounts"
          size={17}
        />
      }
    >
      {ws.accounts.length ? (
        <>
          <div className="account-mini-list">
            {ws.accounts.slice(0, 2).map((a) => (
              <RouteLink href="/app/accounts" className="account-mini" key={a.id}>
                <PlatformMark size={33} platform={a.platform} />
                <span className="min-w-0 flex-1">
                  <b className="clip">{a.platform}</b>
                  <small className="clip">@{a.handle}</small>
                </span>
                {canUse(a) ? (
                  <span title="Active" aria-label="Active" className="connected-check">
                    <Check size={12} />
                  </span>
                ) : (
                  <TriangleAlert size={16} color="var(--warning)" />
                )}
              </RouteLink>
            ))}
          </div>
          <a
            href={ws.accounts.length >= 3 ? '/app/accounts' : '/app/accounts?connect=1'}
            className="add-account-link"
          >
            {ws.accounts.length >= 3 ? (
              <>
                <ArrowRight size={15} />
                Manage all {ws.accounts.length}
              </>
            ) : (
              <>
                <Plus size={15} /> {t('Connect account', 'खाता जोड्नुहोस्')}
              </>
            )}
          </a>
        </>
      ) : (
        <Empty title="No accounts yet" compact>
          <Button size="sm" href="/app/accounts?connect=1">
            Connect account
          </Button>
        </Empty>
      )}
    </Panel>
  );
}
function ComingUp() {
  const { ws, t } = useApp();
  const posts = ws.posts
    .filter((p) => p.status === 'SCHEDULED')
    .sort((a, b) => postTime(a).localeCompare(postTime(b)))
    .slice(0, 4);
  return (
    <Panel
      title={t('Coming up', 'आगामी पोस्ट')}
      className="coming-up"
      action={
        <IconButton
          className="round-small"
          label="Open calendar"
          href="/app/calendar"
          size={16}
          icon={CalendarDays}
        />
      }
    >
      {posts.length ? (
        <div className="upcoming-list">
          {posts.map((p) => {
            const date = postTime(p);
            return (
              <a
                key={p.id}
                className="upcoming-item"
                href={'/app/posts?post=' + p.id}
                title={when(date) + ' · ' + relative(date)}
              >
                <span className="date-stub">
                  <strong>{local(date).slice(8, 10)}</strong>
                  <span>{fmt(date, 'short').split(' ')[0]}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <b className="clip">{p.title}</b>
                  <span className="slot-time">
                    <Targets accounts={targetAccounts(ws, p)} size={14} />
                    {fmt(date, 'time')}
                  </span>
                </span>
                <ChevronRight size={15} />
              </a>
            );
          })}
        </div>
      ) : (
        <Empty compact title="Nothing scheduled" icon={CalendarDays}>
          <Button href="/app/studio" size="sm">
            Plan a post
          </Button>
        </Empty>
      )}
    </Panel>
  );
}
export function FestivalCard() {
  const { mutate, toast, t } = useApp();
  const date = festivals.find((f) => f.name === 'Dashain' && f.date >= today())?.date;
  return (
    <section className="festival-card">
      <IconButton
        icon={X}
        label="Dismiss Dashain campaign"
        size={15}
        onClick={() => {
          mutate((w) => {
            w.hiddenFestival = true;
          });
          toast('Campaign hidden', 'info', {
            label: 'Undo',
            run: () =>
              mutate((w) => {
                w.hiddenFestival = false;
              }),
          });
        }}
      />
      <div className="festival-intro">
        <span>{t('Festival spotlight', 'चाडपर्व विशेष')}</span>
        <h2>{t('Dashain', 'दशैं')}</h2>
        <p>
          {date ? fmt(date, 'short') : 'October'} <span>·</span> {t('दशैं', 'Dashain')}
        </p>
      </div>
      <RouteLink href="/app/studio?template=dashain" aria-label="Plan this campaign">
        {t('Plan campaign', 'अभियान बनाउनुहोस्')}
        <ArrowUpRight size={16} />
      </RouteLink>
    </section>
  );
}
export function SimplePost({ post: p, insight = false }: { post: Post; insight?: boolean }) {
  const { ws } = useApp();
  const date = postTime(p);
  return (
    <a className="simple-post" href={'/app/posts?post=' + p.id} title={p.caption}>
      <MediaView item={getMedia(ws, p)[0]} cls="post-thumb" alt={p.title} />
      <div className="min-w-0 flex-1">
        <b className="clip">{p.title}</b>
        <span className="slot-time">
          <Targets accounts={targetAccounts(ws, p)} size={14} />
          {fmt(date, 'short')} · {fmt(date, 'time')}
        </span>
      </div>
      {insight ? <span className="inline-link">View insights</span> : <Status value={p.status} />}
      <ChevronRight size={15} />
    </a>
  );
}
export function Recent({ insight = false }: { insight?: boolean }) {
  const { ws, t } = useApp();
  const posts = ws.posts.filter((p) => !insight || p.status === 'PUBLISHED').slice(0, insight ? 6 : 4);
  return (
    <Panel
      title={insight ? 'Recently published' : t('Recent posts', 'हालका पोस्ट')}
      className="recent-card"
      action={
        <a className="mini-action" href={'/app/posts' + (insight ? '?status=PUBLISHED' : '')}>
          {t('View all')} <ArrowUpRight size={14} />
        </a>
      }
    >
      {posts.length ? (
        <div className="simple-list">
          {posts.map((p) => (
            <SimplePost key={p.id} post={p} insight={insight} />
          ))}
        </div>
      ) : (
        <Empty compact title={insight ? 'No published posts' : 'No posts yet'}>
          <Button icon={Plus} size="sm" href="/app/studio">
            New post
          </Button>
        </Empty>
      )}
    </Panel>
  );
}
export function Pipeline() {
  const { ws, t } = useApp();
  const [open, set] = useState(false);
  const id = useId().replaceAll(':', '');
  const s = postStats(ws);
  const percent = Math.round((100 * s.published) / (s.total || 1));
  const parts = [
    ['Published', s.published, 'PUBLISHED'],
    ['Scheduled', s.scheduled, 'SCHEDULED'],
    ['Drafts', s.draft, 'DRAFT'],
    ['Failed', s.failed, 'FAILED'],
  ] as const;
  const path = (n: number) => {
    const a = Math.PI * n;
    return `M 20 113 A 92 92 0 0 1 ${112 - 92 * Math.cos(a)} ${113 - 92 * Math.sin(a)}`;
  };
  return (
    <Panel
      title={t('Post pipeline', 'पोस्ट प्रगति')}
      className="pipeline"
      action={
        <IconButton
          label={s.total ? 'Show pipeline breakdown' : 'Create a post to see a breakdown'}
          disabled={!s.total}
          icon={Ellipsis}
          onClick={() => set(true)}
        />
      }
    >
      {!s.total ? (
        <Empty compact title="Your pipeline is empty" icon={Files}>
          <Button href="/app/studio" size="sm">
            Plan a post
          </Button>
        </Empty>
      ) : (
        <>
          <button
            className="gauge"
            onClick={() => set(true)}
            aria-label={`View breakdown, ${percent}% published`}
          >
            <svg viewBox="0 0 224 134" fill="none" aria-hidden="true">
              <defs>
                <pattern
                  id={id}
                  width="6"
                  height="6"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(38)"
                >
                  <path d="M2 0V6" stroke="#ef9e98" strokeWidth="2.6" />
                </pattern>
                <linearGradient id={id + 'g'} x1="0" y1="1" x2="1" y2="0">
                  <stop stopColor="#ea4337" />
                  <stop offset="1" stopColor="#c22125" />
                </linearGradient>
              </defs>
              <g strokeWidth="38" strokeLinecap="round">
                <path d={path(1)} stroke={`url(#${id})`} />
                {s.scheduled > 0 && (
                  <path d={path((s.published + s.scheduled) / s.total)} stroke="#85151e" />
                )}
                {s.published > 0 && (
                  <path d={path(s.published / s.total)} stroke={`url(#${id + 'g'})`} />
                )}
              </g>
            </svg>
            <div>
              <strong>{percent}%</strong>
              <span>{t('Published')}</span>
            </div>
          </button>
          <div className="gauge-legend">
            {parts.slice(0, 3).map(([name, n, key], i) => (
              <a href={'/app/posts?status=' + key} key={name} title={`${n} ${name}`}>
                <i className={'swatch s' + i} />
                {t(name)}
              </a>
            ))}
          </div>
        </>
      )}
      {open && (
        <Modal
          title="Post pipeline"
          onClose={() => set(false)}
          size="narrow"
          footer={<Button href="/app/posts">View all posts</Button>}
        >
          <div className="flow">
            {parts.map(([name, n, key], i) => (
              <a className="breakdown-row" key={key} href={'/app/posts?status=' + key}>
                <div className="spread mb-2">
                  <b>{name}</b>
                  <span>
                    {n} · {Math.round((n * 100) / (s.total || 1))}%
                  </span>
                </div>
                <div className="meter">
                  <div className={'swatch s' + i} style={{ width: (n * 100) / (s.total || 1) + '%' }} />
                </div>
              </a>
            ))}
          </div>
        </Modal>
      )}
    </Panel>
  );
}
export function PlanUsage({ accounts = false }: { accounts?: boolean }) {
  const { ws, plan } = useApp();
  return (
    <Panel title="Plan usage" action={<Pill tone="red-tint">{plan.name}</Pill>}>
      <div className="flow">
        <Meter value={ws.used} label="Posts" limit={plan.posts} />
        <Meter value={ws.reels} label="Reels" limit={plan.reels} />
        {accounts && <Meter label="Accounts" value={ws.accounts.length} limit={plan.accounts} />}
        <div className="spread flex-wrap">
          <small>{daysLeft(ws)} days left in this period</small>
          <Button size="sm" variant="outline" href="/app/billing">
            Manage plan
          </Button>
        </div>
      </div>
    </Panel>
  );
}
export function QuotaWarnings() {
  const { ws, plan } = useApp();
  const used = ws.used / plan.posts;
  return (
    <>
      {used >= 0.8 && (
        <Alert
          tone="warn"
          action={
            <Button href="/app/billing" variant="white" size="sm">
              View plans
            </Button>
          }
        >
          {used >= 1
            ? 'Publishing is locked. Upgrade to continue.'
            : `You’ve used ${Math.round(100 * used)}% of your plan.`}
        </Alert>
      )}
      {ws.accounts.some(expired) && (
        <Alert
          tone="error"
          action={
            <Button variant="white" size="sm" href="/app/accounts">
              Reconnect
            </Button>
          }
        >
          An account token expired. Reconnect before publishing.
        </Alert>
      )}
    </>
  );
}
function Checklist() {
  const { ws, mutate } = useApp();
  const items = [
    ['Connect an account', 'Connect account', '/app/accounts?connect=1', !!ws.accounts.length],
    ['Generate a post', 'Open Studio', '/app/studio', !!ws.posts.length],
    ['Schedule it', 'Open calendar', '/app/calendar', ws.posts.some((p) => p.scheduled || p.published)],
  ] as const;
  if (ws.hiddenTips || items.every((i) => i[3])) return null;
  return (
    <Panel
      title="Set up your workspace"
      action={
        <button
          className="text-link"
          onClick={() =>
            mutate((w) => {
              w.hiddenTips = true;
            })
          }
        >
          Hide checklist
        </button>
      }
    >
      <div className="grid-three">
        {items.map(([title, cta, href, done]) => (
          <div className="row" key={title}>
            {done ? <CircleCheck size={18} color="var(--teal)" /> : <span className="active-dot" />}
            <div>
              <b className="block">{title}</b>
              {!done && <InlineLink href={href}>{cta}</InlineLink>}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
export default function Dashboard() {
  const { ws, profile, syncing, refresh, t } = useApp();
  const hour = +local().slice(11, 13);
  const name = profile.name.split(' ')[0];
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return (
    <div className="dash-layout">
      <Header
        title={t('Dashboard', 'ड्यासबोर्ड')}
        sub={
          <span title={`${fmt(today(), 'full')} · ${bs()}`}>
            {t(
              `${hello}, ${name}! Here’s your content overview.`,
              `नमस्कार, ${name}! तपाईंका पोस्टहरूको विवरण।`,
            )}
          </span>
        }
        actions={
          <>
            <Button icon={Plus} href="/app/studio">
              {t('New post', 'नयाँ पोस्ट')}
            </Button>
            <Button icon={ChartNoAxesColumn} variant="outline" href="/app/analytics">
              {t('View analytics', 'विश्लेषण हेर्नुहोस्')}
            </Button>
          </>
        }
      />
      <QuotaWarnings />
      <Checklist />
      <OverviewStats />
      <div className="dash-panels">
        <div className="dash-wide">
          <div className="dash-top">
            <Rhythm />
            <AccountsMini />
          </div>
          <div className="dash-bottom">
            <Recent />
            <Pipeline />
          </div>
        </div>
        <div className="dash-side">
          <ComingUp />
          {ws.hiddenFestival ? <PlanUsage /> : <FestivalCard />}
        </div>
      </div>
      <div className="dashboard-refresh">
        <span>
          {fmt(today(), 'full')} · {bs()}
        </span>
        <IconButton
          icon={RefreshCw}
          label="Refresh dashboard"
          className={syncing ? 'spin' : ''}
          disabled={syncing}
          onClick={refresh}
        />
      </div>
    </div>
  );
}
