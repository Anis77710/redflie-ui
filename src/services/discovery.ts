import { ago, face, getMedia, img, scene, type MediaItem } from './core';
import type { DocumentData } from './document';
export type Author = {
  id: string;
  name: string;
  person: string;
  town: string;
  category: string;
  kind: string;
  avatar: string;
};
export type Entry = {
  id: string;
  author: Author;
  caption: string;
  media: (string | MediaItem)[];
  time: string;
};
export const localAuthors: Author[] = [
  {
    id: 'u4',
    name: 'Patan Mo:Mo',
    person: 'Pratik Thapa',
    town: 'Lalitpur',
    category: 'Food',
    kind: 'Business',
    avatar: scene(0),
  },
  {
    id: 'u3',
    name: 'Wander with Sanjay',
    person: 'Sanjay Lama',
    town: 'Kathmandu',
    category: 'Travel',
    kind: 'Creator',
    avatar: face(3),
  },
  {
    id: 'u5',
    name: 'Courtyard Coffee',
    person: 'Nisha Pradhan',
    town: 'Lalitpur',
    category: 'Food',
    kind: 'Business',
    avatar: scene(2),
  },
  {
    id: 'u6',
    name: 'Clay Studio',
    person: 'Manish Maharjan',
    town: 'Bhaktapur',
    category: 'Handicrafts',
    kind: 'Business',
    avatar: scene(3),
  },
  {
    id: 'u11',
    name: 'Lalit Knits',
    person: 'Bina Shrestha',
    town: 'Lalitpur',
    category: 'Clothing',
    kind: 'Business',
    avatar: img(3),
  },
];
const stories = [
  'Weekend momo special! Two plates for the price of one. Find us just around the corner from Patan Durbar Square, between 12 and 3 pm.\n\nतातो मःमः र साथीहरूको साथ।',
  'Chasing the last light over Bhaktapur. Join me on Saturday for a slow photo walk through the squares and courtyards. Meet at the main gate at 4 pm. Bring your camera or just your phone. We’ll explore what makes these streets feel so alive at sunset.',
  'Coffee and a butter croissant for two. A fresh bake, a local roast and a sunny seat in our courtyard. Breakfast is served until 11 am.',
  'New pottery classes open for registration in Bhaktapur. Spend an afternoon learning to throw your first cup. Clay, firing and tea included.',
  'Our winter edit is here. Soft wraps, made slowly in Lalitpur. Come try the new shades and meet the people behind each stitch.',
];
const media = [[scene(0)], [scene(1), scene(0), scene(3)], [scene(2)], [scene(3)], [img(3), img(1)]];
export function discovery(d: DocumentData) {
  const w = d.work;
  const p = w.profile;
  const author: Author = {
    id: p.id,
    name: p.business,
    person: p.name,
    kind: 'Business',
    town: p.town,
    avatar: p.avatar || img(0),
    category: p.category,
  };
  const published: Entry[] = w.posts
    .filter((post) => post.status === 'PUBLISHED' || post.status === 'PARTIALLY_PUBLISHED')
    .map((post) => ({
      id: post.id,
      author,
      caption: post.caption,
      media: getMedia(w, post),
      time: post.published || post.created,
    }));
  const local: Entry[] = localAuthors.map((a, i) => ({
    id: 'local' + i,
    author: a,
    caption: stories[i],
    time: ago(42 + i * 420),
    media: media[i],
  }));
  const hides = new Set(d.ops.reports.filter((r) => r.visibility !== 'Visible').map((r) => r.post));
  const inactive = new Set(d.ops.users.filter((u) => u.status !== 'Active').map((u) => u.id));
  const creator = d.creator;
  const creatorEntries: Entry[] = creator.posts
    .filter(
      (post) =>
        post.status === 'PUBLISHED' &&
        !post.id.startsWith('p') &&
        (!post.id.startsWith('creator-') || post.id === 'creator-p7'),
    )
    .map((post) => ({
      id: post.id,
      author: {
        ...localAuthors[1],
        name: creator.profile.business,
        person: creator.profile.name,
        town: creator.profile.town,
        avatar: creator.profile.avatar,
      },
      caption: post.caption,
      time: post.published || post.created,
      media: getMedia(creator, post),
    }));
  const entries = [
    ...published.slice(0, 1),
    ...creatorEntries,
    ...local,
    ...published.slice(1, 8),
  ].filter((e) => !hides.has(e.id) && !inactive.has(e.author.id));
  return {
    entries,
    authors: [author, ...localAuthors],
    saved: [...entries, ...published.slice(8)].filter(
      (e) => d.shop.saved.includes(e.id) && !hides.has(e.id) && !inactive.has(e.author.id),
    ),
  };
}
