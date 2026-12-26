import { type AdminData, seedAdmin } from './admin';
import {
  type Role,
  type Shopper,
  type Profile,
  type Notice,
  type Workspace,
  type Language,
  ago,
  profileSample,
  sampleWorkspace,
  workspace,
  notice,
  blankProfile,
} from './core';

export type DocumentData = {
  demo: boolean;
  role: Role;
  language: Language;
  work: Workspace;
  creator: Workspace;
  shop: Shopper;
  ops: AdminData;
  notices: Notice[];
  newProfile: Profile;
  selectedPlan: string;
};
export function createDemo(role: Role = 'BUSINESS'): DocumentData {
  const profiles = [0, 1, 2, 3].map(profileSample);
  const work = sampleWorkspace();
  const notices: Notice[] = [
    notice(
      'BUSINESS',
      'Post published',
      'New pashmina shawls is live on Instagram.',
      '/app/posts?post=' + work.posts[1].id,
      'post',
    ),
    notice('BUSINESS', 'New follower', 'Sita Rai followed Himalayan Threads.', undefined, 'social'),
    notice(
      'BUSINESS',
      'Plan ahead for Dashain',
      'Start a festival campaign with a ready-to-edit brief.',
      '/app/studio?template=dashain',
    ),
    notice(
      'BUSINESS',
      'A post needs attention',
      'Review your Facebook and Instagram connections.',
      '/app/posts?status=FAILED',
      'error',
    ),
    notice(
      'CONSUMER',
      'A new offer near you',
      'Enjoy a weekend special at Patan Mo:Mo.',
      '/feed',
      'social',
    ),
    notice(
      'ADMIN',
      'Failed publishing jobs',
      'Three deliveries need a review.',
      '/admin/publishing',
      'error',
    ),
    notice('ADMIN', 'Open reports', 'Check the moderation queue.', '/admin/moderation', 'account'),
    notice(
      'CREATOR',
      'Plan ahead for Dashain',
      'Explore festival templates in Studio.',
      '/app/studio?template=dashain',
    ),
  ];
  notices.forEach((n, i) => {
    n.time = ago([20, 46, 90, 300, 15, 10, 40, 30][i]);
    n.read = i === 3;
  });
  return {
    role,
    demo: true,
    language: 'en',
    work,
    creator: sampleWorkspace(true),
    shop: {
      profile: profiles[2],
      interests: ['Clothing', 'Food', 'Travel'],
      channel: 'In-app only',
      following: ['u5', 'u3'],
      saved: ['local2', work.posts[1].id],
    },
    ops: seedAdmin(profiles, work),
    notices,
    newProfile: blankProfile('', ''),
    selectedPlan: 'FREE',
  };
}
export function newRegistration(name: string, email: string, selectedPlan: string): DocumentData {
  const d = createDemo('NEW');
  d.demo = false;
  d.newProfile = blankProfile(name, email);
  d.notices = [];
  d.selectedPlan = selectedPlan;
  d.work = workspace(d.newProfile, selectedPlan);
  d.creator = workspace(d.newProfile, selectedPlan);
  d.shop = { profile: d.newProfile, channel: 'In-app only', interests: [], following: [], saved: [] };
  // No privileged fixture data in an individual account.
  d.ops = {
    ...d.ops,
    users: [],
    accounts: [],
    audit: [],
    jobs: [],
    staff: [],
    reports: [],
    announcements: [],
    generations: [],
    level: 'ANALYST',
  };
  return d;
}
export const currentWorkspace = (d: DocumentData) => (d.role === 'CREATOR' ? d.creator : d.work);
