'use client';
import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Ban,
  CalendarPlus,
  CircleUserRound,
  Clock3,
  Eye,
  FileText,
  Gift,
  KeyRound,
  LogOut,
  Mail,
  Pause,
  Play,
  Trash2,
  UserCheck,
  UserPlus,
  WalletCards,
} from 'lucide-react';
import { businesses, mrr, owner, type AdminData, type AdminUser, type Job } from '@/services/admin';
import { DAY, ago, fmt, label, local, money, relative, uid, when, type Role } from '@/services/core';
import {
  Alert,
  Avatar,
  Button,
  Empty,
  Field,
  Header,
  IconButton,
  InlineLink,
  Menu,
  Meter,
  Modal,
  Panel,
  Pill,
  PlatformMark,
  Select,
  Status,
  Tabs,
  useDebounce,
  type MenuItem,
} from '@/ui/kit';
import {
  BillTabs,
  DataGrid,
  ExportButton,
  FilterBar,
  KPIs,
  UserCell,
  optionsOf,
  permissionText,
  useOps,
  type Column,
  type FilterDef,
  type FilterValues,
} from './common';

const workspaceUser = (u: AdminUser) => ['CREATOR', 'BUSINESS'].includes(u.role);
const accountList = (ops: AdminData, u: AdminUser) => ops.accounts.filter((a) => a.user === u.id);
const health = (ops: AdminData, u: AdminUser) => {
  const issues: string[] = [];
  const accounts = accountList(ops, u);
  if (!accounts.length) issues.push('No account connected');
  if (accounts.some((a) => +new Date(a.expiry) < Date.now() + 7 * DAY)) issues.push('Token expiring');
  if ((ops.plans.find((p) => p.id === u.plan)?.posts || 0) + u.credits <= u.used)
    issues.push('Quota full');
  if (ops.jobs.some((j) => j.status === 'Failed' && j.user === u.id)) issues.push('Failed posts');
  return issues.length ? issues : ['Healthy'];
};
function Health({ ops, u }: { ops: AdminData; u: AdminUser }) {
  return (
    <div className="actions gap-1">
      {health(ops, u).map((s) => (
        <Pill key={s} tone={s === 'Healthy' ? 'success' : s === 'Failed posts' ? 'error' : 'warn'}>
          {s}
        </Pill>
      ))}
    </div>
  );
}
const kind = (u: AdminUser) =>
  u.role === 'ADMIN' ? 'Internal' : u.role === 'CONSUMER' ? 'Shopper' : label(u.role);
