'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bell,
  BellDot,
  Bookmark,
  Bot,
  Building2,
  CalendarDays,
  ChartNoAxesColumn,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleUserRound,
  ClipboardList,
  Command,
  Compass,
  CreditCard,
  Crown,
  Ellipsis,
  ExternalLink,
  Files,
  Globe2,
  Image,
  KeyRound,
  Languages,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  MapPin,
  Megaphone,
  Menu as Bars,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RadioTower,
  RefreshCw,
  Search,
  Send,
  Settings,
  Shapes,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Store,
  TriangleAlert,
  UserRound,
  UserRoundCheck,
  UsersRound,
  WalletCards,
  WandSparkles,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import {
  Brand,
  Avatar,
  Button,
  Empty,
  Header,
  IconButton,
  Menu,
  Meter,
  Modal,
  Panel,
  Pill,
  Tabs,
  cx,
  type MenuItem,
} from './kit';
import { RouteLink, useApp } from './state';
import { home, relative, fmt, today, bs, type Role } from '@/services/core';
import { permitted, staffRoles, type StaffRole } from '@/services/admin';
import './shell.css';

type Nav = [string, string, LucideIcon, string?];
type Group = [string, Nav[]];
export const clientGroups: Group[] = [
  [
    'Workspace',
    [
      ['Dashboard', '/app', LayoutDashboard, 'ड्यासबोर्ड'],
      ['Studio', '/app/studio', WandSparkles, 'स्टुडियो'],
      ['Posts', '/app/posts', Files, 'पोस्टहरू'],
      ['Calendar', '/app/calendar', CalendarDays, 'पात्रो'],
      ['Analytics', '/app/analytics', ChartNoAxesColumn, 'विश्लेषण'],
    ],
  ],
  [
    'Publishing',
    [
      ['Accounts', '/app/accounts', Share2, 'सामाजिक खाता'],
      ['Media', '/app/media', Image, 'मिडिया'],
      ['Automation', '/app/automation', Zap, 'स्वचालन'],
    ],
  ],
  [
    'Account',
    [
      ['Billing', '/app/billing', WalletCards, 'बिलिङ'],
      ['Settings', '/app/settings', Settings, 'सेटिङ'],
    ],
  ],
];
const consumerGroups: Group[] = [
  [
    'Local feed',
    [
      ['Feed', '/feed', Compass, 'फिड'],
      ['Saved', '/saved', Bookmark, 'सुरक्षित'],
      ['Following', '/following', UserRoundCheck, 'फलो गर्दै'],
      ['Preferences', '/preferences', Settings, 'रुचि'],
    ],
  ],
];
const adminGroups: Group[] = [
  [
    'Platform',
    [
      ['Overview', '/admin', LayoutDashboard],
      ['Users', '/admin/users', UsersRound],
      ['Workspaces', '/admin/workspaces', Building2],
      ['Moderation', '/admin/moderation', ShieldAlert],
    ],
  ],
  [
    'Operations',
    [
      ['Social accounts', '/admin/accounts', Share2],
      ['Publishing queue', '/admin/publishing', RadioTower],
      ['Plans & billing', '/admin/plans', CreditCard],
      ['AI & templates', '/admin/ai', Bot],
    ],
  ],
  [
    'Manage',
    [
      ['Announcements', '/admin/announcements', Megaphone],
      ['Audit log', '/admin/audit', ClipboardList],
      ['Settings', '/admin/settings', Settings],
    ],
  ],
];
const roleOptions: [Role, string, LucideIcon, string][] = [
  ['BUSINESS', 'Business', Store, 'Anisha · Himalayan Threads'],
  ['CREATOR', 'Creator', WandSparkles, 'Sanjay · Wander with Sanjay'],
  ['CONSUMER', 'Local feed', Compass, 'Sita Rai · Lalitpur'],
  ['ADMIN', 'Admin panel', ShieldCheck, 'Maya Shrestha · Admin'],
];
const itemRoles = (role: Role, preview: (role: Role) => void) =>
  roleOptions.map(([r, name, icon, note]) => ({
    name,
    note,
    icon,
    active: role === r,
    run: () => preview(r),
  }));
