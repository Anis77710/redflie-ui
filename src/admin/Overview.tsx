'use client';
import { RouteLink } from '@/ui/state';
import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Megaphone,
  RadioTower,
  RefreshCw,
  ShieldAlert,
  TriangleAlert,
  UserPlus,
  UserRoundCheck,
  type LucideIcon,
} from 'lucide-react';
import { businesses, mrr, owner } from '@/services/admin';
import { beforeDate, fmt, local, money, relative, today } from '@/services/core';
import { Header, IconButton, InlineLink, Panel, Pill, Tabs } from '@/ui/kit';
import { ExportButton, KPIs, useOps } from './common';
const colors = ['#d7352e', '#8c1521', '#ff8877', '#f6c6bc', '#dd9b40'];
function Plot({ title, dates, days }: { title: string; dates: string[]; days: number }) {
  const [hover, set] = useState<number | null>(null);
  const num = days === 7 ? 7 : days === 30 ? 6 : 9;
  const ticks = Array.from({ length: num }, (_, i) => {
    const date = today(1 - days + i * (days / num));
    const end = today(1 - days + (i + 1) * (days / num));
    return { date, count: dates.filter((v) => local(v) >= date && local(v) < end).length };
  });
  const max = Math.max(1, ...ticks.map((v) => v.count));
  return (
    <Panel title={title} action={<Pill>{ticks.reduce((n, v) => n + v.count, 0)} total</Pill>}>
      <div className="mini-chart" onMouseLeave={() => set(null)}>
        {ticks.map((v, i) => (
          <button
            key={v.date}
            onFocus={() => set(i)}
            onBlur={() => set(null)}
            onMouseEnter={() => set(i)}
            onClick={() => set(i)}
            aria-label={`${fmt(v.date, 'short')}: ${v.count}`}
          >
            <span>
              <i
                className={'fill-' + (i % 4)}
                style={{ height: Math.max(4, (100 * v.count) / max) + '%' }}
              />
              {(hover === i || (hover === null && i === ticks.findIndex((x) => x.count === max))) && (
                <b style={{ bottom: Math.max(4, (100 * v.count) / max) + '%' }}>{v.count}</b>
              )}
            </span>
            <small>{fmt(v.date, 'short')}</small>
          </button>
        ))}
      </div>
    </Panel>
  );
}
function PlanMix() {
  const { ops } = useOps();
  const users = businesses(ops);
  const parts = ops.plans.map((p, i) => {
    const count = users.filter((u) => u.plan === p.id).length;
    const each = 360 / (users.length || 1);
    const start =
      each * users.filter((u) => ops.plans.slice(0, i).some((prev) => prev.id === u.plan)).length;
    const n = start + count * each;
    return {
      name: p.name,
      color: colors[i % colors.length],
      count,
      range: colors[i % colors.length] + ` ${start}deg ${n}deg`,
    };
  });
  return (
    <Panel title="Plan mix">
      <div className="plan-mix">
        <div style={{ background: `conic-gradient(${parts.map((p) => p.range).join(',')})` }}>
          <span>
            <b>{users.length}</b>Workspaces
          </span>
        </div>
        <div>
          {parts.map((p) => (
            <div className="row" key={p.name}>
              <i style={{ background: p.color }} />
              {p.name}
              <b className="ml-auto">{p.count}</b>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}
function TopMarkets() {
  const { ops } = useOps();
  const [which, set] = useState('Towns');
  const list = businesses(ops).map((u) => (which === 'Towns' ? u.town : u.category));
  const values = Array.from(new Set(list))
    .map((v) => ({ name: v, count: list.filter((x) => x === v).length }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);
  return (
    <Panel
      title="Top markets"
      action={<Tabs options={['Towns', 'Categories']} value={which} onChange={set} />}
    >
      <div className="market-list">
        {values.map((v, i) => (
          <div key={v.name}>
            <span>{v.name}</span>
            <div className="meter">
              <div
                style={{ width: (100 * v.count) / (values[0]?.count || 1) + '%', background: colors[i] }}
              />
            </div>
            <b>{v.count}</b>
          </div>
        ))}
      </div>
    </Panel>
  );
}
export default function Overview() {
  const { ops, can, refresh, syncing } = useOps();
  const [range, setRange] = useState('30d');
  const days = parseInt(range);
  const inRange = (at: string) => local(at) >= today(1 - days);
  const active = businesses(ops).filter((u) => u.status === 'Active');
  const jobs = ops.jobs.filter((j) => inRange(j.at));
  const published = jobs.filter((j) => j.status === 'Published');
  const failed = ops.jobs.filter((j) => j.status === 'Failed');
  const attempted = jobs.filter((j) => ['Failed', 'Published'].includes(j.status));
  const reports = ops.reports.filter((r) => r.status === 'Open');
  const expiring = ops.accounts.filter((a) => beforeDate(a.expiry, 7));
  const metrics: [string, string | number, string?, string?][] = [
    [
      'Total users',
      ops.users.length,
      'users',
      `${ops.users.filter((u) => inRange(u.joined)).length} joined this period`,
    ],
    ['Active workspaces', active.length, 'workspaces?status=Active'],
    ['Estimated MRR', money(mrr(ops)), 'subscriptions?status=Active'],
    ['Posts published', published.length, 'publishing?tab=Published'],
    [
      'Publishing success',
      attempted.length ? Math.round((published.length / attempted.length) * 100) + '%' : '-',
      'publishing?tab=Published',
    ],
    ['Connected accounts', ops.accounts.length, 'accounts'],
    ['Failed jobs', failed.length, 'publishing'],
    ['Open reports', reports.length, 'moderation'],
  ];
  const attention: [string, string, LucideIcon][] = [
    [`${failed.length} failed publishing jobs`, 'publishing', RadioTower],
    [`${expiring.length} tokens need renewal`, 'accounts?tab=Expiring+soon', Clock3],
    [`${reports.length} open reports`, 'moderation', ShieldAlert],
  ];
  const actions: [string, string, LucideIcon][] = [
    ['Review moderation queue', 'moderation', ShieldAlert],
    ['Retry failed jobs', 'publishing', RefreshCw],
    ['Send announcement', 'announcements', Megaphone],
    ['Invite staff', 'settings?invite=1', UserPlus],
  ];
  const feed = [
    ...ops.audit.map((a) => ({
      title: a.action,
      sub: a.actor + ' · ' + a.entity,
      at: a.at,
      Icon: UserRoundCheck,
    })),
    ...ops.users.map((u) => ({ title: 'New signup', sub: u.name, at: u.joined, Icon: UserPlus })),
    ...ops.jobs
      .filter((j) => ['Failed', 'Published'].includes(j.status))
      .map((j) => ({
        title: j.status === 'Failed' ? 'Delivery failed' : 'Post published',
        sub: owner(ops, j.user).business + ' · ' + j.id,
        at: j.at,
        Icon: j.status === 'Failed' ? TriangleAlert : CheckCircle2,
      })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8);
  const link = (s: string) => (can(s.split('?')[0], false) ? '/admin/' + s : undefined);
  return (
    <>
      <Header
        title="Mission control"
        sub={`${fmt(today(), 'full')} · Platform overview`}
        actions={
          <>
            <Tabs label="Date range" value={range} options={['7d', '30d', '90d']} onChange={setRange} />
            <IconButton
              label="Refresh"
              icon={RefreshCw}
              disabled={syncing}
              className={syncing ? 'spin' : ''}
              onClick={refresh}
            />
            <ExportButton
              title="Export report"
              name="mission-control"
              rows={metrics.map(([Metric, Value]) => ({ Metric, Value, Period: range }))}
            />
          </>
        }
      />
      <div className="flow">
        <KPIs items={metrics.map(([a, b, s]) => [a, b, link(s!)])} />
        <div className="mission-grid">
          <div className="mission-wide">
            <Plot title="Publishing volume" days={days} dates={published.map((j) => j.at)} />
            <Plot title="Signups" days={days} dates={ops.users.map((u) => u.joined)} />
            <PlanMix />
            <TopMarkets />
          </div>
          <div className="flow">
            <Panel title="Needs attention" className="attention-card">
              {attention
                .filter(([, s]) => link(s))
                .map(([name, s, Icon]) => (
                  <a href={link(s)} key={name}>
                    <span className="icon-tile">
                      <Icon size={18} />
                    </span>
                    <b>{name}</b>
                    <span className="inline-link">
                      Open <ChevronRight size={13} />
                    </span>
                  </a>
                ))}
              {!attention.some(([, s]) => link(s)) && (
                <InlineLink href="/admin/subscriptions?status=Past+due">
                  Past due subscriptions
                </InlineLink>
              )}
            </Panel>
            <Panel title="Quick actions" className="quick-admin">
              {actions
                .filter(([, s]) => link(s))
                .map(([name, s, Icon]) => (
                  <a href={link(s)} key={name}>
                    <Icon size={18} />
                    {name}
                    <ArrowRight className="ml-auto" size={15} />
                  </a>
                ))}
              {!actions.some(([, s]) => link(s)) && (
                <RouteLink href="/admin/plans">
                  Manage plans
                  <ChevronRight size={17} />
                </RouteLink>
              )}
            </Panel>
          </div>
        </div>
        <Panel
          title="Live activity"
          action={
            can('audit', false) ? (
              <InlineLink href="/admin/audit">Audit log</InlineLink>
            ) : (
              <Pill>Preview</Pill>
            )
          }
        >
          <div className="admin-activity">
            {feed.map(({ title, sub, at, Icon }, i) => (
              <div className="list-line" key={i}>
                <div className="icon-tile">
                  <Icon size={17} />
                </div>
                <div className="flex-1">
                  <b>{title}</b>
                  <small className="block">{sub}</small>
                </div>
                <small>{relative(at)}</small>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}
