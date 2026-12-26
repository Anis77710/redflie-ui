import { fromInstant } from '@prabish01/nepali-date';

export type Language = 'en' | 'ne';
export type Role = 'BUSINESS' | 'CREATOR' | 'CONSUMER' | 'ADMIN' | 'NEW' | 'GUEST';
export type Platform = 'Instagram' | 'Facebook';
export type Stage = 'PUBLISHED' | 'SCHEDULED' | 'DRAFT' | 'FAILED' | 'PARTIALLY_PUBLISHED' | 'CANCELLED';
export type Plan = {
  id: string;
  name: string;
  price: number;
  posts: number;
  reels: number;
  accounts: number;
  audience: string;
  enabled: boolean;
  order: number;
};
export const plans: Plan[] = [
  {
    id: 'FREE',
    name: 'Free',
    price: 0,
    posts: 1,
    reels: 0,
    accounts: 1,
    audience: 'For your first post',
    enabled: true,
    order: 0,
  },
  {
    id: 'BASIC',
    name: 'Basic',
    price: 1999,
    posts: 12,
    reels: 0,
    accounts: 2,
    audience: 'For independent creators',
    enabled: true,
    order: 1,
  },
  {
    id: 'STANDARD',
    name: 'Standard',
    price: 5999,
    posts: 20,
    reels: 4,
    accounts: 4,
    audience: 'For growing businesses',
    enabled: true,
    order: 2,
  },
  {
    id: 'PREMIUM',
    name: 'Premium',
    price: 14999,
    posts: 30,
    reels: 8,
    accounts: 8,
    audience: 'For busy teams',
    enabled: true,
    order: 3,
  },
];
export const categories = [
  'Clothing',
  'Food',
  'Travel',
  'Handicrafts',
  'Education',
  'Beauty',
  'Wellness',
  'Photography',
  'Home',
  'Services',
  'Lifestyle',
  'Technology',
];
export const towns = [
  'Kathmandu',
  'Lalitpur',
  'Bhaktapur',
  'Pokhara',
  'Chitwan',
  'Biratnagar',
  'Butwal',
  'Dharan',
];
export const roadmap = ['TikTok', 'Threads', 'X', 'LinkedIn', 'YouTube', 'Pinterest'];
export const platforms: Platform[] = ['Instagram', 'Facebook'];
export const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const languages = [
  { id: 'ne', label: 'नेपाली' },
  { id: 'en', label: 'English' },
];
export const festivals = [
  ['2026-03-02', 'Holi', 'होली'],
  ['2026-04-14', 'Nepali New Year', 'नव वर्ष'],
  ['2026-05-01', 'Buddha Jayanti', 'बुद्ध जयन्ती'],
  ['2026-08-28', 'Janai Purnima', 'जनै पूर्णिमा'],
  ['2026-09-14', 'Teej', 'तीज'],
  ['2026-10-11', 'Ghatasthapana', 'घटस्थापना'],
  ['2026-10-17', 'Fulpati', 'फूलपाती'],
  ['2026-10-21', 'Dashain', 'दशैं'],
  ['2026-11-08', 'Tihar', 'तिहार'],
  ['2026-11-11', 'Bhai Tika', 'भाइटीका'],
  ['2026-12-25', 'Christmas', 'क्रिसमस'],
  ['2026-12-30', 'Tamu Lhosar', 'तमु ल्होसार'],
  ['2027-01-15', 'Maghe Sankranti', 'माघे संक्रान्ति'],
  ['2027-03-21', 'Holi', 'होली'],
  ['2027-04-14', 'Nepali New Year', 'नव वर्ष'],
  ['2027-09-03', 'Teej', 'तीज'],
  ['2027-10-09', 'Dashain', 'दशैं'],
  ['2027-10-29', 'Tihar', 'तिहार'],
  ['2027-10-31', 'Bhai Tika', 'भाइटीका'],
  ['2027-12-25', 'Christmas', 'क्रिसमस'],
].map(([date, name, ne]) => ({ date, name, ne }));
export const home = (role: Role) =>
  role === 'ADMIN'
    ? '/admin'
    : role === 'CONSUMER'
      ? '/feed'
      : role === 'GUEST'
        ? '/'
        : role === 'NEW'
          ? '/onboarding'
          : '/app';
