'use client';
import dynamic from 'next/dynamic';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '@/ui/state';
import { Skeleton } from '@/ui/kit';
import { ReadOnlyNote } from './common';
import Overview from './Overview';
const loading = () => <Skeleton />;
const People = dynamic(() => import('./People'), { loading });
const Moderation = dynamic(() => import('./Operations').then((m) => m.Moderation), { loading });
const Accounts = dynamic(() => import('./Operations').then((m) => m.SocialAccounts), { loading });
const Queue = dynamic(() => import('./Operations').then((m) => m.Publishing), { loading });
const Plans = dynamic(() => import('./Catalogs').then((m) => m.Plans), { loading });
const Templates = dynamic(() => import('./Catalogs').then((m) => m.AI), { loading });
const Announcements = dynamic(() => import('./Communications').then((m) => m.Announcements), {
  loading,
});
const Audit = dynamic(() => import('./Communications').then((m) => m.AuditLog), { loading });
const Settings = dynamic(() => import('./Settings'), { loading });
const pages = {
  overview: Overview,
  users: People,
  workspaces: People,
  moderation: Moderation,
  accounts: Accounts,
  publishing: Queue,
  plans: Plans,
  subscriptions: People,
  ai: Templates,
  announcements: Announcements,
  audit: Audit,
  settings: Settings,
};
export default function AdminPanel() {
  const { path } = useApp();
  const section = path.split('/')[2] || 'overview';
  const View = pages[section as keyof typeof pages];
  return (
    <div className="admin-view">
      <ReadOnlyNote />
      <View key={path} />
      <div className="admin-support">
        <ShieldCheck size={14} />
        Admin preview · Sample data only · Live admin API coming soon
      </div>
    </div>
  );
}
