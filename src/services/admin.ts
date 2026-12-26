import {
  ago,
  at,
  categories,
  examples,
  face,
  festivals,
  generate,
  img,
  plans,
  scene,
  towns,
  uid,
  type Plan,
  type Profile,
  type Role,
  type Workspace,
} from './core';

// Fixture-only admin data. No client account secrets or real staff records.
export const staffRoles = ['SUPER_ADMIN', 'OPERATIONS', 'BILLING', 'MODERATOR', 'ANALYST'] as const;
export type StaffRole = (typeof staffRoles)[number];
export const access: Record<StaffRole, string[]> = {
  SUPER_ADMIN: ['*'],
  OPERATIONS: [
    'overview',
    'users',
    'workspaces',
    'moderation',
    'accounts',
    'publishing',
    'announcements',
  ],
  BILLING: ['overview', 'plans', 'subscriptions'],
  MODERATOR: ['moderation'],
  ANALYST: ['*'],
};
export const permitted = (level: StaffRole, section: string, write = false) =>
  !(level === 'ANALYST' && write) && (access[level].includes('*') || access[level].includes(section));
export type AdminUser = {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: Role;
  business: string;
  town: string;
  category: string;
  plan: string;
  status: string;
  posts: number;
  used: number;
  credits: number;
  joined: string;
  last: string;
  automation: string;
  sub: string;
  start: string;
  end: string;
};
export type Report = {
  id: string;
  user: string;
  post: string;
  caption: string;
  image: string;
  reason: string;
  priority: string;
  count: number;
  at: string;
  status: string;
  visibility: string;
};
export type Connection = {
  id: string;
  user: string;
  platform: string;
  name: string;
  handle: string;
  active: boolean;
  expiry: string;
  refreshed: string;
  error: string;
};
export type Job = {
  id: string;
  user: string;
  account: string;
  status: string;
  at: string;
  caption: string;
  error: string;
  detail: string;
  attempts: number;
  next: string;
  history: string[];
};
export type Staff = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  status: string;
  last: string;
};
export type Announcement = {
  id: string;
  title: string;
  body: string;
  audience: string;
  detail: string;
  status: string;
  sent: string;
  count: number;
  lang: string;
};
export type Template = {
  id: string;
  name: string;
  en: string;
  ne: string;
  headline: string;
  headlineNe: string;
  active: boolean;
};
export type Audit = {
  id: string;
  at: string;
  actor: string;
  action: string;
  entity: string;
  reason: string;
  before: string;
  after: string;
  ip: string;
};
export type Catalog = { id: string; type: string; name: string; date: string; ne: string };
export type Generation = {
  id: string;
  user: string;
  brief: string;
  lang: 'ne' | 'en';
  variant: string;
  occasion: string;
  at: string;
};
export type AdminData = {
  level: StaffRole;
  users: AdminUser[];
  reports: Report[];
  accounts: Connection[];
  jobs: Job[];
  staff: Staff[];
  plans: Plan[];
  templates: Template[];
  announcements: Announcement[];
  audit: Audit[];
  keywords: string[];
  catalog: Catalog[];
  flags: Record<string, boolean>;
  generations: Generation[];
};
export function record(
  ops: AdminData,
  action: string,
  entity: string,
  reason: string,
  before: unknown = '',
  after: unknown = '',
) {
  const show = (o: unknown) => (typeof o === 'string' ? o : JSON.stringify(o, null, 2));
  ops.audit.unshift({
    id: uid(),
    at: ago(0),
    actor: 'Maya Shrestha',
    action,
    entity,
    reason,
    before: show(before),
    after: show(after),
    ip: '127.0.0.1',
  });
}
export const adminCreative = (g: Generation, u: AdminUser) =>
  generate(g.brief, g.lang, g.variant === 'A' ? 0 : 1, u.business);
export const owner = (ops: AdminData, id: string) => ops.users.find((u) => u.id === id) ?? ops.users[0];
export const businesses = (ops: AdminData) =>
  ops.users.filter((u) => u.role === 'BUSINESS' || u.role === 'CREATOR');
export const mrr = (ops: AdminData) =>
  businesses(ops)
    .filter((u) => u.sub === 'Active')
    .reduce((t, u) => t + (ops.plans.find((p) => p.id === u.plan)?.price || 0), 0);
