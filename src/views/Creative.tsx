'use client';
import { useState } from 'react';
import { Bookmark, ChevronLeft, ChevronRight, Heart, MessageCircle, Send } from 'lucide-react';
import { Avatar, IconButton, MediaView, PlatformMark, Tabs, Wing, cx } from '@/ui/kit';
import type { Account, Creative, MediaItem } from '@/services/core';
import './creative.css';

export function Poster({
  art,
  name = 'Himalayan Threads',
  className = '',
}: {
  art: Creative;
  name?: string;
  className?: string;
}) {
  return (
    <div className={cx('poster-frame', art.inv ? 'poster-red' : 'poster-cream', className)}>
      <div className="poster-keyline">
        <div className="poster-identity">
          <Wing size={25} />
          <span>{name}</span>
        </div>
        <div className="poster-type">
          <div className="poster-kicker">✦ &nbsp; {art.eyebrow} &nbsp; ✦</div>
          <div className={cx('poster-title', art.headline.length > 30 && 'shrink-type')}>
            {art.headline}
          </div>
          <div className={cx('poster-value', art.value.length > 7 && 'shrink-type')}>{art.value}</div>
          <div className="poster-unit">{art.unit}</div>
        </div>
        <div className="poster-bottom">✦ &nbsp; काठमाडौं &nbsp; • &nbsp; NEPAL &nbsp; ✦</div>
      </div>
    </div>
  );
}
export function Gallery({
  items,
  alt,
  cls = '',
}: {
  items: (MediaItem | string)[];
  alt: string;
  cls?: string;
}) {
  const [pos, setPos] = useState(0);
  const n = items.length;
  const i = Math.min(n - 1, pos);
  if (!n) return null;
  return (
    <div className={cx('carousel', cls)}>
      <MediaView key={i} item={items[i]} alt={`${alt} · ${i + 1} of ${n}`} controls />
      {n > 1 && (
        <>
          <span className="carousel-count">
            {i + 1}/{n}
          </span>
          <IconButton
            label="Previous media"
            className="car-prev"
            icon={ChevronLeft}
            onClick={() => setPos((i - 1 + n) % n)}
          />
          <IconButton
            label="Next media"
            className="car-next"
            icon={ChevronRight}
            onClick={() => setPos((i + 1) % n)}
          />
          <div className="dots">
            {items.map((_, j) => (
              <button
                key={j}
                onClick={() => setPos(j)}
                aria-pressed={i === j}
                aria-label={'Media ' + (j + 1)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
export function SocialPreview({
  accounts,
  items,
  caption,
  name,
}: {
  accounts: Account[];
  items: MediaItem[];
  caption: string;
  name: string;
}) {
  const [active, choose] = useState('');
  const [full, setFull] = useState(false);
  const a = accounts.find((acc) => acc.platform === active) || accounts[0];
  const choices = Array.from(new Set(accounts.map((acc) => acc.platform)));
  if (!a)
    return (
      <div className="preview-caption">
        <div className="eyebrow">Caption preview</div>
        <p>{caption || 'Your caption will appear here.'}</p>
      </div>
    );
  const text = (
    <p className="social-text">
      {a.platform === 'Instagram' && <b>{a.handle} </b>}
      {caption.length > 150 && !full ? caption.slice(0, 150) : caption}
      {caption.length > 150 && (
        <button className="muted ml-1" onClick={() => setFull(!full)}>
          {full ? 'Show less' : '… more'}
        </button>
      )}
    </p>
  );
  return (
    <div className="social-preview">
      <Tabs label="Platform preview" value={a.platform} options={choices} onChange={choose} />
      <div className="social-frame">
        <div className="row">
          <Avatar name={a.name} src={a.avatar} size={34} />
          <b className="flex-1 clip">{a.platform === 'Facebook' ? a.name : a.handle || name}</b>
          <PlatformMark platform={a.platform} />
        </div>
        {a.platform === 'Facebook' && text}
        <Gallery items={items} alt={name} />
        {a.platform === 'Instagram' && (
          <>
            <div aria-hidden="true" className="row">
              <Heart size={18} />
              <MessageCircle size={18} />
              <Send size={18} />
              <Bookmark className="ml-auto" size={18} />
            </div>
            {text}
          </>
        )}
      </div>
    </div>
  );
}
export function EmptyPoster() {
  return (
    <div className="empty-poster">
      <div>
        <div className="paper-stack">
          <div />
          <div />
          <div>
            <Wing size={42} />
            <span />
            <span />
          </div>
        </div>
        <p>Your poster concept will appear here.</p>
      </div>
    </div>
  );
}