function PersonaMenu() {
  const { role, preview } = useApp();
  return (
    <Menu
      label="Switch preview workspace"
      trigger={<LayoutGrid size={19} />}
      className="top-orb"
      header={
        <>
          <strong>Preview workspace</strong>
          <small className="block">Sample data · No live publishing</small>
        </>
      }
      items={[
        ...itemRoles(role, preview),
        { name: 'Public site', href: '/?site=1', divider: true, icon: Globe2 },
        { name: 'Design system', href: '/design-system', icon: Shapes },
      ]}
    />
  );
}
function ProfileMenu({ bottom = false }: { bottom?: boolean }) {
  const { profile, logout, role, preview, data, update, t, refresh, syncing } = useApp();
  const admin = role === 'ADMIN';
  const pref = role === 'CONSUMER';
  const items: (MenuItem | false)[] = [
    (!admin || permitted(data.ops.level, 'settings')) && {
      name: pref ? 'Preferences' : 'Settings',
      href: pref ? '/preferences' : admin ? '/admin/settings' : '/app/settings',
      icon: Settings,
    },
    { name: 'Notifications', icon: Bell, href: '/notifications' },
    {
      name: syncing ? 'Refreshing…' : 'Refresh workspace',
      note: fmt(today(), 'date') + ' · ' + bs(),
      icon: RefreshCw,
      run: () => refresh(),
    },
    {
      name: t('Switch to नेपाली', 'Switch to English'),
      icon: Languages,
      run: () =>
        update((d) => {
          d.language = d.language === 'en' ? 'ne' : 'en';
        }),
    },
    ...(data.demo
      ? itemRoles(role, preview).map((item, i) => ({ ...item, divider: i === 0, note: undefined }))
      : []),
    { name: 'View site', href: '/?site=1', icon: ExternalLink, divider: true },
    { name: 'Sign out', run: () => logout(), icon: LogOut, danger: true },
  ];
  return (
    <Menu
      label="Open profile menu"
      items={items}
      header={
        <div className="row">
          <Avatar size={36} src={profile.avatar} name={profile.name} />
          <div>
            <b>{profile.name}</b>
            <small className="block">{profile.email}</small>
          </div>
        </div>
      }
      trigger={
        <>
          <Avatar size={41} src={profile.avatar} name={profile.name} />
          <span className="top-name">
            <b>{profile.name}</b>
            <small>
              {admin ? data.ops.level.replaceAll('_', ' ') : pref ? profile.town : profile.business}
            </small>
          </span>
          <ChevronDown size={15} />
        </>
      }
      className={cx('profile-menu', bottom && 'side-profile')}
    />
  );
}
function Notifications({ close }: { close?: () => void }) {
  const { data, role, go, update } = useApp();
  const [filter, setFilter] = useState('All');
  const notices = data.notices.filter((n) => n.role === role);
  const count = notices.filter((n) => !n.read).length;
  const shown = notices.filter((n) => filter === 'All' || !n.read).slice(0, close ? 6 : 100);
  return (
    <>
      <div className="spread flex-wrap mb-3">
        <Tabs
          options={['All', 'Unread']}
          label="Filter notifications"
          value={filter}
          onChange={setFilter}
        />
        <Button
          size="sm"
          variant="ghost"
          icon={CheckCheck}
          disabled={!count}
          title={count ? 'Mark all read' : 'All notifications are read'}
          onClick={() =>
            update(
              (d) =>
                d.notices.forEach((n) => {
                  if (n.role === role) n.read = true;
                }),
              'All notifications read',
            )
          }
        >
          Mark all read
        </Button>
      </div>
      {shown.length ? (
        shown.map((n) => {
          const Icon = {
            post: CircleCheck,
            error: TriangleAlert,
            social: UserRoundCheck,
            account: KeyRound,
            news: Megaphone,
          }[n.type];
          return (
            <button
              className={cx('notice-line', !n.read && 'unread')}
              key={n.id}
              onClick={() => {
                update((d) => {
                  const note = d.notices.find((x) => x.id === n.id);
                  if (note) note.read = true;
                });
                if (n.link) {
                  close?.();
                  go(n.link);
                }
              }}
            >
              <span className="icon-tile">
                <Icon size={18} />
              </span>
              <span className="flex-1 min-w-0">
                <b>{n.title}</b>
                <span className="block text-muted">{n.body}</span>
                <small>{relative(n.time)}</small>
              </span>
              {!n.read && <i />}
            </button>
          );
        })
      ) : (
        <Empty
          title="You’re all caught up"
          icon={Bell}
          sub={filter === 'All' ? 'New updates will appear here.' : 'No unread notifications.'}
        />
      )}
      {close && (
        <div className="mt-3 text-center">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              close();
              go('/notifications');
            }}
          >
            View all notifications
          </Button>
        </div>
      )}
    </>
  );
}
export function NotificationsPage() {
  const { role } = useApp();
  return (
    <div className="max-w-3xl mx-auto">
      <Header
        title="Notifications"
        actions={
          <Button href={home(role)} icon={ArrowLeft} variant="outline">
            Back
          </Button>
        }
      />
      <Panel>
        <Notifications />
      </Panel>
    </div>
  );
}
function BellButton() {
  const { data, role } = useApp();
  const [open, set] = useState(false);
  const n = data.notices.filter((s) => s.role === role && !s.read).length;
  return (
    <>
      <button
        className="top-orb bell"
        aria-label="Notifications"
        title={`${n} unread notifications`}
        aria-expanded={open}
        onClick={() => set(true)}
      >
        <Bell size={19} />
        {n > 0 && <span>{n > 9 ? '9+' : n}</span>}
      </button>
      {open && (
        <Modal title="Notifications" className="notification-pop" onClose={() => set(false)}>
          <Notifications close={() => set(false)} />
        </Modal>
      )}
    </>
  );
}
function CommandPalette({ groups, close }: { groups: Group[]; close: () => void }) {
  const { go, role, ws, data, logout, preview } = useApp();
  const [q, setQ] = useState('');
  const [index, setIndex] = useState(0);
  const admin = role === 'ADMIN';
  const results: { group: string; name: string; url: string; icon: LucideIcon }[] = [];
  const add = (group: string, items: Nav[]) =>
    items
      .filter(
        ([name, url]) =>
          (!admin ||
            !url.startsWith('/admin/') ||
            permitted(
              data.ops.level,
              url.split('/')[2].split('?')[0],
              group === 'Actions' && name === 'Send announcement',
            )) &&
          (name + ' ' + url).toLowerCase().includes(q.toLowerCase().trim()),
      )
      .forEach(([name, url, icon]) => results.push({ group, name, url, icon }));
  add('Pages', [...groups.flatMap((g) => g[1]), ['Notifications', '/notifications', Bell]]);
  const actions: Nav[] = admin
    ? [
        ['Find user', '/admin/users', Search],
        ['Review moderation queue', '/admin/moderation', ShieldAlert],
        ['Failed publishing jobs', '/admin/publishing', RadioTower],
        ['Send announcement', '/admin/announcements', Send],
      ]
    : role === 'CONSUMER'
      ? [['Tune feed', '/preferences', Settings]]
      : [
          ['New post', '/app/studio', Plus],
          ['Open calendar', '/app/calendar', CalendarDays],
          ['Open accounts', '/app/accounts', Share2],
          ['Go to billing', '/app/billing', CreditCard],
        ];
  add('Actions', [...actions, ['Sign out', 'logout', LogOut]]);
  if (admin && q) {
    add(
      'Users',
      data.ops.users.map((u) => [u.name + ' · ' + u.email, '/admin/users/' + u.id, UserRound]),
    );
    add(
      'Workspaces',
      data.ops.users
        .filter((u) => u.posts > 0)
        .map((u) => [u.business, '/admin/workspaces/' + u.id, Store]),
    );
    add(
      'Publishing',
      data.ops.jobs.map((j) => [j.id + ' · ' + j.caption, '/admin/publishing?post=' + j.id, Newspaper]),
    );
  } else if (!admin && role !== 'CONSUMER')
    add(
      'Recent',
      ws.posts.slice(0, 5).map((p) => [p.title, '/app/posts?post=' + p.id, Files]),
    );
  if (data.demo)
    add('Preview workspaces', [
      ...roleOptions.filter(([r]) => r !== role).map(([r, n, Icon]): Nav => [n, 'preview:' + r, Icon]),
      ['Public site', '/?site=1', Globe2],
      ['Design system', '/design-system', Shapes],
    ]);
  function pick(i: number) {
    const item = results[i];
    if (!item) return;
    close();
    if (item.url === 'logout') logout();
    else if (item.url.startsWith('preview:')) preview(item.url.slice(8) as Role);
    else go(item.url);
  }
  useEffect(() => {
    document.getElementById('result-' + index)?.scrollIntoView({ block: 'nearest' });
  }, [index]);
  return (
    <Modal title="Search or jump to…" className="command-modal" onClose={close}>
      <div
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            pick(index);
          }
          if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault();
            setIndex(
              (i) => (i + (e.key === 'ArrowUp' ? -1 : 1) + results.length) % (results.length || 1),
            );
          }
        }}
      >
        <div className="search-box">
          <Search size={19} />
          <input
            data-initial
            aria-label="Search pages and actions"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-options"
            aria-activedescendant={'result-' + index}
            type="search"
            placeholder={admin ? 'Search users, workspaces or post ID' : 'Search pages, actions, posts…'}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIndex(0);
            }}
          />
        </div>
        <div className="palette-results" id="palette-options" role="listbox">
          {results.length ? (
            results.map((v, i) => (
              <div key={i}>
                {v.group !== results[i - 1]?.group && <div className="eyebrow">{v.group}</div>}
                <button
                  type="button"
                  role="option"
                  id={'result-' + i}
                  aria-selected={index === i}
                  onMouseMove={() => setIndex(i)}
                  onClick={() => pick(i)}
                >
                  <v.icon size={17} />
                  <span className="clip">{v.name}</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            ))
          ) : (
            <Empty title="No matches" icon={Search} />
          )}
        </div>
      </div>
    </Modal>
  );
}
function SidebarPlan() {
  const { plan, ws, t } = useApp();
  return (
    <div className="side-plan">
      <div className="row">
        <Crown size={19} />
        <h3>
          {plan.name} {t('plan', 'योजना')}
        </h3>
      </div>
      <Meter value={ws.used} limit={plan.posts} label="Posts" reverse />
      <Meter value={ws.reels} limit={plan.reels} label="Reels" reverse />
      <RouteLink href="/app/billing">
        {t(plan.id === 'PREMIUM' ? 'Manage plan' : 'Upgrade plan')}
        <ArrowUpRight size={16} />
      </RouteLink>
    </div>
  );
}
export function Shell({ children }: { children: ReactNode }) {
  const { data, role, path, ws, profile, t, go, update, logout } = useApp();
  const admin = role === 'ADMIN',
    shop = role === 'CONSUMER';
  const groups = admin
    ? adminGroups
        .map(([g, items]): Group => [
          g,
          items.filter((n) => permitted(data.ops.level, n[1].split('/')[2] || 'overview')),
        ])
        .filter((g) => g[1].length)
    : shop
      ? consumerGroups
      : clientGroups;
  const nav = groups.flatMap((g) => g[1]);
  const active = (url: string) =>
    path === url ||
    (url === '/admin/plans' && path === '/admin/subscriptions') ||
    (url.split('/').length > 2 && path.startsWith(url + '/'));
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('redflie-compact') === 'yes';
    } catch {
      return false;
    }
  });
  const [palette, setPalette] = useState(false);
  const [mobile, setMobile] = useState(false);
  const focusRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('[role=dialog]') &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as Element)?.tagName)
      ) {
        e.preventDefault();
        setPalette(true);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  useEffect(() => {
    const h = () => {
      setMobile(false);
      setPalette(false);
    };
    window.addEventListener('popstate', h);
    return () => window.removeEventListener('popstate', h);
  }, []);
  const smallNav: Nav[] = shop
    ? consumerGroups[0][1].map((v) => (v[0] === 'Preferences' ? ['Profile', v[1], CircleUserRound] : v))
    : [
        ['Home', '/app', LayoutDashboard],
        ['Calendar', '/app/calendar', CalendarDays],
        ['Studio', '/app/studio', Plus],
        ['Posts', '/app/posts', Files],
        ['More', 'more', Ellipsis],
      ];
  function navItem([name, url, Icon, ne]: Nav, inside = false) {
    const on = active(url);
    const count =
      name === 'Posts'
        ? ws.posts.length
        : name === 'Moderation'
          ? data.ops.reports.filter((r) => r.status === 'Open').length
          : name === 'Publishing queue'
            ? data.ops.jobs.filter((j) => j.status === 'Failed').length
            : 0;
    return (
      <a
        key={url}
        className="nav-link"
        title={t(name, ne)}
        href={url}
        aria-label={t(name, ne)}
        aria-current={on ? 'page' : undefined}
        onClick={() => {
          if (inside) setMobile(false);
        }}
      >
        <Icon size={20} fill={on && Icon === LayoutDashboard ? 'currentColor' : 'none'} />
        <span>{t(name, ne)}</span>
        {!!count && <b>{count}</b>}
      </a>
    );
  }
  function toggle() {
    try {
      localStorage.setItem('redflie-compact', collapsed ? 'no' : 'yes');
    } catch {}
    setCollapsed(!collapsed);
  }
  function levels(l: StaffRole) {
    update((d) => {
      d.ops.level = l;
    });
    go(l === 'MODERATOR' ? '/admin/moderation' : '/admin');
  }
  return (
    <div className={cx('desk-page', admin && 'admin-page', shop && 'shop-page')}>
      <div className={cx('desk', collapsed && 'collapsed')}>
        <aside className="sidebar">
          <div className="side-brand">
            <Brand href={home(role)} compact={collapsed} />
            <IconButton
              label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              icon={collapsed ? PanelLeftOpen : PanelLeftClose}
              size={17}
              onClick={toggle}
            />
          </div>
          <nav aria-label="Main navigation">
            {groups.map(([title, items]) => (
              <div key={title} className="nav-group">
                <div className="side-label">
                  {t(
                    title,
                    (
                      { Workspace: 'कार्यक्षेत्र', Publishing: 'प्रकाशन', Account: 'खाता' } as Record<
                        string,
                        string
                      >
                    )[title],
                  )}
                </div>
                {items.map((n) => navItem(n))}
              </div>
            ))}
          </nav>
          <div className="side-bottom">
            {shop || admin ? (
              <>
                {admin ? (
                  <RouteLink className="nav-link" href="/?site=1">
                    <ExternalLink size={19} />
                    <span>View site</span>
                  </RouteLink>
                ) : (
                  <button className="nav-link" onClick={() => logout()}>
                    <LogOut size={18} />
                    <span>Sign out</span>
                  </button>
                )}
                <ProfileMenu bottom />
              </>
            ) : (
              <SidebarPlan />
            )}
          </div>
        </aside>
        <div className="desk-main">
          <header className="topbar">
            <div className="mobile-brand">
              {admin && <IconButton icon={Bars} label="Open menu" onClick={() => setMobile(true)} />}
              <Brand href={home(role)} />
            </div>
            {shop ? (
              <Button
                className="place"
                variant="white"
                icon={MapPin}
                href="/preferences"
                end={ChevronDown}
              >
                {profile.town || 'Choose town'}
              </Button>
            ) : (
              <button
                ref={focusRef}
                aria-label="Search or jump to"
                aria-keyshortcuts="Control+k Meta+k"
                className="search-trigger"
                onClick={() => setPalette(true)}
              >
                <Search size={19} />
                <span>
                  {admin ? 'Search users, workspaces, posts…' : t('Search or jump to…', 'खोज्नुहोस्…')}
                </span>
                <kbd>
                  <Command size={12} /> K
                </kbd>
              </button>
            )}
            {!shop && !admin && path !== '/app' && (
              <nav aria-label="Breadcrumb" className="crumb">
                <RouteLink href="/app">{t('Workspace', 'कार्यक्षेत्र')}</RouteLink>
                <ChevronRight size={13} />
                <span>{t(nav.find((n) => active(n[1]))?.[0] || 'Notifications')}</span>
              </nav>
            )}
            <div className="top-right">
              {admin && (
                <>
                  <span className="env-pill">
                    <Pill tone="warn" dot>
                      {process.env.NEXT_PUBLIC_ENVIRONMENT === 'Production' ? 'Production' : 'Staging'}
                    </Pill>
                  </span>
                  <Menu
                    className="role-choice"
                    label="Preview admin role"
                    trigger={
                      <>
                        <ShieldCheck size={15} />
                        {data.ops.level.replaceAll('_', ' ').toLowerCase()} <ChevronDown size={13} />
                      </>
                    }
                    items={staffRoles.map((l) => ({
                      name: l.replaceAll('_', ' '),
                      run: () => levels(l),
                      active: l === data.ops.level,
                    }))}
                  />
                </>
              )}
              {!shop &&
                !admin &&
                !['/app', '/app/calendar', '/app/posts'].includes(path) &&
                !path.startsWith('/app/studio') && (
                  <Button icon={Plus} href="/app/studio" className="top-new">
                    {t('New post', 'नयाँ पोस्ट')}
                  </Button>
                )}
              {data.demo && <PersonaMenu />}
              <BellButton />
              <ProfileMenu />
            </div>
          </header>
          <main id="main-scroll" className="main-scroll">
            <div
              id="content"
              tabIndex={-1}
              className={cx('page-content enter', path === '/app' && 'dashboard-content')}
              key={path}
            >
              {children}
            </div>
          </main>
        </div>
        {!admin && (
          <nav className="bottom-tabs" aria-label="Mobile navigation">
            {smallNav.map(([title, url, Icon]) =>
              url === 'more' ? (
                <button key={url} aria-expanded={mobile} onClick={() => setMobile(true)}>
                  <span>
                    <Icon size={21} />
                  </span>
                  {t(title)}
                </button>
              ) : (
                <a
                  key={url}
                  href={url}
                  className={title === 'Studio' ? 'mobile-new' : ''}
                  aria-current={active(url) ? 'page' : undefined}
                >
                  <span>
                    <Icon size={title === 'Studio' ? 25 : 21} />
                  </span>
                  {t(title)}
                </a>
              ),
            )}
          </nav>
        )}
        {mobile && (
          <Modal title={admin ? 'Admin menu' : 'More'} onClose={() => setMobile(false)}>
            <div className="sheet-nav">
              <button
                className="nav-link"
                onClick={() => {
                  setMobile(false);
                  setPalette(true);
                }}
              >
                <Search size={19} />
                Search or jump to…
              </button>
              {admin && (
                <div className="actions py-2">
                  {staffRoles.map((r) => (
                    <button
                      className="chip"
                      aria-pressed={data.ops.level === r}
                      onClick={() => {
                        levels(r);
                        setMobile(false);
                      }}
                      key={r}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}
              {nav
                .filter((n) => admin || !smallNav.some((g) => g[1] === n[1]))
                .map((n) => navItem(n, true))}
              {navItem(['Notifications', '/notifications', BellDot], true)}
              {admin && navItem(['View site', '/?site=1', Globe2], true)}
              <button
                className="nav-link danger-text"
                onClick={() => {
                  setMobile(false);
                  logout();
                }}
              >
                <LogOut size={20} />
                Sign out
              </button>
            </div>
          </Modal>
        )}
        {palette && <CommandPalette groups={groups} close={() => setPalette(false)} />}
      </div>
    </div>
  );
}
