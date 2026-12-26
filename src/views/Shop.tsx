'use client';
import { useState } from 'react';
import {
  Bookmark,
  Check,
  Compass,
  Flower2,
  MapPin,
  Plus,
  SlidersHorizontal,
  UsersRound,
  X,
} from 'lucide-react';
import { categories, festivals, fmt, notice, relative, today } from '@/services/core';
import { discovery, type Author, type Entry } from '@/services/discovery';
import { wait } from '@/services/preview';
import {
  Avatar,
  Button,
  Empty,
  Header,
  InlineLink,
  Panel,
  Pill,
  SearchBox,
  toggleItem,
  useDebounce,
} from '@/ui/kit';
import { useApp } from '@/ui/state';
import { Gallery } from './Creative';
import { Preferences } from './Profile';
import './shop.css';

function Follow({ author: a, manage = false }: { author: Author; manage?: boolean }) {
  const { data, update } = useApp();
  const active = data.shop.following.includes(a.id);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    await wait(180);
    update(
      (d) => {
        d.shop.following = toggleItem(d.shop.following, a.id);
        if (a.id === d.work.profile.id && !active)
          d.notices.unshift(
            notice(
              'BUSINESS',
              'New follower',
              d.shop.profile.name + ' followed ' + a.name,
              undefined,
              'social',
            ),
          );
      },
      (active ? 'Unfollowed ' : 'Following ') + a.name,
      active
        ? {
            label: 'Undo',
            run: () =>
              update((d) => {
                if (!d.shop.following.includes(a.id)) d.shop.following.push(a.id);
              }, 'Following ' + a.name),
          }
        : undefined,
    );
    setBusy(false);
  }
  return (
    <Button
      variant={active ? 'outline' : 'soft'}
      size="sm"
      aria-pressed={active}
      icon={active && !manage ? Check : active ? undefined : Plus}
      busy={busy ? (active ? 'Removing…' : 'Following…') : ''}
      onClick={toggle}
    >
      {active ? (manage ? 'Unfollow' : 'Following') : 'Follow'}
    </Button>
  );
}
function FeedCard({ entry, choose }: { entry: Entry; choose: (category: string) => void }) {
  const { data, update, go, t } = useApp();
  const a = entry.author;
  const [full, setFull] = useState(false);
  const saved = data.shop.saved.includes(entry.id);
  function save() {
    update(
      (d) => {
        d.shop.saved = toggleItem(d.shop.saved, entry.id);
        if (!saved && a.id === d.work.profile.id)
          d.notices.unshift(
            notice(
              'BUSINESS',
              'A post was saved',
              'Someone saved your post.',
              '/app/posts?post=' + entry.id,
              'social',
            ),
          );
      },
      saved ? 'Removed from saved' : 'Saved to your collection',
      saved
        ? {
            label: 'Undo',
            run: () =>
              update((d) => {
                if (!d.shop.saved.includes(entry.id)) d.shop.saved.unshift(entry.id);
              }, 'Saved again'),
          }
        : { label: 'View saved', run: () => go('/saved') },
    );
  }
  const long = entry.caption.length > 215;
  return (
    <article className="feed-card card">
      <div className="feed-author">
        <Avatar size={45} name={a.name} src={a.avatar} />
        <div className="min-w-0 flex-1">
          <h3>{a.name}</h3>
          <small>
            {a.person !== a.name ? a.person + ' · ' : ''}
            {a.town} · {relative(entry.time)}
          </small>
        </div>
        <Follow author={a} />
      </div>
      <Gallery items={entry.media} alt={`${a.name} · ${a.category}`} />
      <p className="feed-copy">
        {long && !full ? entry.caption.slice(0, 215).trimEnd() + '…' : entry.caption}
        {long && (
          <button className="text-link ml-2" onClick={() => setFull(!full)}>
            {full ? 'Show less' : 'Read more'}
          </button>
        )}
      </p>
      <div className="spread feed-foot">
        <button className="chip" onClick={() => choose(a.category)}>
          {a.category}
        </button>
        <button aria-pressed={saved} className="save-post" onClick={save}>
          <Bookmark size={21} fill={saved ? 'currentColor' : 'none'} />
          {t(saved ? 'Saved' : 'Save')}
        </button>
      </div>
    </article>
  );
}
function FeedRail({ following }: { following: Author[] }) {
  const { data } = useApp();
  const { profile, interests } = data.shop;
  return (
    <aside className="feed-rail flow">
      <Panel title="Your town" action={<InlineLink href="/preferences">Edit</InlineLink>}>
        <div className="row">
          <MapPin size={19} color="var(--red)" />
          {profile.town || 'Not selected'}
        </div>
        <div className="line my-5" />
        <div className="spread">
          <h3>Your interests</h3>
          <InlineLink href="/preferences">Edit</InlineLink>
        </div>
        <div className="actions mt-3">
          {interests.map((s) => (
            <Pill key={s}>{s}</Pill>
          ))}
        </div>
      </Panel>
      <Panel title="Upcoming festivals">
        {festivals
          .filter((f) => f.date >= today())
          .slice(0, 3)
          .map((f) => (
            <div className="list-line" key={f.date}>
              <div className="icon-tile">
                <Flower2 size={20} />
              </div>
              <div>
                <b>{f.name}</b>
                <small className="block">
                  {fmt(f.date, 'short')} · {f.ne}
                </small>
              </div>
            </div>
          ))}
      </Panel>
      {following.length > 0 && (
        <Panel title="Following" action={<InlineLink href="/following">Manage</InlineLink>}>
          <div className="row">
            {following.slice(0, 5).map((a) => (
              <Avatar key={a.id} name={a.name} src={a.avatar} size={34} />
            ))}
          </div>
        </Panel>
      )}
    </aside>
  );
}
function Following({ list }: { list: Author[] }) {
  const [term, setTerm] = useState('');
  const q = useDebounce(term);
  const results = list.filter((a) =>
    [a.name, a.person, a.category, a.town].join(' ').toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div className="pref-wrap">
      <Header
        title="Following"
        badge={<Pill>{list.length}</Pill>}
        sub="Creators and businesses you’ve chosen to keep up with."
      />
      <Panel>
        <SearchBox value={term} onChange={setTerm} placeholder="Search people and businesses" />
        <div className="mt-5">
          {results.length ? (
            results.map((a) => (
              <div className="list-line" key={a.id}>
                <Avatar name={a.name} src={a.avatar} size={43} />
                <div className="flex-1 min-w-0">
                  <div className="actions">
                    <b>{a.name}</b>
                    <Pill>{a.kind}</Pill>
                  </div>
                  <small>
                    {a.category} · {a.town}
                  </small>
                </div>
                <Follow author={a} manage />
              </div>
            ))
          ) : (
            <Empty
              icon={UsersRound}
              title={list.length ? 'No matches' : 'You’re not following anyone yet'}
            >
              {list.length ? (
                <Button onClick={() => setTerm('')}>Clear search</Button>
              ) : (
                <Button href="/feed">Explore your feed</Button>
              )}
            </Empty>
          )}
        </div>
      </Panel>
    </div>
  );
}
export default function Shop() {
  const { data, path, profile, go, t } = useApp();
  const { authors, entries, saved } = discovery(data);
  const following = authors.filter((a) => data.shop.following.includes(a.id));
  const isSaved = path === '/saved';
  const [category, setCategory] = useState(isSaved ? 'All' : 'For you');
  const [near, setNear] = useState(false);
  const [limit, setLimit] = useState(4);
  const [busy, setBusy] = useState(false);
  if (path === '/following') return <Following list={following} />;
  if (path === '/preferences') return <Preferences />;
  const list = (isSaved ? saved : entries).filter(
    (e) =>
      (!near || e.author.town.toLowerCase() === profile.town.toLowerCase()) &&
      (category === 'For you'
        ? data.shop.interests.includes(e.author.category) || data.shop.following.includes(e.author.id)
        : category === 'All' || category === e.author.category),
  );
  function choose(s: string) {
    setCategory(s);
    setLimit(4);
    document.getElementById('main-scroll')?.scrollTo(0, 0);
  }
  const filters = isSaved
    ? Array.from(new Set([...data.shop.interests, ...saved.map((e) => e.author.category)]))
    : categories;
  const title = isSaved ? 'Saved' : 'Your local feed';
  const filterActive = near || category !== (isSaved ? 'All' : 'For you');
  return (
    <div className="feed-layout">
      <div className="feed-center">
        <Header
          title={title}
          badge={isSaved && <Pill>{saved.length}</Pill>}
          sub={
            isSaved
              ? 'Posts you’ve tucked away for later.'
              : `Offers and stories from ${profile.town || 'Nepal'} and beyond.`
          }
          actions={
            !isSaved && (
              <Button icon={SlidersHorizontal} href="/preferences" variant="outline">
                Tune feed
              </Button>
            )
          }
        />
        <div className="feed-filters x-scroll">
          {filterActive && (
            <button
              className="chip"
              onClick={() => {
                setNear(false);
                choose(isSaved ? 'All' : 'For you');
              }}
            >
              <X size={14} />
              Clear
            </button>
          )}
          {!isSaved && (
            <>
              <button
                className="chip"
                onClick={() => choose('For you')}
                aria-pressed={category === 'For you'}
              >
                {t('For you')}
              </button>
              <button
                className="chip"
                aria-pressed={near}
                onClick={() => (profile.town ? setNear(!near) : go('/preferences'))}
              >
                <MapPin size={15} />
                {t('Near me')}
              </button>
            </>
          )}
          {(isSaved ? ['All', ...filters] : [...filters, 'All']).map((c) => (
            <button key={c} className="chip" aria-pressed={category === c} onClick={() => choose(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="flow">
          {list.length ? (
            list.slice(0, limit).map((e) => <FeedCard key={e.id} entry={e} choose={choose} />)
          ) : (
            <Panel>
              <Empty
                icon={isSaved ? Bookmark : Compass}
                title={
                  isSaved
                    ? saved.length
                      ? 'Nothing saved in this category'
                      : 'Nothing saved yet'
                    : 'Your feed is quiet'
                }
                sub={
                  isSaved
                    ? 'Save an offer by tapping the bookmark.'
                    : 'Try different interests or explore all local stories.'
                }
              >
                {isSaved ? (
                  <Button href="/feed">Browse your feed</Button>
                ) : (
                  <>
                    <Button href="/preferences">Tune your feed</Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        choose('All');
                        setNear(false);
                      }}
                    >
                      Browse all categories
                    </Button>
                  </>
                )}
              </Empty>
            </Panel>
          )}
          {limit < list.length ? (
            <Button
              variant="outline"
              busy={busy ? 'Loading…' : ''}
              onClick={async () => {
                setBusy(true);
                await wait(280);
                setLimit(limit + 4);
                setBusy(false);
              }}
            >
              Load more posts
            </Button>
          ) : (
            !!list.length && <p className="muted text-center py-4">You’re all caught up.</p>
          )}
        </div>
      </div>
      <FeedRail following={following} />
    </div>
  );
}