export const label = (v: string) =>
  v
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/^./, (s) => s.toUpperCase());
export const money = (n: number, lang: Language = 'en') =>
  `${lang === 'ne' ? 'रु.' : 'Rs.'} ${n.toLocaleString(lang === 'ne' ? 'ne-NP' : 'en-IN')}`;
export const uid = () =>
  Array.from(globalThis.crypto.getRandomValues(new Uint8Array(8)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
export const zone = 'Asia/Kathmandu';
export const DAY = 86400000;
export const beforeDate = (value: string, days: number) =>
  new Date(value).getTime() < Date.now() + days * DAY;
export const daysUntil = (value: string) => Math.ceil((new Date(value).getTime() - Date.now()) / DAY);
export const tooSoon = (iso: string) => !iso || new Date(iso).getTime() < Date.now() + 300000;
export function local(date: Date | string | number = Date.now()) {
  return new Date(new Date(date).getTime() + 345 * 60000).toISOString().slice(0, 16);
}
export const today = (offset = 0) => local(Date.now() + offset * DAY).slice(0, 10);
export function instant(value: string) {
  const v = value.length === 10 ? value + 'T00:00' : value.slice(0, 16);
  const result = new Date(`${v}:00+05:45`);
  return Number.isNaN(+result) ? '' : result.toISOString();
}
export const at = (n = 0, time = '10:00') => instant(`${today(n)}T${time}`);
export const ago = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString();
export function fmt(
  value: string | number | Date,
  style: 'date' | 'short' | 'long' | 'time' | 'month' | 'full' | 'day' | 'year' = 'date',
) {
  const d = new Date(typeof value === 'string' && value.length === 10 ? instant(value) : value);
  if (isNaN(+d)) return '-';
  const opts: Record<string, Intl.DateTimeFormatOptions> = {
    date: { month: 'short', day: 'numeric', year: 'numeric' },
    short: { month: 'short', day: 'numeric' },
    long: { weekday: 'long', day: 'numeric', month: 'long' },
    time: { hour: 'numeric', minute: '2-digit', hour12: true },
    month: { month: 'long', year: 'numeric' },
    full: { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' },
    day: { weekday: 'short' },
    year: { year: 'numeric' },
  };
  return new Intl.DateTimeFormat('en-US', { timeZone: zone, ...opts[style] }).format(d);
}
export function bs(value: string = today()) {
  try {
    return fromInstant(new Date(value.length === 10 ? instant(value) : value)).format('D MMMM YYYY', {
      locale: 'ne',
    });
  } catch {
    return '';
  }
}
export const when = (value: string) => `${fmt(value, 'short')} · ${fmt(value, 'time')}`;
export function relative(value: string) {
  const delta = (+new Date(value) - Date.now()) / 60000;
  const n = Math.abs(delta);
  if (n < 1) return 'Just now';
  const text =
    n < 60 ? `${Math.floor(n)}m` : n < 1440 ? `${Math.floor(n / 60)}h` : `${Math.floor(n / 1440)}d`;
  return delta < 0 ? `${text} ago` : `In ${text}`;
}
export const validUrl = (s: string) => {
  try {
    const u = new URL(s);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password;
  } catch {
    return false;
  }
};
export const img = (i: number) => `/art/textiles${i}.webp`;
export const face = (i: number) => `/art/people${i}.webp`;
export const scene = (i: number) => `/art/local${i}.webp`;
export type Profile = {
  id: string;
  name: string;
  email: string;
  avatar: string;
  created: string;
  business: string;
  town: string;
  category: string;
  language: Language;
  phone: string;
  handles: Record<string, string>;
};
export type Account = {
  id: string;
  platform: Platform;
  externalId: string;
  name: string;
  handle: string;
  avatar: string;
  active: boolean;
  expiry: string;
  method: 'Meta' | 'Manual';
  refreshed?: string;
};
export type MediaItem = {
  id: string;
  url: string;
  name: string;
  type: string;
  width?: number;
  height?: number;
  kb?: number;
  at: string;
};
export type Creative = {
  eyebrow: string;
  headline: string;
  value: string;
  unit: string;
  caption: string;
  inv: boolean;
};
export type Post = {
  id: string;
  title: string;
  brief: string;
  caption: string;
  created: string;
  scheduled?: string;
  published?: string;
  status: Stage;
  targets: string[];
  media: string[];
  creative?: Creative;
  language: Language;
  error?: string;
};
export type Automation = {
  mode: 'Manual' | 'Approval' | 'Autopilot';
  frequency: number;
  days: string[];
  start: string;
  end: string;
  paused: boolean;
};
export type Workspace = {
  profile: Profile;
  plan: string;
  used: number;
  reels: number;
  period: string;
  accounts: Account[];
  posts: Post[];
  media: MediaItem[];
  automation: Automation;
  hiddenTips: boolean;
  hiddenFestival: boolean;
};
export type Shopper = {
  profile: Profile;
  interests: string[];
  channel: string;
  following: string[];
  saved: string[];
};
export type Notice = {
  id: string;
  role: Role;
  type: 'post' | 'error' | 'social' | 'account' | 'news';
  title: string;
  body: string;
  time: string;
  read: boolean;
  link?: string;
};
export function notice(
  role: Role,
  title: string,
  body: string,
  link?: string,
  type: Notice['type'] = 'news',
): Notice {
  return { id: uid(), role, type, title, body, time: ago(0), link, read: false };
}
export const editable = (p: Post) => ['DRAFT', 'CANCELLED'].includes(p.status);
export const problem = (p: Post) => ['FAILED', 'PARTIALLY_PUBLISHED'].includes(p.status);
export const postTime = (p: Post) => p.published || p.scheduled || p.created;
export const postDay = (p: Post) => local(postTime(p)).slice(0, 10);
export const expired = (a: Account) => !!a.expiry && +new Date(a.expiry) < Date.now();
export const canUse = (a: Account) => a.active && !expired(a);
export const offer = 'Dashain offer: 20% off all handwoven sarees. Starting Rs. 2,500. Call 9800000000.';
export const templates: Record<string, string> = {
  dashain: offer,
  tihar: 'Tihar collection coming soon. Save the date.',
  teej: 'Celebrate Teej with our new red saree collection.',
  offer: 'Special offer: ',
  event: 'Join us for our next event: ',
  arrival: 'New arrival: ',
  announcement: 'An announcement for our community: ',
};
export function starterFor(key: string, role: Role) {
  const event = festivals.find((f) => f.name.toLowerCase() === key.toLowerCase());
  if (event && role === 'CREATOR')
    return `${event.name} photo walk in Bhaktapur. Join me at Durbar Square at 4 pm.`;
  if (Object.hasOwn(templates, key)) return templates[key];
  return event ? `${event.name} special: ` : '';
}
export const nepaliDigits = (s: string) => s.replace(/[0-9]/g, (d) => '०१२३४५६७८९'[+d]);
export function generate(brief: string, lang: Language, version: number, business: string): Creative {
  const ne = lang === 'ne',
    flip = !!(version % 2),
    raw = brief.trim() || offer;
  const occasion = /dashain|दशै/i.test(raw)
    ? ['Dashain', 'दशैं']
    : /tihar|तिहार/i.test(raw)
      ? ['Tihar', 'तिहार']
      : /teej|तीज/i.test(raw)
        ? ['Teej', 'तीज']
        : /event/i.test(raw)
          ? ['Join us', 'निम्तो']
          : ['New today', 'आजको विशेष'];
  const off = raw.match(/([\d०-९]+)\s*%/)?.[1],
    phone = raw.match(/(?:9[78]\d{8}|९[७८][०-९]{8})/)?.[0],
    price = raw.match(/(?:rs\.?|रु\.?|npr)\s*([\d०-९,]+)/i)?.[1];
  const first = raw.split(/[!।\n:]/)[0].slice(0, 48);
  const saree = /saree|sari|साडी/i.test(raw);
  const walk = /photo walk/i.test(raw);
  const item = saree
    ? ne
      ? 'हातले बुनेका साडी'
      : 'Handwoven sarees'
    : /shawl/i.test(raw)
      ? ne
        ? 'पश्मिना सल'
        : 'Pashmina shawls'
      : first;
  const eyebrow =
    (ne ? occasion[1] : occasion[0]) +
    (ne ? (flip ? ' उत्सव' : ' विशेष') : flip ? ' collection' : ' special');
  const headline = walk
    ? ne
      ? 'भक्तपुरमा फोटो यात्रा'
      : 'Bhaktapur photo walk'
    : saree
      ? ne
        ? flip
          ? 'चाडपर्वको नयाँ रङ'
          : 'हातले बुनेका साडी'
        : flip
          ? 'Drape the festive spirit'
          : 'Handwoven sarees'
      : item;
  const value = off
    ? `${ne ? nepaliDigits(off) : off}%`
    : price
      ? ne
        ? 'रु. ' + nepaliDigits(price)
        : 'Rs. ' + price
      : ne
        ? occasion[1]
        : occasion[0];
  const unit = off
    ? ne
      ? 'छुट'
      : 'OFF'
    : price
      ? ne
        ? 'देखि'
        : 'Starting price'
      : ne
        ? 'नयाँ संग्रह'
        : 'Collection';
  const caption = ne
    ? `${flip ? 'हाम्रो नयाँ संग्रह हेर्नुहोस्' : 'नमस्कार'}! ${eyebrow} ✦\n\n${walk && /bhaktapur/i.test(raw) ? 'फोटो यात्राका लागि भक्तपुर दरबार स्क्वायरमा भेटौं। ' + raw : saree || /shawl/i.test(raw) ? `${item}मा ${off ? nepaliDigits(off) + '% छुट' : 'विशेष अफर'}।${price ? ` रु. ${nepaliDigits(price)} देखि सुरु।` : ''}${phone ? ` सम्पर्क: ${nepaliDigits(phone)}।` : ''}` : raw}\n\n${business} · #नेपाल #${occasion[1].replaceAll(' ', '')}`
    : `${flip ? 'A little something for you' : 'Fresh from ' + business} ✦\n\n${raw}\n\n${flip ? 'Message us to find out more.' : 'Discover more at ' + business + '.'} #MadeInNepal #${occasion[0].replaceAll(' ', '')}`;
  return { eyebrow, headline, value, unit, caption: caption.slice(0, 5000), inv: !flip };
}
export const mediaNames = [
  'Dashain sarees',
  'Pashmina collection',
  'Tihar lights',
  'Ivory shawl',
  'Indigo silk',
  'Thamel store',
  'On the loom',
  'Emerald saree',
  'Dhaka bags',
];
export function sampleLibrary(): MediaItem[] {
  return mediaNames.map((name, i) => ({
    id: `m${i}`,
    name: name.toLowerCase().replaceAll(' ', '-') + '.webp',
    url: img(i),
    type: 'image/webp',
    at: at(-i - 2),
    width: i < 2 ? 840 : 329,
    height: i < 2 ? 840 : 329,
    kb: [97, 169, 22, 19, 40, 30, 28, 21, 31][i],
  }));
}
export const initialAutomation: Automation = {
  mode: 'Manual',
  frequency: 3,
  days: ['Mon', 'Wed', 'Fri'],
  start: '09:00',
  end: '18:00',
  paused: false,
};
export function blankProfile(name: string, email: string): Profile {
  return {
    id: uid(),
    name,
    email,
    business: name,
    avatar: '',
    category: 'Clothing',
    town: '',
    language: 'ne',
    phone: '',
    created: ago(0),
    handles: {},
  };
}
export function workspace(profile: Profile, plan = 'FREE'): Workspace {
  return {
    profile,
    plan,
    accounts: [],
    posts: [],
    media: [],
    automation: { ...initialAutomation },
    hiddenFestival: false,
    hiddenTips: false,
    used: 0,
    reels: 0,
    period: at(0, '00:00'),
  };
}
export function profileSample(i: number): Profile {
  const names = ['Anisha Gurung', 'Maya Shrestha', 'Sita Rai', 'Sanjay Lama'];
  return {
    ...blankProfile(names[i], names[i].split(' ')[0].toLowerCase() + '@example.com'),
    id: `u${i}`,
    avatar: face(i),
    created: at(-260 + i * 33),
    town: towns[i === 2 ? 1 : 0],
    category: ['Clothing', 'Services', 'Food', 'Travel'][i],
    business: ['Himalayan Threads', 'Redflie', 'Sita Rai', 'Wander with Sanjay'][i],
    phone: i === 0 ? '9800000000' : '',
  };
}
export const examples = [
  offer,
  'New pashmina shawls just arrived at our Thamel store. Come feel the softest weave of the season.',
  'Tihar collection coming soon. Save the date.',
  'Our soft ivory wraps are back. Visit us in Thamel to find your favourite.',
  'Indigo silk, woven slowly in the valley. Each golden detail is made by hand.',
  'A peek inside our Thamel store. Come say namaste, 10 am to 6 pm.',
  'From the loom to you. Meet the incredible people who weave each piece.',
  'The emerald edit. A timeless silk saree for your next celebration.',
  'Handwoven Dhaka bags for your everyday adventures. Available at our Thamel store.',
];
const creatorAlbum = [
  [
    'Bhaktapur photo walk',
    'Meet me in Bhaktapur Durbar Square at 4 pm on Saturday. Bring your camera or your phone and we’ll find the best light together.',
    scene(1),
  ],
  [
    'First light on Annapurna',
    'A morning above the clouds. I took this photograph just before the village woke up. What’s your favourite place to watch the sun rise?',
    '/art/travel0.webp',
  ],
  [
    'Around the stupa',
    'An afternoon walk around Boudhanath. Follow the prayer flags and take your time.',
    '/art/travel1.webp',
  ],
  [
    'The lake trail',
    'A field note from the mountains: pack light, leave early and give yourself time to acclimatize.',
    '/art/travel2.webp',
  ],
  [
    'Phewa Lake at dusk',
    'The last boats are coming in at Phewa Lake. My new photo essay on Pokhara arrives on Friday.',
    '/art/travel3.webp',
  ],
  ['Patan food diary', 'The momo stop I keep returning to on my photo walks through Patan.', scene(0)],
  [
    'Clay and craft',
    'A morning meeting the potters of Bhaktapur, one beautiful piece at a time.',
    scene(3),
  ],
  [
    'Courtyard cafés',
    'Five quiet places to edit photographs over coffee in Lalitpur. Save this for your next visit.',
    scene(2),
  ],
  [
    'A day at the loom',
    'Today we’re visiting the weavers of Kathmandu. Their patterns tell stories that cross generations.',
    img(6),
  ],
];
export function sampleWorkspace(creator = false) {
  const w = workspace(profileSample(creator ? 3 : 0), 'STANDARD');
  w.used = 12;
  w.reels = 1;
  w.period = at(-11, '00:00');
  w.accounts = platforms.map((platform, i) => ({
    id: `a${i}`,
    name: w.profile.business,
    platform,
    handle: creator ? 'wanderwithsanjay' : 'himalayanthreads',
    externalId: `104560${i}`,
    avatar: creator ? face(3) : img(0),
    method: 'Meta',
    active: true,
    expiry: at(24 + i * 10),
    refreshed: at(-5),
  }));
  w.media = sampleLibrary();
  let seq = 0;
  function make(
    title: string,
    index: number,
    status: Stage,
    delta: number,
    hour = '10:00',
    media = index,
  ): Post {
    const id = `p${++seq}`,
      text = examples[index],
      date = at(delta, hour);
    return {
      id,
      title,
      brief: text,
      caption: text,
      language: 'en',
      status,
      media: [`m${media}`],
      targets: seq % 5 === 0 ? ['a0', 'a1'] : [`a${(seq - 1) % 2}`],
      created: ago(seq * 135),
      ...(status === 'SCHEDULED'
        ? { scheduled: date }
        : status === 'PUBLISHED'
          ? { published: date }
          : {}),
    };
  }
  const scheduled = [
    make('Dashain saree offer', 0, 'SCHEDULED', 1),
    make('Pashmina collection', 1, 'SCHEDULED', 2, '14:30'),
    make('Behind the loom', 6, 'SCHEDULED', 3, '11:00'),
    make('Festive arrivals', 7, 'SCHEDULED', 4, '16:00'),
    make('Thamel store tour', 5, 'SCHEDULED', 6),
    make('Dhaka bag edit', 8, 'SCHEDULED', 8),
  ];
  const published: Post[] = [];
  [4, 4, 5, 4, 6, 4, 5, 4].forEach((n, week) => {
    for (let i = 0; i < n; i++) {
      const item = published.length === 0 ? 1 : (published.length * 5 + 1) % 9;
      const p = make(
        published.length === 0 ? 'New pashmina shawls' : mediaNames[item],
        item,
        'PUBLISHED',
        -week * 7 - Math.min(i + 2, 6),
      );
      p.created = p.published!;
      published.push(p);
    }
  });
  const fail = {
    ...make('Autumn batch admission', 5, 'FAILED', -4),
    brief: 'Admission open for autumn batch',
    caption: 'Admission open for autumn batch. Learn the basics of hand weaving at our Thamel studio.',
    error: 'Token expired · Reconnect the Instagram account to try again.',
    targets: ['a0'],
  };
  w.posts = [
    scheduled[0],
    published[0],
    make('Tihar collection teaser', 2, 'DRAFT', 0),
    published[1],
    fail,
    ...scheduled.slice(1),
    ...[4, 5, 7, 8].map((i) => make(mediaNames[i], i, 'DRAFT', -i)),
    ...published.slice(2),
  ];
  if (creator) {
    w.media = creatorAlbum.map(([name, , url], i) => ({
      id: `m${i}`,
      name: name.toLowerCase().replaceAll(' ', '-') + '.webp',
      url,
      type: 'image/webp',
      at: at(-i - 2),
      width: url.includes('travel') ? 496 : i === 8 ? 329 : 500,
      height: url.includes('travel') ? 496 : i === 8 ? 329 : 500,
    }));
    w.posts.forEach((p, i) => {
      const [name, caption] = creatorAlbum[i % creatorAlbum.length];
      p.title = name;
      p.caption = caption;
      p.brief = caption;
      p.media = [`m${i % creatorAlbum.length}`];
      p.id = 'creator-' + p.id;
    });
  }
  w.posts.forEach((p, i) => {
    p.created = ago((i + 1) * 115 + Math.floor(i / 3) * 3 * 1440);
  });
  return w;
}
export function postStats(w: Workspace) {
  const count = (s: Stage) => w.posts.filter((p) => p.status === s).length;
  return {
    total: w.posts.length,
    published: count('PUBLISHED'),
    scheduled: count('SCHEDULED'),
    draft: count('DRAFT'),
    failed: w.posts.filter(problem).length,
    accounts: w.accounts.length,
  };
}
export const getPlan = (w: Workspace) => plans.find((p) => p.id === w.plan) || plans[0];
export const daysLeft = (w: Workspace) =>
  Math.max(0, Math.ceil((+new Date(w.period) + 30 * DAY - Date.now()) / DAY));
export const getMedia = (w: Workspace, p: Post) =>
  p.media.map((id) => w.media.find((m) => m.id === id)).filter((m): m is MediaItem => !!m);
export const targetAccounts = (w: Workspace, p: Post) =>
  p.targets.map((id) => w.accounts.find((a) => a.id === id)).filter((a): a is Account => !!a);
export function runClock(w: Workspace, role: Role, notifications: Notice[]) {
  let changed = false;
  if (!daysLeft(w)) {
    w.period = at(0, '00:00');
    w.used = 0;
    w.reels = 0;
    changed = true;
  }
  for (const p of w.posts) {
    if (p.status !== 'SCHEDULED' || !p.scheduled || +new Date(p.scheduled) > Date.now()) continue;
    const usable = targetAccounts(w, p).filter(canUse).length;
    p.status = !usable ? 'FAILED' : usable < p.targets.length ? 'PARTIALLY_PUBLISHED' : 'PUBLISHED';
    if (usable) p.published = p.scheduled;
    if (p.status !== 'PUBLISHED') p.error = 'Check account access and reconnect expired profiles.';
    notifications.unshift(
      notice(
        role,
        p.error ? 'Post needs attention' : 'Your post was published',
        p.title,
        '/app/posts?post=' + p.id,
        p.error ? 'error' : 'post',
      ),
    );
    changed = true;
  }
  return changed;
}
