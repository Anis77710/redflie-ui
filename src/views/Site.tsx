'use client';
import WebImage from 'next/image';
import { useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  ArrowDown,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Compass,
  Flower2,
  Globe2,
  Languages,
  MapPin,
  Menu as MenuIcon,
  PenLine,
  RefreshCw,
  Send,
  Sparkles,
  WandSparkles,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { face, generate, home, img, money, offer, plans, scene, type Language } from '@/services/core';
import {
  Avatar,
  Brand,
  Button,
  IconButton,
  Menu,
  Modal,
  Accordion,
  Pill,
  PlatformMark,
  Tabs,
  Wing,
} from '@/ui/kit';
import { RouteLink, useApp } from '@/ui/state';
import { wait } from '@/services/preview';
import { Poster } from './Creative';
import { billingFAQ, PlanCards } from './Workspace';
import './site.css';
const links = [
  ['Features', '/?site=1#features', 'विशेषता'],
  ['How it works', '/?site=1#how', 'प्रयोग विधि'],
  ['Pricing', '/pricing', 'मूल्य'],
  ['For creators', '/for-creators', 'सर्जकका लागि'],
  ['For businesses', '/for-businesses', 'व्यवसायका लागि'],
];
const faq = [
  [
    'Can I write in Nepali and English?',
    'Yes. Start with one sentence in either language. Switch the poster language in Studio and edit the caption before sharing.',
  ],
  [
    'Where can I publish?',
    'Redflie is designed for Facebook Pages and Instagram professional accounts. The other six channels are on the roadmap. This preview simulates delivery, not live posting.',
  ],
  [
    'Is my generated poster attached automatically?',
    'Not yet. It’s a creative concept. Attach your own image or video from the media library. Poster export and direct uploads are coming soon.',
  ],
  [
    'Can I plan festival campaigns?',
    'Yes. Choose a festival marker in Calendar to open a Studio brief for that date. All scheduling uses Nepal time.',
  ],
  billingFAQ[0],
  [
    'How do local shoppers discover my work?',
    'Published posts can appear in the local feed. Shoppers choose interests, browse their town, save offers and follow their favourite creators.',
  ],
];
const features: [string, string, LucideIcon][] = [
  [
    'Content Studio',
    'Start with a sentence. Compare two poster concepts and shape the caption in your own voice.',
    WandSparkles,
  ],
  [
    'Multi-channel calendar',
    'Keep Facebook and Instagram posts together on one calendar, in Nepal time.',
    CalendarDays,
  ],
  ['Festival-ready ideas', 'Plan your next campaign around Dashain, Tihar, Teej and more.', Flower2],
  [
    'Local discovery feed',
    'Help people nearby find the makers, menus and offers they’ll love.',
    Compass,
  ],
  ['Approval + automation', 'Save a weekly posting plan now. Automatic publishing is coming soon.', Zap],
  [
    'Insights that make sense',
    'See publishing activity at a glance and review available Meta insights.',
    ChartNoAxesColumn,
  ],
];
const stories = [
  [
    'Anisha Gurung',
    'Himalayan Threads · Kathmandu',
    'I can write my offer in the words I’d use with a customer and see how it looks in both languages.',
    0,
  ],
  [
    'Sanjay Lama',
    'Travel creator · Kathmandu',
    'One calendar for the photos I share now and the stories I want to save for later.',
    3,
  ],
  [
    'Sita Rai',
    'Shopper · Lalitpur',
    'I save offers while I’m browsing, then check the list when I’m out in Patan.',
    2,
  ],
] as const;
function SiteNav() {
  const { role, update, data, t } = useApp();
  const [open, set] = useState(false);
  const lang = data.language;
  const nav = links.map(([l, url, ne]) => (
    <a key={l} onClick={() => set(false)} href={url}>
      {t(l, ne)}
    </a>
  ));
  const language = (
    <Menu
      label="Choose language"
      trigger={
        <>
          <Globe2 size={17} />
          {lang === 'en' ? 'EN' : 'ने'}
        </>
      }
      items={(['en', 'ne'] as const).map((language) => ({
        name: language === 'ne' ? 'नेपाली' : 'English',
        active: lang === language,
        run: () =>
          update((d) => {
            d.language = language;
          }),
      }))}
    />
  );
  const sign = (
    <Button variant="ghost" href="/login">
      {t('Sign in', 'साइन इन')}
    </Button>
  );
  return (
    <header className="site-nav" id="top">
      <Brand href="/?site=1" />
      <nav>{nav}</nav>
      <div className="row">
        {language}
        <span className="site-login">
          {role !== 'GUEST' ? (
            <Button variant="ghost" href={home(role)}>
              {t('Workspace', 'कार्यक्षेत्र')}
            </Button>
          ) : (
            sign
          )}
        </span>
        <Button href="/register">{t('Start free', 'सुरु गर्नुहोस्')}</Button>
        <IconButton
          className="site-burger"
          icon={MenuIcon}
          label="Open menu"
          onClick={() => set(true)}
        />
      </div>
      {open && (
        <Modal title="Redflie" onClose={() => set(false)}>
          <div className="mobile-site-nav">
            {nav}
            {role !== 'GUEST' && <a href={home(role)}>My workspace</a>}
            {sign}
            <Button href="/register">Start free</Button>
          </div>
        </Modal>
      )}
    </header>
  );
}
function HeroPreview({ creator = false }: { creator?: boolean }) {
  const { t } = useApp();
  const [brief, setBrief] = useState(
    creator ? 'Sunset photo walk in Bhaktapur. Join me this Saturday at 4 pm.' : offer,
  );
  const [lang, setLang] = useState<Language>(creator ? 'en' : 'ne');
  const [v, setV] = useState(0);
  const [ready, setReady] = useState(brief);
  const [busy, setBusy] = useState('');
  const name = creator ? 'Wander with Sanjay' : 'Himalayan Threads';
  const art = generate(ready, lang, v, name);
  async function make(kind: string) {
    if (!brief.trim()) return;
    setBusy(kind);
    await wait(440);
    setReady(brief);
    setV((x) => x + 1);
    setBusy('');
  }
  return (
    <div className="hero-demo">
      <div className="demo-head spread">
        <span className="row">
          <Wing size={26} />
          Studio
        </span>
        <Pill tone="red-tint">{t('Interactive preview', 'नमुना')}</Pill>
      </div>
      <div className="demo-columns">
        <div className="demo-tools">
          <label htmlFor="demo-brief">{t('Your brief', 'विवरण')}</label>
          <textarea
            id="demo-brief"
            value={brief}
            rows={5}
            maxLength={5000}
            onChange={(e) => setBrief(e.target.value)}
          />
          <Button
            icon={Sparkles}
            size="sm"
            busy={busy === 'make' ? 'Generating…' : ''}
            disabled={!brief.trim() || !!busy}
            onClick={() => make('make')}
          >
            {t('Generate post', 'पोस्ट बनाउनुहोस्')}
          </Button>
          <Button
            variant="ghost"
            icon={RefreshCw}
            size="sm"
            busy={busy === 'again' ? 'Generating…' : ''}
            disabled={!brief.trim() || !!busy}
            onClick={() => make('again')}
          >
            Try another
          </Button>
          <div className="demo-dest">
            <PlatformMark platform="Instagram" />
            <PlatformMark platform="Facebook" />
            <b>{name}</b>
          </div>
        </div>
        <div className="demo-art">
          <Tabs
            value={lang}
            options={[
              { id: 'ne', label: 'नेपाली' },
              { id: 'en', label: 'English' },
            ]}
            label="Preview language"
            onChange={(v) => setLang(v as Language)}
          />
          <Poster art={art} name={name} key={lang + v} />
          <p>{art.caption}</p>
        </div>
      </div>
      <div className="scheduled-stamp">
        <Clock3 size={17} /> Scheduled
      </div>
    </div>
  );
}
function Steps({ creator = false, role = false }: { creator?: boolean; role?: boolean }) {
  const { t } = useApp();
  const items: [string, string, LucideIcon, string][] = [
    [
      'Write the brief',
      creator
        ? 'A Saturday photo walk in Bhaktapur, starting at 4 pm.'
        : role
          ? 'A Dashain offer: 20% off handwoven sarees in Thamel.'
          : 'Tell us what’s new, what it costs and how to reach you.',
      PenLine,
      'विवरण लेख्नुहोस्',
    ],
    [
      'Generate poster + caption',
      'Compare versions in नेपाली and English, then add a photo.',
      Sparkles,
      'पोस्टर र क्याप्सन बनाउनुहोस्',
    ],
    [
      'Schedule or publish',
      'Pick your accounts and a time that works for your customers.',
      Send,
      'समय छान्नुहोस् वा पोस्ट गर्नुहोस्',
    ],
  ];
  return (
    <section id="how" className="site-section">
      <div className="eyebrow">{t('How it works', 'प्रयोग विधि')}</div>
      <h2>{t('From one sentence to a post.', 'एक वाक्यबाट पोस्ट बनाउनुहोस्।')}</h2>
      <div className="grid-three">
        {items.map(([name, sub, Icon, ne], i) => (
          <article className="step-card" key={name}>
            <div className="spread">
              <span className="step-n">0{i + 1}</span>
              <Icon size={28} />
            </div>
            <h3>{t(name, ne)}</h3>
            <p>{sub}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
function Story({ initial = 0 }: { initial?: number }) {
  const [i, set] = useState(initial);
  const s = stories[i];
  return (
    <section className="site-section story-section">
      <div className="eyebrow">Sample stories · Redflie preview</div>
      <figure key={i} className="enter">
        <blockquote>“{s[2]}”</blockquote>
        <figcaption>
          <Avatar name={s[0]} src={face(s[3])} size={46} />
          <div>
            <b>{s[0]}</b>
            <small>{s[1]}</small>
          </div>
        </figcaption>
      </figure>
      <div className="row justify-center">
        <IconButton icon={ChevronLeft} label="Previous story" onClick={() => set((i + 2) % 3)} />
        <div className="dots">
          {stories.map(([name], j) => (
            <button
              key={name}
              aria-pressed={i === j}
              aria-label={'Show ' + name + '’s story'}
              onClick={() => set(j)}
            />
          ))}
        </div>
        <IconButton icon={ChevronRight} label="Next story" onClick={() => set((i + 1) % 3)} />
      </div>
    </section>
  );
}
function FAQ() {
  return (
    <section className="site-section site-faq">
      <div>
        <div className="eyebrow">The details</div>
        <h2>Good questions.</h2>
      </div>
      <Accordion items={faq} />
    </section>
  );
}
function CTA() {
  const { t } = useApp();
  return (
    <section className="final-cta">
      <h2>{t('Ready for your next post?', 'नयाँ पोस्टका लागि तयार हुनुहुन्छ?')}</h2>
      <div className="actions justify-center">
        <Button variant="white" href="/register" end={ArrowUpRight}>
          {t('Start free', 'निःशुल्क सुरु गर्नुहोस्')}
        </Button>
        <Button href="/pricing" variant="outline">
          See pricing
        </Button>
      </div>
    </section>
  );
}
function Footer() {
  return (
    <footer className="site-footer">
      <div>
        <Brand href="/?site=1" />
        <span className="nepal-stamp">Made in Nepal ✦</span>
      </div>
      <div>
        <b>Product</b>
        <RouteLink href="/?site=1#features">Features</RouteLink>
        <RouteLink href="/?site=1#how">How it works</RouteLink>
        <RouteLink href="/pricing">Pricing</RouteLink>
      </div>
      <div>
        <b>For</b>
        <RouteLink href="/for-creators">Creators</RouteLink>
        <RouteLink href="/for-businesses">Businesses</RouteLink>
        <RouteLink href="/register">Shoppers</RouteLink>
      </div>
      <div>
        <b>Company</b>
        <a href="mailto:hello@redflie.com">Contact us</a>
        <RouteLink href="/design-system">Design system</RouteLink>
        <RouteLink href="/login">Sign in</RouteLink>
      </div>
      <div>
        <b>Legal</b>
        <RouteLink href="/privacy">Privacy</RouteLink>
        <RouteLink href="/terms">Terms</RouteLink>
      </div>
      <div className="footer-end">
        <small>© {new Date().getFullYear()} Redflie</small>
        <span className="row">
          <small>Publishing channels</small>
          <PlatformMark platform="Instagram" />
          <PlatformMark platform="Facebook" />
        </span>
      </div>
    </footer>
  );
}
function Landing() {
  const { t } = useApp();
  return (
    <>
      <section className="site-hero">
        <div>
          <div className="hero-tag">
            <span />{' '}
            {t('Made for Nepal’s creators and local businesses', 'नेपालका सर्जक र स्थानीय व्यवसायका लागि')}
          </div>
          <h1>
            {t('From a quick brief to a published post', 'छोटो विवरणबाट प्रकाशित पोस्टसम्म')}{' '}
            <em>{t('in minutes.', 'केही मिनेटमै।')}</em>
          </h1>
          <p>
            {t(
              'Write a few words. Shape a poster and caption in Nepali or English, schedule your post and help people nearby discover your work.',
              'केही शब्द लेख्नुहोस्। नेपाली वा अङ्ग्रेजीमा पोस्टर र क्याप्सन तयार गर्नुहोस् र स्थानीय ग्राहकसँग जोडिनुहोस्।',
            )}
          </p>
          <div className="actions">
            <Button size="lg" href="/register" end={ArrowRight}>
              {t('Start free. No card needed.', 'निःशुल्क सुरु गर्नुहोस्')}
            </Button>
            <Button variant="outline" size="lg" href="#how" end={ArrowDown}>
              {t('See how it works', 'प्रयोग विधि')}
            </Button>
          </div>
        </div>
        <HeroPreview />
      </section>
      <div className="trust-row">
        {(
          [
            ['Nepali + English', Languages],
            ['8 channels on the roadmap', Send],
            ['Local discovery feed', MapPin],
            ['Festival calendar', CalendarDays],
          ] as [string, LucideIcon][]
        ).map(([s, Icon]) => (
          <span key={s}>
            <Icon size={19} />
            {s}
          </span>
        ))}
      </div>
      <Steps />
      <section id="features" className="site-section">
        <div className="eyebrow">{t('Features', 'विशेषता')}</div>
        <h2>{t('One desk for your social content.', 'तपाईंका पोस्टका लागि एउटै कार्यक्षेत्र।')}</h2>
        <div className="feature-bento">
          {features.map(([name, body, Icon]) => (
            <article key={name}>
              <Icon size={26} />
              <h3>{name}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="site-section">
        <div className="eyebrow">Your Redflie</div>
        <h2>Find your side of the counter.</h2>
        <div className="grid-three">
          {[
            ['Creator', 'Start as a creator', scene(1)],
            ['Business owner', 'Start as a business', img(0)],
            ['Shopper / fan', 'Explore the feed', scene(0)],
          ].map(([name, cta, image]) => (
            <RouteLink className="site-role" href="/register" key={name}>
              <WebImage
                width={500}
                height={385}
                unoptimized
                loading="lazy"
                src={image}
                alt={
                  name === 'Creator'
                    ? 'Bhaktapur at sunset'
                    : name === 'Business owner'
                      ? 'Red handwoven saree'
                      : 'Momos in Patan'
                }
              />
              <div>
                <h3>{name}</h3>
                <span>
                  {cta} <ArrowUpRight size={18} />
                </span>
              </div>
            </RouteLink>
          ))}
        </div>
      </section>
      <div className="festival-strip">
        <div>
          <div className="eyebrow">Dashain · दशैं</div>
          <h2>Dashain is coming.</h2>
          <p>Your campaign can be ready before the marigolds arrive.</p>
        </div>
        <Button variant="white" href="/register" icon={Sparkles}>
          Plan a festival post
        </Button>
      </div>
      <Story />
      <section className="site-section">
        <div className="eyebrow">Pricing</div>
        <div className="spread flex-wrap">
          <h2>Choose your pace.</h2>
          <Button href="/pricing" end={ArrowRight} variant="outline">
            See all plans
          </Button>
        </div>
        <PlanCards compact />
      </section>
      <FAQ />
      <CTA />
    </>
  );
}
function Pricing() {
  const { t } = useApp();
  return (
    <>
      <section className="pricing-intro">
        <div className="eyebrow">Pricing · NPR</div>
        <h1>{t('Simple plans for every stage', 'हरेक चरणका लागि सरल योजना')}</h1>
        <p>Monthly limits in one place. No card needed to start.</p>
      </section>
      <PlanCards />
      <div className="all-include">
        <b>All plans include</b>
        {['Studio poster + caption', 'Calendar', 'Media library', 'In-app notifications'].map((s) => (
          <span key={s}>
            <Check size={17} />
            {s}
          </span>
        ))}
      </div>
      <section className="site-section">
        <h2>Compare plans</h2>
        <div className="comparison card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Each month</th>
                {plans.map((p) => (
                  <th key={p.id}>{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(['price', 'posts', 'reels', 'accounts'] as const).map((k) => (
                <tr key={k}>
                  <td>{k[0].toUpperCase() + k.slice(1)}</td>
                  {plans.map((p) => (
                    <td key={p.id}>{k === 'price' ? money(p.price) : p[k]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mobile-comparison">
          {plans.map((p) => (
            <div key={p.id} className="card">
              <h3>
                {p.name} · {money(p.price)}
              </h3>
              <p>
                {p.posts} posts · {p.reels} reels · {p.accounts} accounts
              </p>
            </div>
          ))}
        </div>
        <div className="spread mt-6 flex-wrap">
          <h3>Need something custom?</h3>
          <Button variant="outline" href="mailto:hello@redflie.com?subject=Custom%20plan">
            Contact us
          </Button>
        </div>
      </section>
      <FAQ />
      <CTA />
    </>
  );
}
function RoleLanding({ creator }: { creator: boolean }) {
  const sol = creator
    ? [
        ['From rough notes to captions', 'Draft in your voice in Nepali or English.'],
        ['From scattered plans to one calendar', 'See every scheduled and published post together.'],
        ['From posting to discovery', 'Share your work with people who follow your interests.'],
      ]
    : [
        ['Busy shop, little time', 'Turn a product detail into a ready-to-edit caption.'],
        ['Two languages, one offer', 'Compare Nepali and English versions side by side.'],
        ['Festival rush, sorted', 'Prepare for busy days with a festival calendar.'],
      ];
  return (
    <>
      <section className="site-hero">
        <div>
          <div className="hero-tag">
            <span />
            {creator ? 'For creators' : 'For businesses'}
          </div>
          <h1>
            {creator ? 'Make time for the work' : 'Turn a daily special into'}{' '}
            <em>{creator ? 'you love.' : 'a local favourite.'}</em>
          </h1>
          <p>
            {creator
              ? 'Go from field notes to a week of stories. Keep your photos, captions and schedule together.'
              : 'Share your latest arrivals, courses or offers in the language your neighbours know.'}
          </p>
          <div className="actions">
            <Button href="/register" size="lg" end={ArrowRight}>
              Start free
            </Button>
            <Button href="/pricing" variant="outline" size="lg">
              See pricing
            </Button>
          </div>
        </div>
        <HeroPreview creator={creator} />
      </section>
      <div className="grid-three">
        {sol.map(([title, body]) => (
          <div className="card" key={title}>
            <Check className="text-primary mb-5" />
            <h3>{title}</h3>
            <p className="muted mt-2">{body}</p>
          </div>
        ))}
      </div>
      <Steps role creator={creator} />
      <section className="role-sample site-section">
        <div>
          <h2>{creator ? 'Your story, in your words.' : 'Your shop, beyond the door.'}</h2>
          {features.slice(0, 4).map(([name, sub, Icon]) => (
            <div className="list-line" key={name}>
              <span className="icon-tile">
                <Icon size={21} />
              </span>
              <div>
                <b>{name}</b>
                <p className="muted">{sub}</p>
              </div>
            </div>
          ))}
        </div>
        <article className="card">
          <div className="row">
            <Avatar name={creator ? 'Sanjay' : 'Anisha'} src={face(creator ? 3 : 0)} />
            <b>{creator ? 'Wander with Sanjay' : 'Himalayan Threads'}</b>
            <Pill>Sample post</Pill>
          </div>
          <WebImage
            width={530}
            height={340}
            unoptimized
            src={creator ? scene(1) : img(1)}
            alt={creator ? 'Sunset in Bhaktapur' : 'Pashmina shawls in Thamel'}
          />
          <p>
            {creator
              ? 'Our next photo walk starts at Bhaktapur Durbar Square on Saturday at 4 pm. Come wander!'
              : 'नयाँ पश्मिना सल अब हाम्रो ठमेल पसलमा उपलब्ध छन्।'}
          </p>
        </article>
      </section>
      <Story initial={creator ? 1 : 0} />
      <CTA />
    </>
  );
}
function Legal({ privacy }: { privacy: boolean }) {
  const items = privacy
    ? [
        [
          'What we store',
          'When you create a workspace, Redflie stores your name, email address, password hash, chosen language, role and profile information. Posts, linked media, schedules and preferences are saved with your workspace.',
        ],
        [
          'How information is used',
          'These details let you sign in, create posts, plan content and personalize discovery. In this preview, social publishing and platform administration use sample records. Do not enter real access tokens.',
        ],
        [
          'Media and public posts',
          'Media stays with its host. Opening a linked image or video requests it directly from that host. In a connected workspace, published content can be visible to shoppers and followers. Drafts are not public.',
        ],
        [
          'Cookies and access',
          'An essential session cookie keeps you signed in and identifies your preview. Local preferences remember the sidebar state. Sign out on a shared device.',
        ],
        [
          'Your choices',
          'Update your profile and preferences in Settings. Delete posts, remove linked media, or disconnect social profiles from your workspace. Contact us for questions about other account data.',
        ],
      ]
    : [
        [
          'Using Redflie',
          'Use your own information and only connect accounts you have permission to manage. Keep your sign-in details confidential.',
        ],
        [
          'Your content',
          'You keep responsibility for the text and media you choose to publish. Review every caption, translation and offer before scheduling. Only share material you have permission to use.',
        ],
        [
          'Publishing and moderation',
          'Do not post misleading offers, harassment or unlawful content. Reports may result in review, restrictions or removal. Deleting a workspace post will not delete independent copies already published on social platforms.',
        ],
        [
          'Plans and usage',
          'Drafts do not consume posting quota. Scheduling or publishing uses one post. Changes to plan limits apply immediately. Online payments and invoices are not enabled in this preview.',
        ],
        [
          'Preview availability',
          'Studio previews, administrative workflows and social delivery are demonstrations. Do not rely on them to distribute a real campaign or deliver time-sensitive notifications.',
        ],
      ];
  return (
    <section className="legal-section">
      <h1>{privacy ? 'Privacy policy' : 'Terms of use'}</h1>
      <p className="muted mt-3">Last updated October 1, 2026</p>
      <div className="legal-grid">
        <nav>
          {items.map(([h], i) => (
            <a href={'#part-' + i} key={h}>
              {h}
            </a>
          ))}
        </nav>
        <div>
          {items.map(([h, b], i) => (
            <section key={h} id={'part-' + i}>
              <h2>{h}</h2>
              <p>{b}</p>
            </section>
          ))}
          <p>
            Questions?{' '}
            <a href="mailto:hello@redflie.com" className="text-link">
              Contact Redflie
            </a>
            .
          </p>
          <div className="actions mt-8">
            <Button href="/register">Back to sign up</Button>
            <Button variant="outline" href="#top" end={ArrowUp}>
              Back to top
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
export default function Site() {
  const { path } = useApp();
  return (
    <div className="site-wrap paper-texture">
      <div className="site-inner">
        <SiteNav />
        <main id="content">
          {path === '/pricing' ? (
            <Pricing />
          ) : path === '/privacy' || path === '/terms' ? (
            <Legal privacy={path === '/privacy'} />
          ) : path.startsWith('/for-') ? (
            <RoleLanding creator={path === '/for-creators'} />
          ) : (
            <Landing />
          )}
        </main>
        <Footer />
      </div>
    </div>
  );
}
