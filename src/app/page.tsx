'use client';
import { useEffect, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { AppState, useApp, clientRoute, shopRoutes, publicRoutes } from '@/ui/state';
import { Shell, NotificationsPage } from '@/ui/Shell';
import { Brand, Button, Wing, Skeleton } from '@/ui/kit';
import { home } from '@/services/core';
import { permitted } from '@/services/admin';
import Dashboard from '@/views/Dashboard';

const loading = () => <Skeleton />;
const StyleGuide = dynamic(() => import('@/views/StyleGuide'), { loading });
const Studio = dynamic(() => import('@/views/Studio'), { loading });
const Posts = dynamic(() => import('@/views/Posts'), { loading });
const Calendar = dynamic(() => import('@/views/Calendar'), { loading });
const Accounts = dynamic(() => import('@/views/Library').then((m) => m.Accounts), { loading });
const Media = dynamic(() => import('@/views/Library').then((m) => m.MediaLibrary), { loading });
const Analytics = dynamic(() => import('@/views/Workspace').then((m) => m.Analytics), { loading });
const Automation = dynamic(() => import('@/views/Workspace').then((m) => m.Automation), { loading });
const Billing = dynamic(() => import('@/views/Workspace').then((m) => m.Billing), { loading });
const Settings = dynamic(() => import('@/views/Profile').then((m) => m.Settings), { loading });
const Shop = dynamic(() => import('@/views/Shop'), { loading });
const Onboarding = dynamic(() => import('@/views/Profile').then((m) => m.Onboarding), { loading });
const Site = dynamic(() => import('@/views/Site'), { loading });
const Auth = dynamic(() => import('@/views/Auth'), { loading });
const AdminPanel = dynamic(() => import('@/admin/Panel'), { loading });

function ErrorScreen({ restricted = false }: { restricted?: boolean }) {
  const { role, logout } = useApp();
  return (
    <main
      id="content"
      className="flex min-h-dvh flex-col bg-cream items-center justify-center p-6 text-center gap-5"
    >
      <Brand href="/?site=1" />
      <div className="relative text-[120px] md:text-[190px] leading-none tracking-tight font-display text-primary font-semibold my-2">
        <span className="opacity-25">{restricted ? '403' : '404'}</span>
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12">
          <Wing size={96} />
        </span>
      </div>
      <h1>{restricted ? 'You don’t have access to this area' : 'This page flew away'}</h1>
      <p className="muted">
        {restricted
          ? 'Switch to an account with the right permissions.'
          : 'Check the address or head back to familiar ground.'}
      </p>
      <div className="actions justify-center">
        <Button href={home(role)}>
          {restricted ? 'Go to my workspace' : role === 'GUEST' ? 'Go home' : 'Open dashboard'}
        </Button>
        {restricted ? (
          <Button variant="outline" onClick={() => logout()}>
            Sign in with another account
          </Button>
        ) : (
          role !== 'GUEST' && (
            <Button variant="outline" href="/?site=1">
              Go home
            </Button>
          )
        )}
      </div>
    </main>
  );
}
const clients: Record<string, ReactNode> = {
  '/app': <Dashboard />,
  '/app/posts': <Posts />,
  '/app/calendar': <Calendar />,
  '/app/accounts': <Accounts />,
  '/app/media': <Media />,
  '/app/automation': <Automation />,
  '/app/billing': <Billing />,
  '/app/settings': <Settings />,
  '/app/analytics': <Analytics />,
};
function Router() {
  const { path, target, role, data } = useApp();
  const section = path.split('/')[2] || 'overview';
  useEffect(() => {
    const part = path.split('/').filter(Boolean).pop();
    const name =
      path === '/app'
        ? 'Dashboard'
        : path === '/admin'
          ? 'Mission control'
          : part
            ? part[0].toUpperCase() + part.slice(1).replaceAll('-', ' ')
            : 'Social publishing for Nepal';
    document.title = name + ' · Redflie';
  }, [path]);
  if (
    path === '/403' ||
    (clientRoute(path) && role !== 'BUSINESS' && role !== 'CREATOR') ||
    (shopRoutes.includes(path) && role !== 'CONSUMER') ||
    (path.startsWith('/admin') && (role !== 'ADMIN' || !permitted(data.ops.level, section)))
  )
    return <ErrorScreen restricted />;
  if (['/login', '/register', '/forgot-password', '/reset-password'].includes(path))
    return <Auth key={path} />;
  if (path === '/onboarding') return <Onboarding />;
  if (path === '/design-system') return <StyleGuide />;
  if (publicRoutes.includes(path)) return <Site key={path} />;
  let view: ReactNode = clients[path];
  if (
    /^\/admin(?:\/(?:users|workspaces)(?:\/[^/]+)?|\/(?:moderation|publishing|plans|subscriptions|ai|audit|announcements|settings|accounts))?$/.test(
      path,
    )
  )
    view = <AdminPanel />;
  if (/^\/app\/studio(\/[^/]+)?$/.test(path)) view = <Studio key={target} />;
  if (path === '/notifications') view = <NotificationsPage />;
  if (shopRoutes.includes(path)) view = <Shop key={path} />;
  return view ? <Shell key={role}>{view}</Shell> : <ErrorScreen />;
}
export default function Redflie() {
  return (
    <AppState>
      <Router />
    </AppState>
  );
}
