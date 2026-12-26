'use client';
import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Bot,
  Check,
  ChevronRight,
  Compass,
  Languages,
  LockKeyhole,
  LogOut,
  MapPin,
  MessageCircle,
  Phone,
  ShoppingBag,
  Store,
  UserRound,
  WandSparkles,
  type LucideIcon,
} from 'lucide-react';
import {
  categories,
  fmt,
  home,
  label,
  languages,
  towns,
  validUrl,
  workspace,
  type Language,
  type Profile,
  type Role,
  type Shopper,
} from '@/services/core';
import { useApp, useDirty, safeReturn } from '@/ui/state';
import {
  Alert,
  Avatar,
  Brand,
  Button,
  Field,
  Header,
  InlineLink,
  Panel,
  Pill,
  Select,
  Tabs,
  toggleItem,
} from '@/ui/kit';
import { wait } from '@/services/preview';
import './profile.css';

const roleCards: [Role, string, string, LucideIcon][] = [
  ['CREATOR', 'Content creator', 'Plan your content and grow your audience.', WandSparkles],
  ['BUSINESS', 'Business owner', 'Bring more local customers to your shop or service.', Store],
  ['CONSUMER', 'Shopper / fan', 'Find local offers and follow people you love.', ShoppingBag],
];
const channels: [string, LucideIcon][] = [
  ['In-app only', Bell],
  ['SMS', Phone],
  ['WhatsApp', MessageCircle],
];
function TownField({
  value,
  set,
  optional = false,
}: {
  value: string;
  set: (s: string) => void;
  optional?: boolean;
}) {
  return (
    <Field label={'Town/city' + (optional ? ' (optional)' : '')}>
      <input
        list="redflie-towns"
        placeholder="e.g. Kathmandu"
        required={!optional}
        maxLength={90}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      <datalist id="redflie-towns">
        {towns.map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
    </Field>
  );
}
function WorkspaceFields({
  role,
  value,
  set,
  onboard = false,
}: {
  role: Role;
  value: Profile;
  set: (p: Profile) => void;
  onboard?: boolean;
}) {
  const { t: translate } = useApp();
  const creator = role === 'CREATOR';
  function patch(v: Partial<Profile>) {
    set({ ...value, ...v });
  }
  return (
    <>
      <Field label={creator ? 'Display name' : 'Business name'}>
        <input
          value={value.business}
          maxLength={120}
          required
          placeholder={creator ? 'Your name' : 'e.g. Himalayan Threads'}
          onChange={(e) => patch({ business: e.target.value })}
        />
      </Field>
      <div className="grid-two">
        <Field label={creator ? 'Your niche' : 'Business category'}>
          <Select
            label="Category"
            options={categories}
            value={value.category}
            onChange={(category) => patch({ category })}
          />
        </Field>
        <TownField value={value.town} set={(town) => patch({ town })} />
      </div>
      {!creator && (
        <Field label="Contact phone (optional)">
          <input
            type="tel"
            placeholder="98XXXXXXXX"
            maxLength={20}
            value={value.phone}
            onChange={(e) => patch({ phone: e.target.value })}
          />
        </Field>
      )}
      {onboard && (
        <div>
          <b className="block mb-2">{translate('Post language')}</b>
          <Tabs
            options={languages}
            value={value.language}
            onChange={(v) => patch({ language: v as Language })}
            label="Post language"
          />
        </div>
      )}
      {creator && (
        <div>
          <h3 className="mb-3">
            Social handles <small>(optional)</small>
          </h3>
          <div className="grid-two">
            {['Instagram', 'TikTok', 'YouTube', 'Facebook'].map((p) => (
              <Field key={p} label={p}>
                <input
                  placeholder="@yourhandle"
                  value={value.handles[p] || ''}
                  onChange={(e) => patch({ handles: { ...value.handles, [p]: e.target.value } })}
                />
              </Field>
            ))}
          </div>
          <small className="mt-2 block">
            For your profile only. Publishing supports Facebook and Instagram.
          </small>
        </div>
      )}
    </>
  );
}
function InterestFields({ shop, set }: { shop: Shopper; set: (value: Shopper) => void }) {
  return (
    <>
      <TownField
        value={shop.profile.town}
        optional
        set={(town) => set({ ...shop, profile: { ...shop.profile, town } })}
      />
      <div className="spread">
        <b>Your interests</b>
        <small>{shop.interests.length} selected</small>
      </div>
      <div className="actions category-choices">
        {categories.map((c) => (
          <button
            type="button"
            className="chip"
            key={c}
            aria-pressed={shop.interests.includes(c)}
            onClick={() => set({ ...shop, interests: toggleItem(shop.interests, c) })}
          >
            {shop.interests.includes(c) && <Check size={14} />}
            {c}
          </button>
        ))}
      </div>
      {!shop.interests.length && <small>Pick at least one interest.</small>}
      <div>
        <b>How should we notify you?</b>
        <div className="channel-row">
          {channels.map(([c, Icon]) => (
            <button
              key={c}
              type="button"
              aria-pressed={shop.channel === c}
              onClick={() => set({ ...shop, channel: c })}
            >
              <Icon size={18} />
              {c}
            </button>
          ))}
        </div>
        <small>
          SMS and WhatsApp require delivery setup. Only in-app notifications are available today.
        </small>
      </div>
    </>
  );
}
export function Onboarding() {
  const { data, go, update, logout, t } = useApp();
  const [role, setRole] = useState<Role | null>(null);
  const [p, setP] = useState<Profile>({ ...data.newProfile, business: '' });
  const [shop, setShop] = useState<Shopper>({ ...data.shop, profile: data.newProfile, interests: [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const customer = role === 'CONSUMER';
  const profile = customer ? shop.profile : p;
  const ok = customer ? !!shop.interests.length : !!p.town.trim() && !!p.business.trim();
  async function finish(e: FormEvent) {
    e.preventDefault();
    if (!role || !ok) return;
    setBusy(true);
    try {
      await wait(380);
      update((d) => {
        d.role = role;
        if (role === 'CONSUMER') d.shop = shop;
        else if (role === 'BUSINESS')
          d.work = workspace({ ...p, business: p.business.trim(), town: p.town.trim() }, d.selectedPlan);
        else
          d.creator = workspace(
            { ...p, business: p.business.trim(), town: p.town.trim() },
            d.selectedPlan,
          );
      }, 'You’re all set');
      const next = safeReturn(sessionStorage.getItem('after-setup'));
      sessionStorage.removeItem('after-setup');
      go(next || home(role), true, true);
    } catch {
      setError('Couldn’t save your profile. Check your details and try again.');
      setBusy(false);
    }
  }
  const intro = roleCards.find((c) => c[0] === role);
  return (
    <main className="setup-screen" id="content">
      <div className="setup-head spread">
        <Brand href="/?site=1" />
        <Button icon={LogOut} variant="ghost" onClick={() => logout()}>
          Sign out
        </Button>
      </div>
      <div className="setup-grid">
        <div className="setup-main">
          <div className="setup-steps">
            <span className="current">1 · Choose role</span>
            <span className={role ? 'current' : ''}>2 · Set up profile</span>
          </div>
          <div className="setup-title">
            <div className="eyebrow">Step {role ? 2 : 1} of 2</div>
            <h1>
              {role
                ? customer
                  ? t('Make your feed yours', 'आफ्नो फिड बनाउनुहोस्')
                  : t('Tell us about your work', 'आफ्नो कामको बारेमा बताउनुहोस्')
                : t('How will you use Redflie?')}
            </h1>
            <p className="muted">
              {role
                ? 'You can update these details later.'
                : 'Choose the experience that fits you best.'}
            </p>
          </div>
          {!role ? (
            <div className="flow">
              {roleCards.map(([value, title, sub, Icon]) => (
                <button
                  className="role-card"
                  key={title}
                  onClick={() => {
                    setRole(value);
                    if (value === 'CREATOR' && !p.business) setP({ ...p, business: p.name });
                    if (value === 'BUSINESS' && p.business === p.name) setP({ ...p, business: '' });
                  }}
                >
                  <span className="icon-tile">
                    <Icon size={23} />
                  </span>
                  <span className="flex-1">
                    <b>{t(title)}</b>
                    <small className="block">{sub}</small>
                  </span>
                  <ChevronRight size={19} />
                </button>
              ))}
            </div>
          ) : (
            <form className="flow" onSubmit={finish}>
              {customer ? (
                <InterestFields shop={shop} set={setShop} />
              ) : (
                <WorkspaceFields value={p} role={role} set={setP} onboard />
              )}
              {error && <Alert tone="error">{error}</Alert>}
              <div className="spread mt-2 flex-wrap">
                <Button icon={ArrowLeft} variant="ghost" onClick={() => setRole(null)}>
                  Back
                </Button>
                <Button
                  type="submit"
                  busy={busy ? 'Setting up…' : ''}
                  disabled={!ok}
                  title={
                    !ok
                      ? customer
                        ? 'Choose at least one interest'
                        : 'Enter a name and town'
                      : 'Complete setup'
                  }
                  end={ArrowRight}
                >
                  {customer
                    ? 'Build my feed'
                    : role === 'CREATOR'
                      ? 'Start creating'
                      : 'Start your workspace'}
                </Button>
              </div>
            </form>
          )}
        </div>
        <aside className="setup-preview">
          <div className="eyebrow">Workspace preview</div>
          <div className="preview-business">
            <div />
            <div className="preview-identity">
              <Avatar name={profile.business || profile.name} src={profile.avatar} size={65} />
              <Pill tone="red-tint">{intro?.[1] || 'Redflie'}</Pill>
            </div>
            <h2>{profile.business || profile.name || 'Your name'}</h2>
            <div className="row">
              <MapPin size={17} />
              {profile.town || 'Your town'}
              <span>·</span>
              {customer
                ? `${shop.interests.length} interests`
                : profile.language === 'ne'
                  ? 'नेपाली'
                  : 'English'}
            </div>
            <div className="line" />
            <div className="row">
              <span className="icon-tile">{customer ? <Compass /> : <WandSparkles />}</span>
              <b>
                {customer
                  ? 'Your local feed'
                  : profile.language === 'ne'
                    ? 'पहिलो पोस्ट बनाउनुहोस्'
                    : 'Create your first post'}
              </b>
              <ArrowRight className="ml-auto" size={18} />
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
function ProfileEditor({ consumer = false }: { consumer?: boolean }) {
  const { profile, role, update } = useApp();
  const [name, setName] = useState(profile.name);
  const [url, setUrl] = useState(profile.avatar);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const pristine = name === profile.name && url === profile.avatar;
  const invalid = !!url && !url.startsWith('/art/') && !validUrl(url);
  useDirty(!pristine);
  async function save() {
    setBusy(true);
    await wait();
    update((d) => {
      const p = consumer ? d.shop.profile : role === 'CREATOR' ? d.creator.profile : d.work.profile;
      p.name = name.trim();
      p.avatar = url.trim();
      if (consumer) p.business = p.name;
    }, 'Profile saved');
    setName(name.trim());
    setUrl(url.trim());
    setSaved(true);
    setBusy(false);
  }
  return (
    <Panel title="Profile" action={<Pill>{label(role)}</Pill>}>
      <div className="flow">
        <div className="row">
          <Avatar name={name} src={url} size={68} />
          <div>
            <h3>{name || profile.name}</h3>
            <small>Member since {fmt(profile.created)}</small>
          </div>
        </div>
        <Field
          label="Avatar URL"
          helper="Paste an image URL; uploads are coming soon."
          error={invalid ? 'Enter an image URL starting with https:// or http://.' : ''}
        >
          <input placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
        </Field>
        <div className="grid-two">
          <Field label={consumer ? 'Display name' : 'Name'}>
            <input maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Email" counter={<LockKeyhole size={14} />}>
            <input value={profile.email} readOnly />
          </Field>
        </div>
        {pristine && saved && <small className="text-emerald-800">Your profile is up to date.</small>}
        <div className="actions">
          <Button
            disabled={pristine || invalid || !name.trim()}
            title={pristine ? 'No unsaved changes' : 'Save profile'}
            onClick={save}
            busy={busy ? 'Saving…' : ''}
          >
            {consumer ? 'Save profile' : 'Save changes'}
          </Button>
          <Button
            variant="outline"
            disabled={pristine}
            title={pristine ? 'No unsaved changes' : 'Discard your changes'}
            onClick={() => {
              setName(profile.name);
              setUrl(profile.avatar);
            }}
          >
            Discard
          </Button>
        </div>
      </div>
    </Panel>
  );
}
function WorkspaceEditor() {
  const { ws, role, mutate } = useApp();
  const [p, set] = useState(ws.profile);
  const [busy, setBusy] = useState(false);
  const pristine = JSON.stringify(p) === JSON.stringify(ws.profile);
  useDirty(!pristine);
  return (
    <Panel title="Workspace details">
      <form
        className="flow"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          await wait();
          mutate((w) => {
            w.profile = p;
          }, 'Workspace details saved');
          setBusy(false);
        }}
      >
        <WorkspaceFields value={p} role={role} set={set} />
        <div className="actions">
          <Button
            disabled={pristine || !p.business.trim() || !p.town.trim()}
            title={pristine ? 'No unsaved changes' : 'Complete your workspace details'}
            type="submit"
            busy={busy ? 'Saving…' : ''}
          >
            Save workspace details
          </Button>
          <Button
            disabled={pristine}
            title={pristine ? 'No unsaved changes' : 'Discard edits'}
            onClick={() => set(ws.profile)}
            variant="outline"
          >
            Discard
          </Button>
        </div>
      </form>
    </Panel>
  );
}
const subs: [string, LucideIcon][] = [
  ['Profile', UserRound],
  ['Poster language', Languages],
  ['Workspace', Store],
  ['Automation', Bot],
  ['Account', LockKeyhole],
];
export function Settings() {
  const { ws, profile, mutate, logout, go, query, t } = useApp();
  const tab = subs.find((s) => s[0] === query.get('tab'))?.[0] || 'Profile';
  const rule = ws.automation;
  return (
    <>
      <Header title="Settings" sub="Manage your personal details and publishing preferences." />
      <div className="settings-grid">
        <nav className="settings-nav card" aria-label="Settings">
          {subs.map(([name, Icon]) => (
            <button
              key={name}
              aria-current={tab === name ? 'page' : undefined}
              onClick={() => go('/app/settings?tab=' + encodeURIComponent(name))}
            >
              <Icon size={18} />
              {t(name)}
            </button>
          ))}
        </nav>
        <div className="flow" key={tab}>
          {tab === 'Profile' ? (
            <ProfileEditor />
          ) : tab === 'Workspace' ? (
            <WorkspaceEditor />
          ) : tab === 'Poster language' ? (
            <Panel title="Poster language">
              <div className="flow">
                <p className="muted">Used by Studio for new posters and captions.</p>
                <div className="grid-two">
                  {languages.map((l) => (
                    <button
                      key={l.id}
                      className="option-card"
                      aria-pressed={profile.language === l.id}
                      onClick={() =>
                        mutate((w) => {
                          w.profile.language = l.id as Language;
                        }, 'Language preference saved')
                      }
                    >
                      <div className="spread">
                        <b>{l.label}</b>
                        <span className="choice-check">
                          {profile.language === l.id && <Check size={15} />}
                        </span>
                      </div>
                      <h3>{l.id === 'ne' ? 'दशैंको विशेष अफर' : 'A special Dashain offer'}</h3>
                    </button>
                  ))}
                </div>
              </div>
            </Panel>
          ) : tab === 'Automation' ? (
            <Panel title="Automation">
              <div className="flow">
                <p>
                  <b>{rule.mode}</b> · {rule.frequency} posts per week
                </p>
                <p>
                  {rule.days.join(' · ')} · {rule.start} – {rule.end}
                </p>
                <p>{rule.paused ? 'Paused' : 'Posting plan saved'}</p>
                <InlineLink href="/app/automation">Open automation</InlineLink>
              </div>
            </Panel>
          ) : (
            <Panel title="Account">
              <div className="flow">
                <div>
                  <b>{profile.email}</b>
                  <p className="muted">Email and password</p>
                </div>
                <InlineLink href="/app/accounts">Manage connected accounts</InlineLink>
                <div>
                  <Button icon={LogOut} variant="outline" onClick={() => logout()}>
                    Sign out
                  </Button>
                </div>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
export function Preferences() {
  const { data, update, logout } = useApp();
  const [shop, setShop] = useState(data.shop);
  const [busy, setBusy] = useState(false);
  const get = (s: Shopper) => JSON.stringify([s.profile.town, s.channel, s.interests]);
  const pristine = get(shop) === get(data.shop);
  useDirty(!pristine);
  async function save() {
    setBusy(true);
    await wait();
    update((d) => {
      d.shop.profile.town = shop.profile.town;
      d.shop.channel = shop.channel;
      d.shop.interests = shop.interests;
    }, 'Feed preferences saved');
    setBusy(false);
  }
  return (
    <div className="pref-wrap">
      <Header title="Your preferences" sub="Choose what you’d like to see in your local feed." />
      <div className="flow">
        <ProfileEditor consumer />
        <Panel title="Feed preferences">
          <div className="flow">
            <InterestFields shop={shop} set={setShop} />
            <div className="actions">
              <Button
                disabled={pristine || !shop.interests.length}
                title={pristine ? 'No unsaved changes' : 'Choose at least one interest'}
                busy={busy ? 'Saving…' : ''}
                onClick={save}
              >
                Save preferences
              </Button>
              <Button
                variant="outline"
                disabled={pristine}
                title={pristine ? 'No unsaved changes' : 'Discard your edits'}
                onClick={() => setShop(data.shop)}
              >
                Discard
              </Button>
            </div>
          </div>
        </Panel>
        <div>
          <Button icon={LogOut} variant="outline" onClick={() => logout()}>
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}
