'use client';
import { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  CircleCheck,
  Clock3,
  Copy,
  Eye,
  Image,
  Maximize2,
  PencilLine,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useApp, useDirty } from '@/ui/state';
import {
  Alert,
  Avatar,
  Button,
  Empty,
  Field,
  Header,
  IconButton,
  InlineLink,
  MediaView,
  Menu,
  Meter,
  Modal,
  Panel,
  Pill,
  Skeleton,
  Status,
  Tabs,
  cx,
  toggleItem,
} from '@/ui/kit';
import {
  DAY,
  ago,
  at,
  tooSoon,
  canUse,
  editable,
  expired,
  fmt,
  generate,
  instant,
  languages,
  local,
  notice,
  problem,
  targetAccounts,
  starterFor,
  today,
  uid,
  when,
  type Creative,
  type Language,
  type Post,
} from '@/services/core';
import { wait } from '@/services/preview';
import { ConnectDrawer, MediaLibrary } from './Library';
import { EmptyPoster, Poster, SocialPreview } from './Creative';
import './studio.css';

const starters = [
  ['offer', 'Offer'],
  ['arrival', 'New arrival'],
  ['dashain', 'Festival'],
  ['event', 'Event'],
  ['announcement', 'Announcement'],
];
const modes = [
  ['DRAFT', 'Save as draft', PencilLine],
  ['SCHEDULED', 'Schedule', Clock3],
  ['PUBLISHED', 'Publish now', Send],
] as const;
const actions = {
  DRAFT: ['Save draft', 'Save changes', 'Saving…', 'Draft saved'],
  SCHEDULED: ['Schedule post', 'Save and schedule', 'Scheduling…', 'Post scheduled'],
  PUBLISHED: ['Publish now', 'Save and publish', 'Publishing…', 'Post published'],
} as const;
type Mode = keyof typeof actions;
export default function Studio() {
  const { ws, path, query, go, profile, plan, ask, mutate, role, copy, t } = useApp();
  const postId = path.split('/')[3];
  const post = ws.posts.find((p) => p.id === postId);
  const locked = !!post && !editable(post);
  const initialDate = query.get('date') || '';
  const [brief, setBrief] = useState(post?.brief || starterFor(query.get('template') || '', role) || '');
  const [lang, setLang] = useState<Language>(post?.language || profile.language);
  const [variant, setVariant] = useState(post?.creative?.inv === false ? 1 : 0);
  const [art, setArt] = useState<Creative | undefined>(post?.creative);
  const [caption, setCaption] = useState(post?.caption || '');
  const [targets, setTargets] = useState<string[]>(post?.targets || []);
  const [media, setMedia] = useState<string[]>(
    post?.media || ws.media.filter((m) => m.id === query.get('media')).map((m) => m.id),
  );
  const [mode, setMode] = useState<Mode>(initialDate && ws.used < plan.posts ? 'SCHEDULED' : 'DRAFT');
  const [date, setDate] = useState(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(initialDate) ? initialDate : '');
  const [tab, setTab] = useState('Poster');
  const [overlay, setOverlay] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);
  const [done, setDone] = useState<Post>();
  const [changed, setChanged] = useState(false);
  const [copied, setCopied] = useState(false);
  const clearDirty = useDirty(changed && !done && !locked);
  const textarea = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = textarea.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = Math.min(360, Math.max(128, el.scrollHeight + 3)) + 'px';
    }
  }, [brief]);
  const accounts = ws.accounts.filter((a) => targets.includes(a.id));
  const files = ws.media.filter((m) => media.includes(m.id));
  const quota = ws.used >= plan.posts;
  const remaining = Math.max(plan.posts - ws.used, 0);
  const generating = busy === 'generate' || busy === 'another';
  const scheduled = date && !isNaN(Date.parse(date)) ? instant(date) : '';
  const dateError =
    mode !== 'SCHEDULED'
      ? ''
      : !scheduled
        ? 'Pick a date and time'
        : tooSoon(scheduled)
          ? 'Schedule at least 5 minutes from now'
          : '';
  const monday = (8 - new Date(today()).getUTCDay()) % 7 || 7;
  const close = () => setOverlay('');
  const mark = () => {
    setChanged(true);
    setError('');
  };
  const jump = (i: number) => {
    setStep(i);
    document.getElementById('studio-step-' + i)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  async function create(newLang = lang, another = false) {
    if (!brief.trim() || busy || locked) return;
    if (
      caption &&
      caption !== art?.caption &&
      !(await ask({
        title: 'Replace your edited caption?',
        body: 'This will replace your caption with a new generated version.',
        confirm: 'Replace caption',
        cancel: 'Keep editing',
      }))
    )
      return;
    setLang(newLang);
    mark();
    setBusy(another ? 'another' : 'generate');
    const v = another ? 1 - variant : variant;
    setVariant(v);
    await wait(660);
    try {
      const next = generate(brief, newLang, v, profile.business);
      setArt(next);
      setCaption(next.caption);
      setTab('Poster');
      setStep(1);
      if (!another) setTimeout(() => jump(1), 70);
    } catch {
      setError('Couldn’t generate this version. Try again.');
    } finally {
      setBusy('');
    }
  }
  function changeLanguage(v: string) {
    if (v === lang) return;
    if (art && brief.trim()) void create(v as Language);
    else {
      setLang(v as Language);
      mark();
    }
  }
  async function remove() {
    if (
      !(await ask({
        title: 'Delete draft?',
        body: 'This draft and its targets will be permanently removed.',
        confirm: 'Delete draft',
        danger: true,
        loading: 'Deleting…',
      }))
    )
      return;
    mutate((w) => {
      w.posts = w.posts.filter((p) => p.id !== postId);
    }, 'Draft deleted');
    clearDirty();
    go('/app/posts', true, true);
  }
  async function save(as: Mode) {
    if (busy || locked) return;
    setError('');
    if (!brief.trim() && !caption.trim()) {
      setError('Write a brief or caption first.');
      jump(0);
      return;
    }
    if (as !== 'DRAFT') {
      if (quota) {
        setError('Your monthly post allowance has been used. Save a draft or view plans.');
        return;
      }
      if (!accounts.length || accounts.length > 20) {
        setError('Select at least one active account under Post to.');
        return;
      }
      if (accounts.some((a) => !canUse(a))) {
        setError('Remove paused accounts or reconnect expired profiles.');
        return;
      }
      if (as === 'SCHEDULED' && (!scheduled || tooSoon(scheduled))) {
        setError(dateError || 'Schedule at least 5 minutes from now');
        return;
      }
      if (
        as === 'PUBLISHED' &&
        !(await ask({
          title: `Publish to ${accounts.length} account${accounts.length > 1 ? 's' : ''} now?`,
          body: `This uses 1 post from your monthly quota. ${remaining} remaining before publishing. In this preview, delivery is simulated.`,
          confirm: 'Publish now',
        }))
      )
        return;
    }
    const text = (caption || brief).trim();
    if (!text) return setError('Enter a caption or brief.');
    setBusy(as);
    await wait(390);
    const p: Post = {
      id: post?.id || uid(),
      created: post?.created || ago(0),
      scheduled: as === 'SCHEDULED' ? scheduled : undefined,
      published: as === 'PUBLISHED' ? ago(0) : undefined,
      brief: brief.trim(),
      language: lang,
      creative: art,
      caption: text,
      media,
      targets,
      status: as,
      title: ((brief || text).trim().split(/[.।!\n]/)[0] || text).slice(0, 68),
    };
    mutate((w, d) => {
      w.posts = [p, ...w.posts.filter((x) => x.id !== p.id)];
      if (as !== 'DRAFT') {
        w.used++;
        d.notices.unshift(
          notice(
            role,
            actions[as][3],
            p.title + (p.scheduled ? ' · ' + when(p.scheduled) : ''),
            '/app/posts?post=' + p.id,
            'post',
          ),
        );
      }
    });
    setChanged(false);
    clearDirty();
    setBusy('');
    setDone(p);
  }
  function retry() {
    if (!post) return;
    mutate((w, d) => {
      const p = w.posts.find((x) => x.id === post.id)!;
      if (!targetAccounts(w, p).some(canUse)) return;
      p.status = 'PUBLISHED';
      p.error = undefined;
      p.published = ago(0);
      d.notices.unshift(notice(role, 'Post published', p.title, '/app/posts?post=' + p.id, 'post'));
    }, 'Preview delivery retried');
    go('/app/posts?post=' + post.id, true, true);
  }
  const again = (
    <Button
      variant="outline"
      icon={RefreshCw}
      onClick={() => create(lang, true)}
      disabled={!brief.trim() || !!busy}
      busy={busy === 'another' ? 'Generating…' : ''}
    >
      Try another version
    </Button>
  );
  const preview = (
    <SocialPreview
      accounts={accounts}
      items={files}
      caption={caption || brief}
      name={profile.business}
    />
  );
  if (postId && !post)
    return (
      <Panel>
        <Empty title="Post not found" sub="This post may have been deleted.">
          <Button href="/app/posts">Back to posts</Button>
        </Empty>
      </Panel>
    );
  if (locked && post)
    return (
      <>
        <Header
          title="View post"
          back="/app/posts"
          badge={<Status value={post.status} />}
          actions={<Button href="/app/posts">Back to posts</Button>}
        />
        <div className="flow">
          <Alert
            action={
              problem(post) ? (
                <Button
                  size="sm"
                  onClick={retry}
                  disabled={!accounts.some(canUse)}
                  title="An active target is required"
                >
                  Retry post
                </Button>
              ) : undefined
            }
          >
            This post is {post.status.toLowerCase().replaceAll('_', ' ')} and can no longer be edited.
          </Alert>
          <div className="grid-two">
            <Panel title="Post details">
              <div className="flow">
                <p className="whitespace-pre-wrap">{post.caption}</p>
                <small>{post.scheduled && when(post.scheduled)}</small>
                {art && <Poster art={art} name={profile.business} />}
                <InlineLink href={'/app/posts?post=' + post.id}>Open delivery details</InlineLink>
              </div>
            </Panel>
            <Panel title="Preview">{preview}</Panel>
          </div>
        </div>
      </>
    );
  return (
    <>
      <Header
        title={post ? 'Edit post' : t('Create a post', 'पोस्ट बनाउनुहोस्')}
        badge={post && <Status value={post.status} />}
        back="/app/posts"
        actions={
          <>
            <Button
              variant="outline"
              icon={Eye}
              disabled={!brief && !caption && !files.length}
              title="Add a brief, caption or media to preview"
              onClick={() => setOverlay('preview')}
            >
              Preview
            </Button>
            {post && (
              <Menu items={[{ name: 'Delete draft', icon: Trash2, danger: true, run: remove }]} />
            )}
          </>
        }
      />
      <div className="step-rail" aria-label="Studio steps">
        {['Brief', 'Create', 'Publish'].map((label, i) => (
          <button
            key={i}
            aria-current={i === step ? 'step' : undefined}
            type="button"
            className={cx((i <= step || (i === 0 && !!brief)) && 'step-active')}
            onClick={() => jump(i)}
          >
            <span>{i < step ? <Check size={15} /> : i + 1}</span>
            {t(label)}
          </button>
        ))}
      </div>
      <div className="studio-layout">
        <div className="flow studio-left">
          <Panel
            title="What do you want to promote?"
            id="studio-step-0"
            className="brief-card"
            action={
              <Tabs label="Post language" value={lang} options={languages} onChange={changeLanguage} />
            }
          >
            <div className="flow">
              <div className="brief-input">
                <textarea
                  ref={textarea}
                  disabled={generating}
                  aria-label="What do you want to promote?"
                  placeholder={
                    lang === 'ne'
                      ? 'जस्तै: दशैंमा हातले बुनेका साडीमा २०% छुट…'
                      : 'e.g. Dashain offer: 20% off all handwoven sarees…'
                  }
                  rows={4}
                  maxLength={5000}
                  value={brief}
                  onChange={(e) => {
                    setBrief(e.target.value);
                    mark();
                  }}
                />
                <div className="spread">
                  <button
                    disabled={!brief}
                    onClick={() => {
                      setBrief('');
                      mark();
                    }}
                    title={brief ? 'Clear brief' : 'The brief is empty'}
                  >
                    {t('Clear')}
                  </button>
                  <span>{brief.length.toLocaleString()} / 5,000</span>
                </div>
              </div>
              <div className="actions starter-chips">
                {starters.map(([key, label]) => (
                  <button
                    type="button"
                    className="chip"
                    key={key}
                    onClick={() => {
                      setBrief((s) =>
                        [s.trimEnd(), starterFor(key, role)].filter(Boolean).join('\n').slice(0, 5000),
                      );
                      mark();
                      textarea.current?.focus();
                    }}
                  >
                    {t(label)}
                  </button>
                ))}
              </div>
              <div className="actions">
                <Button
                  icon={Sparkles}
                  disabled={!!busy || !brief.trim()}
                  title={
                    !brief.trim() ? 'Write a brief first' : 'Generate a structured poster and caption'
                  }
                  onClick={() => create()}
                  busy={busy === 'generate' ? 'Generating…' : ''}
                >
                  Generate post
                </Button>
                {art && again}
              </div>
            </div>
          </Panel>
          <Panel
            id="studio-step-1"
            title="Creative"
            action={
              art ? (
                <Pill tone="red-tint">
                  {t('Version', 'संस्करण')} {variant ? 'B' : 'A'}
                </Pill>
              ) : (
                <Pill>Poster concept</Pill>
              )
            }
          >
            <div className="studio-tabs">
              <Tabs value={tab} options={['Poster', 'Caption']} onChange={setTab} />
            </div>
            {generating ? (
              <div className="creative-edit">
                <div className="bone aspect-4/5" />
                <Skeleton small />
              </div>
            ) : (
              <div className={'creative-edit ' + (tab === 'Poster' ? 'show-art' : 'show-text')}>
                <div className="poster-pane">
                  {art ? (
                    <>
                      <div className="studio-poster">
                        <Poster art={art} name={profile.business} />
                        <IconButton
                          className="expand-art"
                          icon={Maximize2}
                          label="Fullscreen"
                          onClick={() => setOverlay('poster')}
                        />
                      </div>
                      <Button
                        className="w-full mt-2"
                        size="sm"
                        icon={Copy}
                        variant="ghost"
                        onClick={() =>
                          copy(
                            [art.eyebrow, art.headline, art.value, art.unit].join('\n'),
                            'Poster text copied',
                          )
                        }
                      >
                        Copy poster text
                      </Button>
                    </>
                  ) : (
                    <EmptyPoster />
                  )}
                </div>
                <div className="flow caption-pane">
                  <Field
                    label="Caption"
                    counter={caption.length + ' / 5,000'}
                    helper="This caption is what gets published."
                  >
                    <textarea
                      value={caption}
                      maxLength={5000}
                      onChange={(e) => {
                        setCaption(e.target.value);
                        mark();
                      }}
                      rows={8}
                      placeholder="Generate or write your caption…"
                    />
                  </Field>
                  <div className="actions">
                    <Button
                      variant="outline"
                      icon={copied ? Check : Copy}
                      size="sm"
                      disabled={!caption}
                      title="Add a caption to copy"
                      onClick={() => {
                        copy(caption, 'Caption copied');
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1800);
                      }}
                    >
                      {copied ? 'Copied' : 'Copy caption'}
                    </Button>
                    {art && caption !== art.caption && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={RotateCcw}
                        onClick={() => {
                          setCaption(art.caption);
                          mark();
                        }}
                      >
                        Reset to generated
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
            <div className="concept-note">
              <Sparkles size={16} />
              Poster is a creative concept; attach media to publish an image. Poster export is coming
              soon.
            </div>
            {(art || caption) && (
              <div className="mt-4 flow">
                <div className="spread">
                  <h3>Post preview</h3>
                  <IconButton
                    label="Open preview"
                    icon={Maximize2}
                    onClick={() => setOverlay('preview')}
                  />
                </div>
                {preview}
              </div>
            )}
          </Panel>
        </div>
        <div className="flow studio-right" id="studio-step-2">
          <Panel title="Post to" action={<Pill>{targets.length}/20</Pill>}>
            <div className="flow">
              <small>{t('Choose where this goes.')}</small>
              {ws.accounts.length ? (
                <>
                  <div className="spread">
                    <button
                      className="text-link"
                      disabled={!ws.accounts.some(canUse)}
                      title="Select available active accounts"
                      onClick={() => {
                        setTargets(
                          ws.accounts
                            .filter(canUse)
                            .slice(0, 20)
                            .map((a) => a.id),
                        );
                        mark();
                      }}
                    >
                      {t('Select all active')}
                    </button>
                    <button
                      className="text-link"
                      disabled={!targets.length}
                      title={targets.length ? 'Clear selection' : 'No accounts selected'}
                      onClick={() => {
                        setTargets([]);
                        mark();
                      }}
                    >
                      {t('Clear')}
                    </button>
                  </div>
                  <div className="account-choices">
                    {ws.accounts.map((a) => {
                      const on = targets.includes(a.id);
                      return (
                        <button
                          className="account-choice"
                          key={a.id}
                          aria-pressed={on}
                          disabled={!on && (!canUse(a) || targets.length === 20)}
                          title={
                            !a.active
                              ? 'This account is paused'
                              : expired(a)
                                ? 'Token expired, reconnect'
                                : a.platform
                          }
                          onClick={() => {
                            setTargets(toggleItem(targets, a.id));
                            mark();
                          }}
                        >
                          <Avatar name={a.name} src={a.avatar} size={35} platform={a.platform} />
                          <span className="min-w-0 flex-1">
                            <b className="clip">{a.name}</b>
                            <small className="clip">@{a.handle}</small>
                          </span>
                          <span className="pick-circle">{on && <Check size={14} />}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <p>No accounts connected yet. You can still save a draft.</p>
              )}
              <Button
                variant={ws.accounts.length ? 'outline' : 'primary'}
                size="sm"
                icon={Plus}
                onClick={() => setOverlay('connect')}
              >
                Connect account
              </Button>
            </div>
          </Panel>
          <Panel title="Media" action={<Pill>{media.length}/10</Pill>}>
            <div className="flow">
              {files.length ? (
                <div className="attached">
                  {files.map((m) => (
                    <div key={m.id}>
                      <MediaView item={m} alt={m.name} />
                      <IconButton
                        icon={X}
                        size={14}
                        label={'Remove ' + m.name}
                        onClick={() => {
                          setMedia(toggleItem(media, m.id));
                          mark();
                        }}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <small>{t('No media selected')}</small>
              )}
              <div className="actions">
                <Button variant="outline" size="sm" icon={Image} onClick={() => setOverlay('library')}>
                  Choose media
                </Button>
                <button
                  className="text-link"
                  title={media.length >= 10 ? 'Choose up to ten media items' : 'Add from URL'}
                  disabled={media.length >= 10}
                  onClick={() => setOverlay('url')}
                >
                  {t('Add from URL')}
                </button>
              </div>
            </div>
          </Panel>
          <Panel title="When">
            <div className="flow">
              <div className="mode-list" role="group" aria-label="Posting mode">
                {modes.map(([key, title, Icon]) => (
                  <button
                    key={key}
                    aria-pressed={mode === key}
                    disabled={quota && key !== 'DRAFT'}
                    title={quota && key !== 'DRAFT' ? 'Upgrade to continue publishing' : title}
                    onClick={() => {
                      setMode(key);
                      mark();
                      setStep(2);
                    }}
                  >
                    <Icon size={18} />
                    {t(title)}
                    <span className="pick-circle ml-auto">{mode === key && <Check size={14} />}</span>
                  </button>
                ))}
              </div>
              {mode === 'SCHEDULED' && (
                <>
                  <Field label="Date and time" error={dateError} helper="Asia/Kathmandu, GMT+5:45">
                    <input
                      type="datetime-local"
                      value={date}
                      onChange={(e) => {
                        setDate(e.target.value);
                        mark();
                      }}
                    />
                  </Field>
                  <div className="actions starter-chips">
                    {[
                      ['Tomorrow 10:00', at(1)],
                      ['Tomorrow 18:00', at(1, '18:00')],
                      ['Next Monday 10:00', at(monday)],
                    ].map(([text, d]) => (
                      <button
                        key={text}
                        className="chip"
                        onClick={() => {
                          setDate(local(d));
                          mark();
                        }}
                      >
                        {t(text)}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div className="line" />
              <Meter value={ws.used} limit={plan.posts} label="Posts" reverse />
              <Meter value={ws.reels} limit={plan.reels} label="Reels" reverse />
              <div className="spread">
                <small>Resets {fmt(+new Date(ws.period) + 30 * DAY, 'short')}</small>
                <InlineLink href="/app/billing">View plans</InlineLink>
              </div>
              {quota && <Alert tone="warn">Publishing is locked. Upgrade or save a draft.</Alert>}
              <small>Preview workspace · Delivery to social networks is simulated.</small>
            </div>
          </Panel>
        </div>
      </div>
      <div className="studio-save">
        <div className="save-wrap">
          <div className="save-meta">
            <b>
              {t(
                `${targets.length} account${targets.length === 1 ? '' : 's'} · ${files.length} media`,
                `${targets.length} खाता · ${files.length} मिडिया`,
              )}
            </b>
            <small>
              {mode === 'SCHEDULED' && scheduled ? when(scheduled) + ' · ' : ''}
              {mode === 'DRAFT'
                ? t('No quota used', 'कोटा खर्च हुँदैन')
                : t('Uses 1 post · ' + remaining + ' left', '१ पोस्ट · ' + remaining + ' बाँकी')}
            </small>
          </div>
          <div className="actions">
            <Button variant="ghost" href="/app/posts">
              Cancel
            </Button>
            {mode !== 'DRAFT' && (
              <Button
                variant="outline"
                disabled={!!busy}
                onClick={() => save('DRAFT')}
                busy={busy === 'DRAFT' ? 'Saving…' : ''}
              >
                Save as draft
              </Button>
            )}
            <Button
              icon={mode === 'SCHEDULED' ? CalendarDays : mode === 'PUBLISHED' ? Send : Check}
              disabled={!!busy || (mode !== 'DRAFT' && quota)}
              title={quota && mode !== 'DRAFT' ? 'No remaining quota' : actions[mode][0]}
              onClick={() => save(mode)}
              busy={busy === mode ? actions[mode][2] : ''}
            >
              {actions[mode][post ? 1 : 0]}
            </Button>
          </div>
        </div>
        {error && (
          <Alert
            tone="error"
            action={
              <button className="text-link" onClick={() => jump(!brief ? 0 : 2)}>
                Review
              </button>
            }
          >
            {error}
          </Alert>
        )}
      </div>
      {overlay === 'connect' && (
        <ConnectDrawer
          close={close}
          onConnect={(a) => {
            if (canUse(a) && targets.length < 20) setTargets([...targets, a.id]);
            mark();
          }}
        />
      )}
      {(overlay === 'library' || overlay === 'url') && (
        <MediaLibrary
          close={close}
          startAdd={overlay === 'url'}
          picker={(ids) => {
            setMedia(ids);
            mark();
          }}
          initial={media}
        />
      )}
      {overlay === 'poster' && art && (
        <Modal title="Poster concept" onClose={close}>
          <Poster art={art} name={profile.business} />
        </Modal>
      )}
      {overlay === 'preview' && (
        <Modal title="Post preview" onClose={close}>
          <div className="flow">
            {preview}
            <small>
              Poster is a creative concept. Only your caption and attached media are included.
            </small>
          </div>
        </Modal>
      )}
      {done && (
        <Modal
          title={actions[done.status as Mode][3]}
          onClose={() => go('/app/posts', true, true)}
          size="narrow"
        >
          <div className="flow text-center">
            <div className="success-stamp">
              <CircleCheck size={42} />
            </div>
            <h2>{done.title}</h2>
            <p className="muted">
              {done.scheduled
                ? when(done.scheduled) + ' · Kathmandu'
                : done.status === 'DRAFT'
                  ? 'Your draft is ready when you are.'
                  : 'Published in this preview workspace.'}
            </p>
            <Button href={'/app/posts?post=' + done.id}>View post</Button>
            <Button variant="outline" onClick={() => go('/app/studio?new=' + uid(), true, true)}>
              Create another
            </Button>
            <Button
              variant="ghost"
              href={
                '/app/calendar' + (done.scheduled ? '?day=' + local(done.scheduled).slice(0, 10) : '')
              }
            >
              Open calendar
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
