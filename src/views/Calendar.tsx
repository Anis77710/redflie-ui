'use client';
import { useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flower2,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import {
  bs,
  festivals,
  fmt,
  local,
  postDay,
  postTime,
  targetAccounts,
  today,
  weekdays,
  type Post,
} from '@/services/core';
import { baseFilters, previewAdapter } from '@/services/preview';
import {
  Button,
  Empty,
  Header,
  IconButton,
  Panel,
  Pill,
  Status,
  Switch,
  Tabs,
  Targets,
  cx,
} from '@/ui/kit';
import { useApp } from '@/ui/state';
import { FilterPanel, PostDrawer } from './Posts';
import './publishing.css';

function CalendarPost({ p, open }: { p: Post; open: () => void }) {
  const { ws } = useApp();
  return (
    <div className="calendar-post">
      <div className="spread">
        <b className="row">
          <Clock3 size={15} />
          {fmt(postTime(p), 'time')}
        </b>
        <Status value={p.status} />
      </div>
      <p>{p.caption}</p>
      <div className="spread">
        <Targets accounts={targetAccounts(ws, p)} />
        <button className="text-link" onClick={open}>
          Open
        </button>
      </div>
    </div>
  );
}
export default function Calendar() {
  const { ws, query } = useApp();
  const [selected, setSelected] = useState(
    /^\d{4}-\d\d-\d\d$/.test(query.get('day') || '') && !isNaN(Date.parse(query.get('day') || ''))
      ? query.get('day')!
      : today(),
  );
  const [view, setView] = useState('Month');
  const [show, setShow] = useState(true);
  const [filter, setFilter] = useState(false);
  const [f, setF] = useState(baseFilters);
  const [detail, setDetail] = useState('');
  const [y, m] = selected.split('-').map(Number);
  const ym = selected.slice(0, 7);
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const days = Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) =>
    new Date(Date.UTC(y, m - 1, i - offset + 1)).toISOString().slice(0, 10),
  );
  const posts = previewAdapter
    .posts(ws, f)
    .data.filter((p) => ['PUBLISHED', 'SCHEDULED'].includes(p.status))
    .sort((a, b) => postTime(a).localeCompare(postTime(b)));
  const grouped = (date: string) => posts.filter((p) => postDay(p) === date);
  const agenda = days.filter((d) => d.startsWith(ym) && grouped(d).length);
  const marks = show ? festivals.filter((x) => x.date.startsWith(ym)) : [];
  const mark = marks.find((v) => v.date === selected);
  const post = ws.posts.find((p) => p.id === detail);
  const filtered = !!(f.account || f.platform || f.status);
  const change = (n: number) =>
    setSelected(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 10));
  const openDay = (d: string) => {
    setSelected(d);
    if (matchMedia('(max-width: 1000px)').matches)
      requestAnimationFrame(() =>
        document.getElementById('day-panel')?.scrollIntoView({ behavior: 'smooth' }),
      );
  };
  const addLink = (date: string, name = '') =>
    `/app/studio?date=${date}T10:00` +
    (name ? '&template=' + encodeURIComponent(name.toLowerCase()) : '');
  return (
    <>
      <Header
        title="Calendar"
        sub="Plan around your week and Nepal’s festivals."
        actions={
          <>
            <Button variant="outline" onClick={() => setSelected(today())}>
              Today
            </Button>
            <Tabs options={['Month', 'Agenda']} value={view} onChange={setView} label="Calendar view" />
            <Button href="/app/studio" icon={Plus}>
              New post
            </Button>
          </>
        }
      />
      <div className="calendar-layout">
        <Panel className="calendar-panel">
          <div className="calendar-toolbar spread flex-wrap">
            <div className="row">
              <IconButton
                icon={ChevronLeft}
                label="Previous month"
                className="outlined"
                onClick={() => change(-1)}
              />
              <h2>{fmt(selected, 'month')}</h2>
              <IconButton
                icon={ChevronRight}
                label="Next month"
                className="outlined"
                onClick={() => change(1)}
              />
            </div>
            <div className="actions">
              <Switch label="Show festivals" checked={show} onChange={setShow} />
              <span className="small">Show festivals</span>
              <Button
                variant={filtered ? 'soft' : 'outline'}
                size="sm"
                icon={SlidersHorizontal}
                onClick={() => setFilter(true)}
              >
                Filters
              </Button>
            </div>
          </div>
          {filtered && !agenda.length && (
            <div className="spread well mb-3">
              <span>No posts match these filters</span>
              <button className="text-link" onClick={() => setF(baseFilters)}>
                Clear filters
              </button>
            </div>
          )}
          {view === 'Month' ? (
            <>
              <div className="week-grid">
                {weekdays.map((d) => (
                  <span className="dow" key={d}>
                    {d}
                  </span>
                ))}
              </div>
              <div className="month-grid">
                {days.map((d) => {
                  const list = grouped(d),
                    festival = marks.find((v) => v.date === d);
                  return (
                    <button
                      onClick={() => openDay(d)}
                      key={d}
                      className={cx(
                        'day-cell',
                        !d.startsWith(ym) && 'other-month',
                        d === today() && 'today',
                      )}
                      aria-pressed={d === selected}
                      title={festival ? festival.name + ' · ' + festival.ne : fmt(d)}
                      aria-label={`${fmt(d)} ${festival?.name || ''} · ${list.length} posts`}
                    >
                      <span className="day-no">{+d.slice(8)}</span>
                      {festival && (
                        <span className="calendar-mark">
                          <Flower2 size={13} />
                          <span>{festival.name}</span>
                        </span>
                      )}
                      {list.slice(0, 3).map((p) => (
                        <span className={'cell-post ' + p.status} key={p.id}>
                          <Targets accounts={targetAccounts(ws, p).slice(0, 1)} size={12} />
                          <span>{local(postTime(p)).slice(11)}</span>
                        </span>
                      ))}
                      {list.length > 3 && <small>+{list.length - 3} more</small>}
                    </button>
                  );
                })}
              </div>
              <div className="actions mt-5">
                <Pill tone="info" dot>
                  Scheduled
                </Pill>
                <Pill tone="success" dot>
                  Published
                </Pill>
                {show && (
                  <Pill tone="warn" dot>
                    Festival
                  </Pill>
                )}
              </div>
            </>
          ) : agenda.length ? (
            agenda.map((d) => (
              <section className="agenda-section" key={d}>
                <h3>{fmt(d, 'long')}</h3>
                {grouped(d).map((p) => (
                  <CalendarPost p={p} key={p.id} open={() => setDetail(p.id)} />
                ))}
              </section>
            ))
          ) : (
            <Empty icon={CalendarDays} title="Nothing scheduled this month">
              <Button href={addLink(selected)}>Plan a post</Button>
            </Empty>
          )}
        </Panel>
        <aside className="flow">
          <Panel title={fmt(selected, 'long')} id="day-panel">
            <p className="muted -mt-2 mb-4">{bs(selected)}</p>
            {mark && (
              <div className="festival-mark">
                <Flower2 size={20} />
                {mark.name} · {mark.ne}
              </div>
            )}
            {grouped(selected).length ? (
              grouped(selected).map((p) => (
                <CalendarPost p={p} key={p.id} open={() => setDetail(p.id)} />
              ))
            ) : (
              <p className="muted my-6">Nothing scheduled on this day.</p>
            )}
            <Button variant="outline" href={addLink(selected)} icon={Plus} className="w-full">
              Add post on this day
            </Button>
          </Panel>
          {show && (
            <Panel title="Festivals this month">
              {marks.length ? (
                marks.map((f) => (
                  <div className="list-line" key={f.date}>
                    <span className="icon-tile">
                      <Flower2 size={20} />
                    </span>
                    <div className="flex-1">
                      <b>{f.name}</b>
                      <small className="block">
                        {fmt(f.date, 'short')} · {f.ne}
                      </small>
                    </div>
                    <IconButton
                      icon={Plus}
                      href={addLink(f.date, f.name)}
                      label={'Plan a post for ' + f.name}
                    />
                  </div>
                ))
              ) : (
                <p className="muted">No festivals on the calendar this month.</p>
              )}
            </Panel>
          )}
        </aside>
      </div>
      {filter && <FilterPanel calendar apply={setF} filters={f} close={() => setFilter(false)} />}
      {post && <PostDrawer post={post} close={() => setDetail('')} />}
    </>
  );
}