export const roleSummary: Record<StaffRole, string> = {
  SUPER_ADMIN: 'All modules and staff access',
  OPERATIONS: 'Users, workspaces, moderation, accounts, publishing and announcements',
  BILLING: 'Plans, subscriptions and posting credits',
  MODERATOR: 'Moderation queue only',
  ANALYST: 'Read-only access and exports',
};
export function seedAdmin(profiles: Profile[], w: Workspace): AdminData {
  const extras = [
    ['Pratik Thapa', 'Patan Mo:Mo', 'Food'],
    ['Nisha Pradhan', 'Courtyard Coffee', 'Food'],
    ['Manish Maharjan', 'Clay Studio', 'Handicrafts'],
    ['Anjali Basnet', 'Valley Institute', 'Education'],
    ['Ritesh Karki', 'Summit Treks', 'Travel'],
    ['Kamala Rai', 'Kamala Styles', 'Beauty'],
    ['Samir Bista', 'The Chiya Room', 'Food'],
    ['Bina Shrestha', 'Lalit Knits', 'Clothing'],
    ['Tenzing Lama', 'Hill Trails', 'Travel'],
    ['Sumina Malla', 'Nyano Home', 'Home'],
    ['Anup Sherpa', 'Lakeside Films', 'Photography'],
    ['Ashna Singh', 'Kirtipur Reads', 'Education'],
  ];
  const users: AdminUser[] = [
    ...profiles,
    ...extras.map(([name, business, category], i) => ({
      name,
      business,
      category,
      id: 'u' + (i + 4),
      town: towns[[1, 1, 2, 0, 3, 1, 0, 1, 3, 2, 3, 0][i]],
      email: name.split(' ')[0].toLowerCase() + '@example.com',
      avatar: [scene(0), scene(2), scene(3), '', scene(1)][i] || '',
    })),
  ].map((p, i) => {
    const role: Role =
      i === 1
        ? 'ADMIN'
        : i === 2 || i === 10 || i === 15
          ? 'CONSUMER'
          : [3, 8, 9, 12, 14].includes(i)
            ? 'CREATOR'
            : 'BUSINESS';
    const workspace = ['CREATOR', 'BUSINESS'].includes(role);
    const plan = plans[[2, 0, 0, 2, 1, 3, 2, 1, 0, 1, 0, 2, 0, 1, 3, 0][i]];
    return {
      id: p.id,
      name: p.name,
      email: p.email,
      avatar: p.avatar,
      role,
      business: p.business,
      town: p.town,
      category: p.category,
      plan: workspace ? plan.id : '-',
      status: i === 13 ? 'Suspended' : 'Active',
      posts: workspace ? (i === 0 ? w.posts.length : 4 + ((i * 9) % 49)) : 0,
      used: workspace ? (i === 0 ? w.used : Math.min(plan.posts, i)) : 0,
      credits: 0,
      joined: at(-Math.floor(0.06 * (16 - i) ** 3) - 1),
      last: ago(i * 47 + 3),
      automation: i % 2 ? 'Approval' : 'Manual',
      sub: !workspace ? '-' : i === 7 ? 'Past due' : i === 6 ? 'Trial' : 'Active',
      start: at(-i - 7),
      end: at(23 - i),
    };
  });
  const accounts: Connection[] = users
    .filter((u) => u.posts > 0 && u.id !== 'u14')
    .flatMap((u, i) =>
      (i % 2 === 0 ? ['Instagram', 'Facebook'] : ['Instagram']).map((platform, j) => ({
        id: 'c' + i + j,
        user: u.id,
        platform,
        name: u.business,
        handle: u.business.replace(/[^a-z]/gi, '').toLowerCase(),
        active: i !== 7,
        expiry: at(i === 3 ? -1 : i === 2 ? 4 : 30 + i),
        refreshed: at(-3 - i),
        error: i === 3 ? 'Token expired' : '',
      })),
    );
  const jobs: Job[] = Array.from({ length: 42 }, (_, i) => {
    const a = accounts[[4, 5, 7][i] ?? (i + 1) % accounts.length];
    const error = ['TOKEN_EXPIRED', 'MEDIA_TIMEOUT', 'RATE_LIMIT'][i] || '';
    const caption =
      [
        'Admission open for autumn batch',
        'Wheel throwing workshops this weekend',
        'Our morning coffee ritual',
        'Handmade for the valley',
      ][i] || examples[i % 9];
    return {
      id: 'RF-' + (2891 - i),
      user: a.user,
      account: a.id,
      status:
        i < 3
          ? 'Failed'
          : i < 7
            ? 'Queued'
            : i === 7
              ? 'Publishing'
              : i < 10
                ? 'Outbox events'
                : 'Published',
      at: i < 15 ? ago(i * 2 + 3) : at(-Math.floor((i - 14) * 1.4)),
      caption,
      error,
      detail:
        [
          'Meta permission expired. The owner needs to reconnect this account.',
          'The hosted image did not respond within the provider time limit.',
          'The provider asked us to wait before retrying.',
        ][i] || '',
      attempts: error ? i + 1 : i < 7 ? 0 : 1,
      next: i >= 3 && i < 7 ? ago(-i * 10) : '',
      history: [
        error
          ? 'Delivery failed: ' + error
          : i >= 3 && i < 7
            ? 'Waiting for delivery'
            : 'Event recorded',
      ],
    };
  });
  const reports: Report[] = [
    [
      'u4',
      'local0',
      'Potential spam',
      'Weekend momo special! Two plates for the price of one.',
      scene(0),
    ],
    [
      'u6',
      'local3',
      'Misleading offer',
      'New pottery classes open for registration in Bhaktapur.',
      scene(3),
    ],
    ['u0', w.posts[1].id, 'Other', w.posts[1].caption, img(1)],
    ['u5', 'local2', 'Potential spam', 'Coffee and a butter croissant for two.', scene(2)],
  ].map(([user, post, reason, caption, image], i) => ({
    id: 'R-' + (44 - i),
    user,
    post,
    reason,
    caption,
    image,
    priority: ['High', 'Medium', 'Normal', 'Normal'][i],
    count: 5 - i,
    at: ago(25 + i * 210),
    status: i < 3 ? 'Open' : 'Dismissed',
    visibility: 'Visible',
  }));
  const templates: Template[] = ['Dashain', 'Tihar', 'Teej', 'Admission', 'Opening', 'General'].map(
    (name, i) => ({
      id: 't' + i,
      name,
      en: name + ' special',
      ne: ['दशैं विशेष', 'तिहार विशेष', 'तीज विशेष', 'भर्ना खुल्यो', 'शुभारम्भ', 'विशेष'][i],
      headline: [
        'Celebrate together',
        'Light up the valley',
        'A new shade of red',
        'Learn something new',
        'Come say hello',
        'Just for you',
      ][i],
      headlineNe: ['सँगै मनाऔं', 'उज्यालो पर्व', 'रातो रङ', 'नयाँ कुरा सिकौं', 'स्वागत छ', 'तपाईंको लागि'][i],
      active: true,
    }),
  );
  return {
    users,
    accounts,
    jobs,
    reports,
    templates,
    plans: structuredClone(plans),
    level: 'SUPER_ADMIN',
    keywords: ['fake giveaway'],
    generations: examples.map((brief, i) => ({
      id: 'g' + i,
      user: i % 2 ? 'u3' : 'u0',
      brief,
      lang: i % 3 ? 'en' : 'ne',
      variant: i % 2 ? 'B' : 'A',
      occasion: i === 0 ? 'Dashain' : i === 2 ? 'Tihar' : 'General',
      at: ago(i * 132 + 5),
    })),
    staff: [
      {
        id: 's1',
        name: 'Maya Shrestha',
        email: profiles[1].email,
        role: 'SUPER_ADMIN',
        status: 'Active',
        last: ago(0),
      },
      {
        id: 's2',
        name: 'Priya Basnet',
        email: 'priya@example.com',
        role: 'MODERATOR',
        status: 'Active',
        last: ago(37),
      },
      {
        id: 's3',
        name: 'Pawan Ray',
        email: 'pawan@example.com',
        role: 'BILLING',
        status: 'Active',
        last: ago(121),
      },
    ],
    announcements: [
      {
        id: 'n1',
        title: 'Plan ahead for Dashain',
        body: 'Find festival ideas in your Studio and mark important dates in Calendar.',
        audience: 'Everyone',
        detail: '',
        status: 'Sent',
        sent: at(-4),
        count: users.length,
        lang: 'en',
      },
    ],
    audit: [
      {
        id: 'log1',
        at: ago(80),
        actor: 'Maya Shrestha',
        action: 'Updated plan',
        entity: 'u0',
        reason: 'Requested by owner',
        before: 'Basic',
        after: 'Standard',
        ip: '127.0.0.1',
      },
    ],
    flags: {
      'Maintenance mode': false,
      'Local discovery': true,
      'Studio preview': true,
      'Automation beta': true,
    },
    catalog: [
      ...categories.map((name) => ({ id: uid(), type: 'Categories', name, date: '', ne: '' })),
      ...towns.map((name) => ({ id: uid(), type: 'Towns', name, date: '', ne: '' })),
      ...festivals.map((f) => ({ ...f, id: uid(), type: 'Festival calendar' })),
    ],
  };
}
export const adminProfile: Profile = {
  id: 'u1',
  name: 'Maya Shrestha',
  email: 'maya@example.com',
  business: 'Redflie',
  avatar: face(1),
  town: 'Kathmandu',
  category: 'Services',
  phone: '',
  created: '2025-01-01',
  language: 'en',
  handles: {},
};
