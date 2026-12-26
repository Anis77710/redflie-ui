'use client';
import { useState } from 'react';
import {
  Activity,
  BadgeCheck,
  Bot,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  CircleHelp,
  Clock3,
  Download,
  Minus,
  PenLine,
  Plus,
  RefreshCw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  DAY,
  canUse,
  daysLeft,
  fmt,
  money,
  plans,
  today,
  weekdays,
  type Automation as Rule,
  type Plan,
} from '@/services/core';
import { csv, previewAdapter, unavailableMetrics, wait } from '@/services/preview';
import { RouteLink, useApp, useDirty } from '@/ui/state';
import {
  Accordion,
  Alert,
  Button,
  Empty,
  Field,
  Header,
  IconButton,
  InlineLink,
  Meter,
  Modal,
  Panel,
  Pill,
  Select,
  Status,
  Switch,
  Tabs,
  cx,
  toggleItem,
} from '@/ui/kit';
import { OverviewStats, PlanUsage, QuotaWarnings, Recent, Rhythm, summaryMetrics } from './Dashboard';
import { InsightMetrics } from './Posts';
import './workspace.css';

export function Analytics() {
  const { ws, syncing, refresh, toast } = useApp();
  const [id, setId] = useState(ws.accounts[0]?.id || '');
  const [range, setRange] = useState('30 days');
  const [since, setSince] = useState(today(-30));
  const [until, setUntil] = useState(today());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const account = ws.accounts.find((a) => a.id === id);
  const invalid = range === 'Custom' && (!since || !until || since > until || until > today());
  async function load() {
    setBusy(true);
    setError('');
    setLoaded(false);
    try {
      await previewAdapter.insights(
        id,
        range === 'Custom' ? since : today(1 - parseInt(range)),
        range === 'Custom' ? until : today(),
      );
      if (!account || !canUse(account)) {
        setError(
          'Meta access is unavailable. Activate the account or renew its token and check insights permissions.',
        );
        return;
      }
      setLoaded(true);
    } catch {
      setError('Couldn’t load insights. Check your connection and Meta permissions.');
    } finally {
      setBusy(false);
    }
  }
  function exportReport() {
    const rows: Record<string, unknown>[] = summaryMetrics(ws).map(([Metric, Value]) => ({
      Metric,
      Value,
      Scope: 'Workspace',
    }));
    if (loaded && account)
      for (const [Metric, Value] of Object.entries(unavailableMetrics))
        rows.push({
          Metric,
          Value: Value ?? 'Not provided',
          Scope: account.platform + ' · ' + account.name,
        });
    csv('analytics-' + today(), rows);
    toast('Analytics exported');
  }
  return (
    <>
      <Header
        title="Analytics"
        sub="See your publishing rhythm and account insights."
        actions={
          <>
            <IconButton
              icon={RefreshCw}
              label="Refresh analytics"
              className={syncing ? 'spin' : ''}
              disabled={syncing}
              onClick={refresh}
            />
            <Button icon={Download} onClick={exportReport}>
              Export CSV
            </Button>
          </>
        }
      />
      <div className="flow">
        <OverviewStats all />
        <div className="split-grid analytics-top">
          <Rhythm analytics />
          <PlanUsage accounts />
        </div>
        <Panel title="Account insights" action={<Pill>Meta</Pill>}>
          {ws.accounts.length ? (
            <div className="flow">
              <p className="muted">Insights available for Facebook and Instagram.</p>
              <div className="actions">
                <Select
                  value={id}
                  label="Select an account"
                  onChange={(v) => {
                    setId(v);
                    setLoaded(false);
                    setError('');
                  }}
                  options={ws.accounts.map((a) => ({ id: a.id, label: `${a.platform} · @${a.handle}` }))}
                />
                <Tabs
                  value={range}
                  label="Reporting period"
                  onChange={(r) => {
                    setRange(r);
                    setLoaded(false);
                  }}
                  options={['7 days', '30 days', '90 days', 'Custom']}
                />
                <Button
                  size="sm"
                  icon={Activity}
                  onClick={load}
                  disabled={invalid}
                  busy={busy ? 'Loading insights…' : ''}
                >
                  Load insights
                </Button>
              </div>
              {range === 'Custom' && (
                <div className="grid-two">
                  <Field label="Since">
                    <input
                      type="date"
                      value={since}
                      max={today()}
                      onChange={(e) => {
                        setSince(e.target.value);
                        setLoaded(false);
                      }}
                    />
                  </Field>
                  <Field
                    label="Until"
                    error={invalid ? 'Choose a valid date range ending no later than today.' : ''}
                  >
                    <input
                      type="date"
                      value={until}
                      max={today()}
                      onChange={(e) => {
                        setUntil(e.target.value);
                        setLoaded(false);
                      }}
                    />
                  </Field>
                </div>
              )}
              {error ? (
                <Alert
                  tone="error"
                  action={
                    <div className="actions">
                      <Button variant="white" size="sm" onClick={load}>
                        Try again
                      </Button>
                      <Button variant="white" size="sm" href="/app/accounts">
                        Manage accounts
                      </Button>
                    </div>
                  }
                >
                  {error}
                </Alert>
              ) : busy ? (
                <div className="bone h-36" />
              ) : (
                <>
                  <InsightMetrics />
                  {loaded && (
                    <Alert>There’s no live Meta insight data in the preview for this period.</Alert>
                  )}
                </>
              )}
              <small>Platform insights depend on Meta permissions and can take time to appear.</small>
            </div>
          ) : (
            <Empty
              title="Connect an Instagram or Facebook account to see platform insights."
              icon={ChartNoAxesColumn}
            >
              <Button href="/app/accounts?connect=1">Connect account</Button>
            </Empty>
          )}
        </Panel>
        <Recent insight />
      </div>
    </>
  );
}
const ruleOptions = [
  ['Manual', PenLine, 'You write and publish every post yourself.'],
  ['Approval', ShieldCheck, 'Redflie drafts campaigns and waits for your approval.'],
  ['Autopilot', Bot, 'Redflie helps fill quiet weeks from your approved themes.'],
] as const;
const minutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};
export function Automation() {
  const { ws, mutate } = useApp();
  const [rule, setRule] = useState<Rule>(ws.automation);
  const [help, setHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const change = (patch: Partial<Rule>) => setRule({ ...rule, ...patch });
  const pristine = JSON.stringify(rule) === JSON.stringify(ws.automation);
  const clearDirty = useDirty(!pristine);
  const days = weekdays.filter((d) => rule.days.includes(d));
  const start = minutes(rule.start),
    end = minutes(rule.end);
  const badTime = !rule.start || !rule.end || start >= end;
  const badCount = !Number.isInteger(rule.frequency) || rule.frequency < 1 || rule.frequency > 21;
  const invalid = badTime || badCount || !days.length;
  async function save() {
    if (invalid || pristine) return;
    setBusy(true);
    await wait();
    mutate((w) => {
      w.automation = { ...rule, days };
    }, 'Automation settings saved');
    setRule({ ...rule, days });
    clearDirty();
    setBusy(false);
  }
  return (
    <>
      <Header
        title="Automation"
        sub="Set your posting rhythm. Redflie will use these rules as automation rolls out."
        badge={<Pill tone="warn">Beta</Pill>}
        actions={
          <Button variant="outline" icon={CircleHelp} onClick={() => setHelp(true)}>
            How it works
          </Button>
        }
      />
      <div className="flow">
        <Panel title="Choose your mode">
          <div className="grid-three" role="group" aria-label="Posting mode">
            {ruleOptions.map(([title, Icon, body]) => (
              <button
                className="option-card"
                key={title}
                aria-pressed={rule.mode === title}
                onClick={() => change({ mode: title })}
              >
                <div className="spread">
                  <span className="icon-tile">
                    <Icon size={22} />
                  </span>
                  <span className="choice-check">{rule.mode === title && <Check size={15} />}</span>
                </div>
                <h3>{title}</h3>
                <p>{body}</p>
              </button>
            ))}
          </div>
          <p className="muted text-sm mt-4">
            Automatic publishing is rolling out. Today these settings are saved as your posting plan.
          </p>
        </Panel>
        <div className="split-grid">
          <div className="flow">
            <Panel title="Posting rhythm">
              <div className="flow">
                <Field
                  label="Posts per week"
                  helper={`About ${(rule.frequency / (days.length || 1)).toFixed(1)} posts per posting day`}
                  error={badCount ? 'Choose a whole number between 1 and 21.' : ''}
                >
                  <span className="step-number">
                    <IconButton
                      icon={Minus}
                      label="Fewer posts"
                      disabled={rule.frequency <= 1}
                      onClick={() => change({ frequency: rule.frequency - 1 })}
                    />
                    <input
                      aria-label="Posts per week"
                      type="number"
                      min="1"
                      max="21"
                      value={rule.frequency || ''}
                      onChange={(e) => change({ frequency: Number(e.target.value) })}
                    />
                    <IconButton
                      icon={Plus}
                      label="More posts"
                      disabled={rule.frequency >= 21}
                      onClick={() => change({ frequency: rule.frequency + 1 })}
                    />
                  </span>
                </Field>
                <div className="line" />
                <div className="spread flex-wrap">
                  <b>Posting days</b>
                  <div className="actions">
                    <button className="text-link" onClick={() => change({ days: weekdays.slice(0, 5) })}>
                      Weekdays
                    </button>
                    <button className="text-link" onClick={() => change({ days: weekdays })}>
                      Every day
                    </button>
                  </div>
                </div>
                <div className="days-row">
                  {weekdays.map((d) => (
                    <button
                      key={d}
                      aria-pressed={days.includes(d)}
                      onClick={() => change({ days: toggleItem(days, d) })}
                    >
                      {d}
                    </button>
                  ))}
                </div>
                {!days.length && <small className="danger-text">Pick at least one day.</small>}
                <div className="grid-two">
                  <Field label="Start time">
                    <input
                      type="time"
                      value={rule.start}
                      onChange={(e) => change({ start: e.target.value })}
                    />
                  </Field>
                  <Field label="End time">
                    <input
                      type="time"
                      value={rule.end}
                      onChange={(e) => change({ end: e.target.value })}
                    />
                  </Field>
                </div>
                {badTime ? (
                  <span className="danger-text">Start time must be before end time.</span>
                ) : (
                  <div className="time-window">
                    <span
                      style={{
                        marginLeft: (start * 100) / 1440 + '%',
                        width: ((end - start) * 100) / 1440 + '%',
                      }}
                    />
                  </div>
                )}
                <small>Asia/Kathmandu (GMT+5:45)</small>
              </div>
            </Panel>
            <Panel>
              <div className="spread">
                <div>
                  <b>Pause automation</b>
                  <p className="muted">Keeps your settings but stops new automation activity.</p>
                </div>
                <Switch
                  checked={rule.paused}
                  onChange={(paused) => change({ paused })}
                  label="Pause automation"
                />
              </div>
            </Panel>
          </div>
          <Panel title="Your rules" action={<Status value={rule.paused ? 'Paused' : 'Active'} />}>
            <div className="flow">
              <div className="row">
                <Zap size={18} />
                {rule.mode} mode
              </div>
              <div className="row">
                <CalendarDays size={18} />
                {rule.frequency} posts per week
              </div>
              <p className="muted">{days.join(' · ') || 'Pick a posting day'}</p>
              <div className="row">
                <Clock3 size={18} />
                {rule.start} – {rule.end}
              </div>
              <div className="line" />
              <InlineLink href="/app/calendar">View calendar</InlineLink>
              <InlineLink href="/app/billing">See plans</InlineLink>
            </div>
          </Panel>
        </div>
        <div className="spread sticky-save flex-wrap">
          <small>{pristine ? 'All changes saved' : 'Unsaved changes'}</small>
          <div className="actions">
            <Button
              variant="outline"
              disabled={pristine}
              title={pristine ? 'No changes to reset' : 'Restore saved rules'}
              onClick={() => setRule(ws.automation)}
            >
              Reset
            </Button>
            <Button
              icon={Check}
              disabled={invalid || pristine}
              title={
                pristine
                  ? 'No unsaved changes'
                  : invalid
                    ? 'Fix the highlighted fields'
                    : 'Save your rules'
              }
              onClick={save}
              busy={busy ? 'Saving…' : ''}
            >
              Save changes
            </Button>
          </div>
        </div>
      </div>
      {help && (
        <Modal title="How automation works" onClose={() => setHelp(false)}>
          <div className="flow">
            <p>
              Choose the level of support you want, a weekly goal, and a posting window in Nepal time.
            </p>
            <p>
              These preferences are saved to your workspace. They won’t create or publish posts
              automatically yet. Use Studio to schedule each post.
            </p>
            <Button href="/app/studio">Open Studio</Button>
          </div>
        </Modal>
      )}
    </>
  );
}
export const billingFAQ = [
  [
    'What counts toward my posting limit?',
    'Scheduling or publishing a post uses one post, no matter how many accounts you choose. A draft doesn’t use quota.',
  ],
  [
    'Can I change plans later?',
    'Yes. Your limits change immediately, while usage for your current period stays the same. Payments are handled separately.',
  ],
  [
    'When does my quota reset?',
    'Your allowance refreshes at the start of each 30-day period. The exact date is shown on your billing page.',
  ],
  [
    'What if I have too many accounts?',
    'Before switching to a smaller plan, disconnect extra accounts. Paused accounts also count toward your limit.',
  ],
];
export function PlanCards({
  billing = false,
  compact = false,
}: {
  billing?: boolean;
  compact?: boolean;
}) {
  const { ws, plan, role, mutate, ask, data } = useApp();
  const current = ['BUSINESS', 'CREATOR'].includes(role);
  async function change(p: Plan) {
    if (
      await ask({
        title: `Switch to ${p.name}?`,
        body: `Your limits update immediately. You’ll have ${p.posts} posts, ${p.reels} reels and ${p.accounts} account${p.accounts === 1 ? '' : 's'}. Current usage stays the same. This preview won’t charge a payment method.`,
        confirm: 'Switch plan',
        loading: 'Switching…',
      })
    )
      mutate((w) => {
        w.plan = p.id;
      }, 'Switched to ' + p.name);
  }
  return (
    <div className={cx('plan-cards', compact && 'compact-plans')}>
      {plans.map((p) => {
        const chosen = current && p.id === plan.id,
          extra = billing ? ws.accounts.length - p.accounts : 0;
        return (
          <section key={p.id} className={cx('card price-card', p.id === 'STANDARD' && 'recommended')}>
            <div className="price-head">
              <h2>{p.name}</h2>
              {p.id === 'STANDARD' && <Pill tone="red-tint">Recommended</Pill>}
            </div>
            <div>
              <strong>{money(p.price, data.language)}</strong>
              <small>/month</small>
            </div>
            <p className="muted">{p.audience}</p>
            <div className="line" />
            <ul>
              {[
                [p.posts, 'posts'],
                [p.reels, 'reels'],
                [p.accounts, 'accounts'],
              ].map(([n, k]) => (
                <li key={k}>
                  <Check size={17} />
                  {n} {n === 1 ? String(k).slice(0, -1) : k}
                </li>
              ))}
            </ul>
            {extra > 0 && (
              <p className="text-sm danger-text">
                Disconnect {extra} account{extra > 1 ? 's' : ''} first.{' '}
                <RouteLink href="/app/accounts" className="underline">
                  Manage accounts
                </RouteLink>
              </p>
            )}
            <Button
              variant={p.id === 'STANDARD' ? 'primary' : 'outline'}
              className="w-full"
              disabled={chosen || extra > 0}
              title={
                chosen
                  ? 'This is your current plan'
                  : extra > 0
                    ? 'Disconnect extra accounts first'
                    : p.name
              }
              href={billing ? undefined : current ? '/app/billing' : '/register?plan=' + p.id}
              onClick={billing ? () => change(p) : undefined}
            >
              {chosen
                ? 'Current plan'
                : billing
                  ? 'Switch to ' + p.name
                  : current
                    ? 'Switch in billing'
                    : !p.price
                      ? 'Start free'
                      : 'Choose ' + p.name}
            </Button>
          </section>
        );
      })}
    </div>
  );
}
export function Billing() {
  const { ws, plan, data } = useApp();
  return (
    <>
      <Header
        title="Plan & billing"
        sub="Manage your subscription and monthly publishing limits."
        actions={
          <Button href="#usage" variant="outline" icon={Activity}>
            View usage
          </Button>
        }
      />
      <div className="flow">
        <QuotaWarnings />
        <Panel id="usage" className="billing-current">
          <div className="billing-banner">
            <div className="row">
              <BadgeCheck />
              <Status value="Active" />
            </div>
            <h2>{plan.name} plan</h2>
            <p>{money(plan.price, data.language)} / month</p>
            <small>
              {fmt(ws.period)} – {fmt(+new Date(ws.period) + 30 * DAY)}
            </small>
          </div>
          <div className="flow">
            <div className="spread flex-wrap">
              <h2>Usage</h2>
              <small>
                Resets {fmt(+new Date(ws.period) + 30 * DAY)} · {daysLeft(ws)} days left
              </small>
            </div>
            {[
              [ws.used, plan.posts, 'Posts'],
              [ws.reels, plan.reels, 'Reels'],
              [ws.accounts.length, plan.accounts, 'Accounts'],
            ].map(([value, limit, name]) => (
              <Meter
                key={name}
                value={+value}
                limit={+limit}
                label={`${name} · ${Math.max(0, +limit - +value)} left`}
              />
            ))}
          </div>
        </Panel>
        <Alert>
          Payments are handled separately today. Switching plans updates your limits immediately; online
          payment and invoices are coming soon.
        </Alert>
        <h2 className="mt-2">Available plans</h2>
        <PlanCards billing />
        <Panel title="Billing questions">
          <Accordion items={billingFAQ} />
        </Panel>
      </div>
    </>
  );
}