function InviteUser({ close }: { close: () => void }) {
  const { ops, change } = useOps();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('BUSINESS');
  const [error, setError] = useState('');
  function save(e: FormEvent) {
    e.preventDefault();
    if (ops.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase()))
      return setError('This email is already in the user list.');
    const id = uid();
    const record: AdminUser = {
      id,
      name,
      email,
      role: role as Role,
      status: 'Invited',
      avatar: '',
      plan: role === 'CONSUMER' ? '-' : 'FREE',
      business: name,
      town: '',
      category: '',
      posts: 0,
      used: 0,
      credits: 0,
      joined: ago(0),
      last: '',
      automation: 'Manual',
      sub: 'Trial',
      start: ago(0),
      end: ago(-30 * 1440),
    };
    change(
      'Invite user',
      id,
      'Preview invitation',
      (o) => o.users.unshift(record),
      'Invitation added to preview',
    );
    close();
  }
  return (
    <Modal
      title="Invite user"
      onClose={close}
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button form="invite-user" type="submit" disabled={!email.trim() || !name.trim()}>
            Send invite
          </Button>
        </>
      }
    >
      <form className="flow" id="invite-user" onSubmit={save}>
        <Alert>Invitation delivery is coming soon. This creates a sample invitation only.</Alert>
        <Field label="Name">
          <input data-initial value={name} onChange={(e) => setName(e.target.value)} required />
        </Field>
        <Field label="Email" error={error}>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Role">
          <Select
            label="Role"
            options={['BUSINESS', 'CREATOR', 'CONSUMER']}
            value={role}
            onChange={setRole}
          />
        </Field>
      </form>
    </Modal>
  );
}
type Modify = { person: AdminUser; type: 'Change plan' | 'Grant posting credits' | 'Extend period' };
function Adjust({ value, close }: { value: Modify; close: () => void }) {
  const { ops, sensitive } = useOps();
  const { person: u, type } = value;
  const [plan, setPlan] = useState(u.plan);
  const [number, setNumber] = useState(1);
  const choice = ops.plans.find((p) => p.id === plan);
  const changing = type === 'Change plan';
  const credits = type === 'Grant posting credits';
  const extra = accountList(ops, u).length - (choice?.accounts || 0);
  async function save() {
    const detail = changing
      ? `Set ${u.business} to ${choice?.name}. This only updates the preview subscription.`
      : credits
        ? `Add ${number} posts to this period for ${u.business}.`
        : `Add ${number} days to ${u.business}’s subscription.`;
    if (
      await sensitive({
        action: type,
        area: 'subscriptions',
        entity: u.id,
        body: detail,
        patch: (o) => {
          const v = owner(o, u.id);
          if (changing) {
            v.plan = plan;
            v.sub = 'Active';
          } else if (credits) v.credits += number;
          else v.end = new Date(+new Date(v.end) + number * DAY).toISOString();
        },
        message: type + ' · Preview updated',
      })
    )
      close();
  }
  return (
    <Modal
      title={type}
      onClose={close}
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button
            onClick={save}
            disabled={
              changing
                ? plan === u.plan || extra > 0
                : !Number.isInteger(number) || number < 1 || number > 365
            }
            title={changing ? 'Choose a different plan with sufficient accounts' : 'Enter 1–365'}
          >
            Continue
          </Button>
        </>
      }
    >
      <div className="flow">
        <UserCell user={u} />
        {changing ? (
          <>
            <Field label="Plan">
              <Select
                value={plan}
                onChange={setPlan}
                label="Plan"
                options={ops.plans
                  .filter((p) => p.enabled || p.id === u.plan)
                  .map((p) => ({ id: p.id, label: `${p.name} · ${money(p.price)}` }))}
              />
            </Field>
            <p className="muted">
              {choice?.posts} posts · {choice?.reels} reels · {choice?.accounts} accounts
            </p>
            {extra > 0 && <Alert tone="warn">Disconnect {extra} accounts first.</Alert>}
          </>
        ) : (
          <Field label={credits ? 'Extra posts' : 'Extra days'}>
            <input
              type="number"
              min={1}
              max={365}
              value={number || ''}
              onChange={(e) => setNumber(+e.target.value)}
            />
          </Field>
        )}
      </div>
    </Modal>
  );
}
export default function People() {
  const { ops, section, query, path, go, can, readOnly, requires, sensitive, change } = useOps();
  const workspace = section === 'workspaces',
    billing = section === 'subscriptions',
    id = path.split('/')[3];
  const detail = ops.users.find((u) => u.id === id);
  const inspect = query.get('inspect') === '1';
  const [invite, setInvite] = useState(false);
  const [modify, setModify] = useState<Modify>();
  const [term, setTerm] = useState(query.get('q') || '');
  const q = useDebounce(term).trim().toLowerCase();
  const [filters, setFilters] = useState<FilterValues>({
    status: query.get('status') || '',
    plan: query.get('plan') || '',
  });
  const [selected, select] = useState<string[]>([]);
  const source = workspace || billing ? businesses(ops) : ops.users;
  const rows = source.filter(
    (u) =>
      [u.name, u.id, u.business, u.email].join(' ').toLowerCase().includes(q) &&
      Object.entries(filters).every(
        ([k, v]) =>
          !v ||
          (k === 'joined'
            ? local(u.joined).slice(0, 10) === v
            : k === 'kind'
              ? kind(u) === v
              : k === 'health'
                ? health(ops, u).includes(v)
                : k === 'status' && billing
                  ? u.sub === v
                  : u[k as keyof AdminUser] === v),
      ),
  );
  const fields: FilterDef[] = [
    ['plan', 'Plan', ops.plans.map((p) => p.id)],
    ['status', 'Status', optionsOf(source.map((u) => (billing ? u.sub : u.status)))],
  ];
  if (!billing) {
    fields.push(
      ['kind', 'Profile kind', optionsOf(source.map(kind))],
      ['town', 'Town', optionsOf(source.map((u) => u.town))],
    );
    if (workspace)
      fields.push(
        ['category', 'Category', optionsOf(source.map((u) => u.category))],
        ['health', 'Health', optionsOf(source.flatMap((u) => health(ops, u)))],
      );
    else
      fields.push(
        ['role', 'Role', optionsOf(source.map((u) => u.role))],
        ['joined', 'Joined date', 'date'],
      );
  }
  function clear() {
    setFilters({});
    setTerm('');
    select([]);
  }
  const allSelected = rows.filter((u) => selected.includes(u.id));
  async function status(users: AdminUser[], active: boolean) {
    const verb = active ? 'Reactivate' : 'Suspend';
    const subject = users.length === 1 ? users[0].name : `${users.length} users`;
    if (
      await sensitive({
        action: verb,
        title: `${verb} ${subject}?`,
        entity: users.map((u) => u.id).join(','),
        danger: !active,
        body: active
          ? 'Restore access to this preview profile.'
          : 'Suspended users lose access to their preview workspace and their posts leave the sample feed.',
        patch: (o) => {
          users.forEach((u) => {
            if (u.id !== 'u1') owner(o, u.id).status = active ? 'Active' : 'Suspended';
          });
        },
        message: active ? 'Access restored' : 'Access suspended',
      })
    )
      select([]);
  }
  async function accountAction(u: AdminUser, action: string) {
    const anon = action === 'Delete / anonymize',
      see = action === 'Impersonate',
      pause = action.includes('automation'),
      cancel = action === 'Cancel subscription',
      due = action === 'Mark past due';
    const body = anon
      ? 'This removes identifying details from the preview user. Historical audit events remain.'
      : see
        ? 'Open a read-only view of this sample workspace. No sign-in session will be created.'
        : pause
          ? 'Update the saved automation plan for this owner.'
          : cancel
            ? 'The preview subscription will stop at the end of this period.'
            : due
              ? 'Flag this account for a billing follow-up.'
              : 'This records the request in the preview audit log. Real delivery and session control are coming soon.';
    const done = await sensitive({
      action,
      title: action + ' · ' + u.name + '?',
      entity: u.id,
      typed: anon ? u.email : undefined,
      danger: anon || cancel || due || action === 'Revoke sessions',
      body,
      patch: (o) => {
        const v = owner(o, u.id);
        if (anon) {
          Object.assign(v, {
            name: 'Anonymized user',
            email: 'removed-' + v.id + '@example.com',
            avatar: '',
            town: '',
            business: 'Removed workspace',
            status: 'Removed',
          });
          o.accounts = o.accounts.filter((a) => a.user !== u.id);
        } else if (pause) v.automation = v.automation === 'Paused' ? 'Manual' : 'Paused';
        else if (cancel || due) v.sub = cancel ? 'Cancelled' : 'Past due';
        else if (action === 'Revoke sessions') v.last = '';
      },
      message: see ? 'Read-only preview opened' : 'Admin action recorded',
    });
    if (done && see) go('/admin/' + (workspace ? 'workspaces' : 'users') + '/' + u.id + '?inspect=1');
  }
  function menuFor(u: AdminUser, inside = false): (MenuItem | false)[] {
    const permission = readOnly
      ? requires
      : u.id === 'u1'
        ? 'You can’t edit your own admin access'
        : u.status === 'Removed'
          ? 'This user was anonymized'
          : undefined;
    const bill = can('subscriptions') ? undefined : permissionText('subscriptions');
    const planItem: MenuItem = {
      name: 'Change plan',
      icon: WalletCards,
      disabled: permission || bill,
      run: () => setModify({ person: u, type: 'Change plan' }),
    };
    const run = (name: string, icon: MenuItem['icon'], danger = false): MenuItem => ({
      name,
      icon,
      danger,
      disabled: permission,
      run: () => accountAction(u, name),
    });
    if (billing)
      return [
        planItem,
        {
          name: 'Extend period',
          icon: CalendarPlus,
          disabled: permission,
          run: () => setModify({ person: u, type: 'Extend period' }),
        },
        {
          name: 'Grant posting credits',
          icon: Gift,
          disabled: permission || bill,
          run: () => setModify({ person: u, type: 'Grant posting credits' }),
        },
        run('Mark past due', Clock3),
        run('Cancel subscription', Ban, true),
      ];
    return [
      !inside && { name: 'View details', icon: Eye, href: `/admin/${section}/${u.id}` },
      workspace && { name: 'Contact', icon: Mail, href: 'mailto:' + u.email },
      workspace &&
        run(
          u.automation === 'Paused' ? 'Resume automation' : 'Pause automation',
          u.automation === 'Paused' ? Play : Pause,
        ),
      workspace && {
        name: 'Open posts',
        icon: FileText,
        href: '/admin/workspaces/' + u.id + '?tab=Posts',
      },
      {
        name: u.status === 'Suspended' ? 'Reactivate' : workspace ? 'Suspend owner' : 'Suspend',
        run: () => status([u], u.status === 'Suspended'),
        disabled: permission,
        icon: u.status === 'Suspended' ? UserCheck : Ban,
        danger: u.status !== 'Suspended',
      },
      !workspace && run('Send password reset', KeyRound),
      !workspace && run('Revoke sessions', LogOut),
      workspaceUser(u) && planItem,
      workspaceUser(u) && {
        name: 'Grant posting credits',
        icon: Gift,
        disabled: permission || bill,
        run: () => setModify({ person: u, type: 'Grant posting credits' }),
      },
      run('Impersonate', CircleUserRound),
      !workspace && { ...run('Delete / anonymize', Trash2, true), divider: true },
    ];
  }
  const actions: Column<AdminUser> = {
    name: 'Actions',
    cell: (u) => <Menu label={'Actions for ' + u.name} items={menuFor(u)} />,
  };
  const person: Column<AdminUser> = {
    name: workspace ? 'Workspace' : 'User',
    sort: (u) => (workspace ? u.business : u.name),
    cell: (u) =>
      billing && !can('users', false) ? <b>{u.name}</b> : <UserCell workspace={workspace} user={u} />,
  };
  const plan: Column<AdminUser> = { name: 'Plan', sort: (u) => u.plan, cell: (u) => label(u.plan) };
  const statusCol: Column<AdminUser> = {
    name: 'Status',
    sort: (u) => (billing ? u.sub : u.status),
    cell: (u) => <Status value={billing ? u.sub : u.status} />,
  };
  const limit = (u: AdminUser) => (ops.plans.find((p) => p.id === u.plan)?.posts || 0) + u.credits;
  const columns: Column<AdminUser>[] = billing
    ? [
        person,
        plan,
        statusCol,
        { name: 'Period start', cell: (u) => fmt(u.start), sort: (u) => u.start },
        { name: 'Period end', cell: (u) => fmt(u.end), sort: (u) => u.end },
        { name: 'Usage', cell: (u) => `${u.used} / ${limit(u)}`, sort: (u) => u.used },
        actions,
      ]
    : workspace
      ? [
          person,
          { name: 'Category', sort: (u) => u.category, cell: (u) => u.category || '-' },
          { name: 'Town', sort: (u) => u.town, cell: (u) => u.town || '-' },
          plan,
          { name: 'Posts', cell: (u) => u.used, sort: (u) => u.used },
          { name: 'Accounts', cell: (u) => accountList(ops, u).length },
          { name: 'Health', cell: (u) => <Health ops={ops} u={u} /> },
          { name: 'Last active', cell: (u) => (u.last ? relative(u.last) : '-'), sort: (u) => u.last },
          actions,
        ]
      : [
          person,
          { name: 'Role', cell: (u) => label(u.role), sort: (u) => u.role },
          { name: 'Profile', cell: (u) => kind(u), sort: kind },
          plan,
          statusCol,
          { name: 'Posts', cell: (u) => u.posts, sort: (u) => u.posts },
          { name: 'Joined', cell: (u) => fmt(u.joined, 'short'), sort: (u) => u.joined },
          { name: 'Last login', cell: (u) => (u.last ? relative(u.last) : '-'), sort: (u) => u.last },
          actions,
        ];
  const overlays = (
    <>
      {invite && <InviteUser close={() => setInvite(false)} />}
      {modify && <Adjust value={modify} close={() => setModify(undefined)} />}
    </>
  );
  if (id && !detail)
    return (
      <Panel>
        <Empty title="This record isn’t available">
          <Button href={'/admin/' + section}>Back to list</Button>
        </Empty>
      </Panel>
    );
  if (detail) {
    return (
      <>
        <UserDetails
          person={detail}
          workspace={workspace}
          menu={menuFor(detail, true)}
          inspect={inspect}
          exit={() => {
            change('Exit impersonation', detail.id, 'Closed preview', () => {}, 'Exited preview');
            go(path, true);
          }}
        />
        {overlays}
      </>
    );
  }
  const title = workspace ? 'Workspaces' : billing ? 'Plans & billing' : 'Users';
  return (
    <>
      <Header
        title={title}
        badge={!billing && <Pill>{rows.length}</Pill>}
        sub={
          workspace
            ? 'Creator and business workspaces across Nepal.'
            : billing
              ? 'Subscription limits and estimated recurring revenue.'
              : 'Review account access, profiles and activity.'
        }
        actions={
          <>
            <ExportButton name={section} rows={rows} />
            {!billing && !workspace && (
              <Button
                icon={UserPlus}
                onClick={() => setInvite(true)}
                disabled={readOnly}
                title={readOnly ? requires : 'Invite user'}
              >
                Invite user
              </Button>
            )}
          </>
        }
      />
      <div className="flow">
        {billing && (
          <>
            <BillTabs />
            <KPIs
              items={[
                ['Active subscriptions', source.filter((u) => u.sub === 'Active').length],
                ['Estimated MRR', money(mrr(ops))],
                ['Trials', source.filter((u) => u.sub === 'Trial').length],
                ['Past due', source.filter((u) => u.sub === 'Past due').length],
              ]}
            />
          </>
        )}
        <Panel>
          <FilterBar
            value={filters}
            apply={(v) => {
              select([]);
              setFilters(v);
            }}
            fields={fields}
            placeholder={workspace ? 'Search workspaces or owners' : 'Search name, email or ID'}
            search={term}
            setSearch={(s) => {
              setTerm(s);
              select([]);
            }}
          />
          <DataGrid
            rows={rows}
            columns={columns}
            empty="No matches"
            clear={clear}
            selected={selected}
            select={!billing && !workspace ? select : undefined}
            bulk={
              <>
                {!readOnly && (
                  <>
                    <Button
                      variant="danger"
                      size="sm"
                      icon={Ban}
                      disabled={allSelected.some((u) => u.id === 'u1')}
                      title="Your own admin access cannot be suspended"
                      onClick={() => status(allSelected, false)}
                    >
                      Suspend
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => status(allSelected, true)}>
                      Reactivate
                    </Button>
                  </>
                )}
                <ExportButton small title="Export" rows={allSelected} name="users-selected" />
              </>
            }
          />
        </Panel>
        {billing && (
          <Alert>Payment gateway not connected. Online payments and invoices are coming soon.</Alert>
        )}
      </div>
      {overlays}
    </>
  );
}
function UserDetails({
  person: u,
  workspace,
  menu,
  inspect,
  exit,
}: {
  person: AdminUser;
  workspace: boolean;
  menu: (MenuItem | false)[];
  inspect: boolean;
  exit: () => void;
}) {
  const { query, section, ops, can } = useOps();
  const [tab, set] = useState(query.get('tab') || 'Overview');
  const [view, setView] = useState<Job>();
  const plans = ops.plans.find((p) => p.id === u.plan);
  const accounts = accountList(ops, u);
  const jobs = ops.jobs.filter((j) => j.user === u.id);
  const events = ops.audit.filter((a) => a.entity.split(',').includes(u.id));
  const meta = [
    ['Full name', u.name],
    ['Email', u.email],
    ['Profile kind', kind(u)],
    ['Town', u.town],
    ['Category', u.category],
    ['Joined', fmt(u.joined)],
    ['Last login', u.last ? when(u.last) : '-'],
    ['User ID', u.id],
  ];
  const usage = (
    <Panel title="Usage" action={<Pill tone="red-tint">{label(u.plan)}</Pill>}>
      <div className="flow">
        <Meter label="Posts" value={u.used} limit={(plans?.posts || 0) + u.credits} />
        <Meter label="Accounts" value={accounts.length} limit={plans?.accounts || 0} />
        <p className="muted">{u.credits} additional posting credits</p>
      </div>
    </Panel>
  );
  const activity = (
    <Panel title="Activity">
      {events.length ? (
        events.map((a) => (
          <div className="list-line" key={a.id}>
            <div>
              <b>{a.action}</b>
              <small className="block">
                {a.actor} · {a.reason}
              </small>
            </div>
            <small className="ml-auto">{when(a.at)}</small>
          </div>
        ))
      ) : (
        <Empty compact title="No admin actions yet" />
      )}
    </Panel>
  );
  const items = inspect ? [] : menu;
  return (
    <div className="flow">
      {inspect && (
        <Alert
          tone="warn"
          action={
            <Button variant="white" size="sm" onClick={exit}>
              Exit impersonation
            </Button>
          }
        >
          Viewing as {u.name} · Read-only preview. This action is in the audit log.
        </Alert>
      )}
      <div className="detail-header">
        <IconButton href={'/admin/' + section} label="Back to list" icon={ArrowLeft} />
        <Avatar name={u.name} src={u.avatar} size={62} />
        <div className="flex-1">
          <h1>{workspace ? u.business : u.name}</h1>
          <p className="muted mt-1">{u.email}</p>
        </div>
        <div className="actions">
          <Pill>{label(u.role)}</Pill>
          <Status value={u.status} />
          {!!items.length && <Menu label="User actions" items={items} className="outlined" />}
        </div>
      </div>
      {!inspect && (
        <div className="actions">
          {menu
            .filter(
              (a): a is MenuItem =>
                !!a &&
                [
                  'Suspend',
                  'Suspend owner',
                  'Reactivate',
                  'Impersonate',
                  'Change plan',
                  'Send password reset',
                  'Revoke sessions',
                  'Contact',
                  'Pause automation',
                ].includes(a.name),
            )
            .map((a) => (
              <Button
                size="sm"
                variant={a.danger ? 'danger' : 'outline'}
                key={a.name}
                icon={a.icon}
                href={a.href}
                disabled={!!a.disabled}
                title={a.disabled || a.name}
                onClick={a.run}
              >
                {a.name}
              </Button>
            ))}
        </div>
      )}
      <Tabs
        kind="pills"
        value={tab}
        onChange={set}
        options={['Overview', 'Workspace', 'Posts', 'Accounts', 'Billing', 'Activity']}
      />
      {tab === 'Overview' ? (
        <>
          <div className="grid-two">
            <Panel title="Profile">
              <div className="detail-grid">
                {meta.map(([name, value]) => (
                  <div className="detail-field" key={name}>
                    <small>{name}</small>
                    <b>{value || 'Not provided'}</b>
                  </div>
                ))}
              </div>
            </Panel>
            {workspaceUser(u) ? (
              usage
            ) : (
              <Panel title="Profile access">
                <p>
                  {label(u.role)} · {u.status}
                </p>
              </Panel>
            )}
          </div>
          {activity}
        </>
      ) : tab === 'Workspace' ? (
        workspaceUser(u) ? (
          <div className="grid-two">
            <Panel title={u.business}>
              <div className="flow">
                <p>Owner · {u.name}</p>
                <p>
                  {u.category} · {u.town}
                </p>
                <Health ops={ops} u={u} />
                <b>Automation · {u.automation}</b>
                <small>3 posts per week · Mon, Wed, Fri · 09:00 – 18:00</small>
              </div>
            </Panel>
            {usage}
          </div>
        ) : (
          <Panel>
            <Empty title="No publishing workspace" />
          </Panel>
        )
      ) : tab === 'Posts' ? (
        <Panel title="Recent posts">
          <DataGrid
            rows={jobs}
            columns={[
              {
                name: 'Post',
                cell: (j) => (
                  <button className="table-link clip" onClick={() => setView(j)}>
                    {j.caption}
                  </button>
                ),
              },
              { name: 'Delivery', cell: (j) => <Status value={j.status} /> },
              { name: 'Updated', cell: (j) => when(j.at) },
            ]}
            empty="No recent posts"
          />
        </Panel>
      ) : tab === 'Accounts' ? (
        <Panel title="Account health">
          {accounts.map((a) => (
            <div className="list-line" key={a.id}>
              <PlatformMark platform={a.platform} size={28} />
              <div className="flex-1">
                <b>{a.name}</b>
                <small className="block">
                  @{a.handle} · Token expires {fmt(a.expiry)}
                </small>
              </div>
              <Status value={a.error ? 'Error' : a.active ? 'Active' : 'Paused'} />
            </div>
          ))}
          {!accounts.length && <Empty title="No account connected" />}
        </Panel>
      ) : tab === 'Billing' ? (
        workspaceUser(u) ? (
          <div className="grid-two">
            <Panel title="Subscription" action={<Status value={u.sub} />}>
              <div className="flow">
                <h3>
                  {plans?.name} · {money(plans?.price || 0)}/month
                </h3>
                <p>
                  {fmt(u.start)} – {fmt(u.end)}
                </p>
              </div>
            </Panel>
            {usage}
          </div>
        ) : (
          <Panel>
            <Empty title="No subscription" />
          </Panel>
        )
      ) : (
        activity
      )}
      {view && (
        <Modal drawer title="Post details" onClose={() => setView(undefined)}>
          <div className="flow">
            <p>{view.caption}</p>
            <div>
              <Status value={view.status} />
            </div>
            {view.error && <Alert tone="warn">{view.detail}</Alert>}
            <small>
              {view.id} · {when(view.at)}
            </small>
            {can('publishing', false) && !inspect && (
              <InlineLink href={'/admin/publishing?post=' + view.id}>Open publishing job</InlineLink>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
