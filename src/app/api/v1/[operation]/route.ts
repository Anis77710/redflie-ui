import { NextRequest, NextResponse } from 'next/server';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { and, eq, gt } from 'drizzle-orm';
import { db } from '@/db';
import { workspaces, sessions } from '@/db/schema';
import { createDemo, newRegistration, type DocumentData } from '@/services/document';
import { plans, DAY, type Role } from '@/services/core';

export const dynamic = 'force-dynamic';
const hash = promisify(scrypt);
const COOKIE = 'redflie_session';
const demoRoles: Role[] = ['BUSINESS', 'CREATOR', 'ADMIN', 'CONSUMER', 'GUEST'];
const response = (data: unknown, status = 200, error?: string) =>
  NextResponse.json(
    { data, meta: { error, version: 'v1' } },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
const fail = (message: string, code = 400) => response(null, code, message);
const roleFrom = (v: string | null) => (demoRoles.includes(v as Role) ? (v as Role) : 'BUSINESS');
async function issue(req: NextRequest, id: string, content: unknown) {
  const [row] = await db
    .insert(sessions)
    .values({
      spaceId: id,
      expires: new Date(Date.now() + 3600000),
      renewable: new Date(Date.now() + 30 * DAY),
    })
    .returning();
  const res = response(content);
  const secure = req.nextUrl.protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https';
  res.cookies.set(COOKIE, row.id, {
    path: '/',
    sameSite: secure ? 'none' : 'lax',
    httpOnly: true,
    secure,
    partitioned: secure,
    maxAge: 30 * 86400,
  });
  return res;
}
async function make(req: NextRequest, doc: DocumentData, email?: string, passwordHash?: string) {
  const [row] = await db
    .insert(workspaces)
    .values({ content: doc, email, passwordHash })
    .onConflictDoNothing()
    .returning({ id: workspaces.id });
  if (!row) return fail('This email already has a workspace. Sign in instead.', 409);
  return issue(req, row.id, doc);
}
async function api(req: NextRequest) {
  const op = req.nextUrl.pathname.split('/').pop();
  const cookie = req.cookies.get(COOKIE)?.value;
  if (req.method !== 'GET' && req.headers.get('sec-fetch-site') === 'cross-site')
    return fail('This request is not allowed.', 403);
  if (+String(req.headers.get('content-length')) > 2400000)
    return fail('This workspace is too large to save.', 413);
  const input = req.method === 'GET' ? {} : await req.json().catch(() => ({}));
  const sid = cookie && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(cookie) ? cookie : '';
  if (req.method === 'POST' && (op === 'login' || op === 'register')) {
    const email = String(input.email || '')
      .toLowerCase()
      .trim();
    const password = String(input.password || '');
    if (
      !/^\S+@\S+\.\S+$/.test(email) ||
      email.length > 254 ||
      password.length < 8 ||
      password.length > 128
    )
      return fail('Use a valid email and a password between 8 and 128 characters.');
    if (op === 'register') {
      const name = String(input.name || '')
        .trim()
        .slice(0, 100);
      if (!name || !input.terms) return fail('Enter your name and agree to the terms.');
      const salt = randomBytes(16).toString('hex');
      const digest = (await hash(password, salt, 64)) as Buffer;
      return make(
        req,
        newRegistration(name, email, plans.some((p) => p.id === input.plan) ? input.plan : 'FREE'),
        email,
        salt + ':' + digest.toString('hex'),
      );
    }
    const [row] = await db.select().from(workspaces).where(eq(workspaces.email, email));
    const [salt, stored] = (row?.passwordHash || 'missing:').split(':');
    const digest = (await hash(password, salt, 64)) as Buffer;
    if (!stored || !timingSafeEqual(digest, Buffer.from(stored, 'hex')))
      return fail('The email and password don’t match. Please try again.', 401);
    return issue(req, row.id, row.content);
  }
  if (req.method === 'POST' && (op === 'logout' || op === 'preview')) {
    if (sid) await db.delete(sessions).where(eq(sessions.id, sid));
    return make(req, createDemo(op === 'logout' ? 'GUEST' : roleFrom(input.role)));
  }
  if (!cookie && op === 'session' && req.method === 'GET')
    return make(req, createDemo(roleFrom(req.nextUrl.searchParams.get('as'))));
  if (!sid) return fail('Sign in again.', 401);
  const [session] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, sid), gt(sessions.renewable, new Date())));
  if (!session) return fail('Your session expired. Please sign in again.', 401);
  if (op === 'refresh' && req.method === 'POST') {
    await db
      .update(sessions)
      .set({ expires: new Date(Date.now() + 3600000) })
      .where(eq(sessions.id, sid));
    return response(true);
  }
  if (session.expires.getTime() < Date.now()) return fail('Session renewal required.', 401);
  const [row] = await db.select().from(workspaces).where(eq(workspaces.id, session.spaceId));
  if (!row) return fail('Please sign in again.', 401);
  const data = row.content as DocumentData;
  if (req.method === 'GET' && op === 'session') return response(data);
  if (req.method === 'GET' && op === 'notifications') return response(data.notices);
  if (req.method === 'PUT' && op === 'workspace') {
    const next = input.data as DocumentData;
    if (
      !next ||
      typeof next !== 'object' ||
      next.demo !== data.demo ||
      !next.work?.profile ||
      !next.creator?.profile ||
      !next.shop?.profile ||
      !next.ops ||
      !Array.isArray(next.notices)
    )
      return fail('Check your workspace details.');
    if (!data.demo) {
      if (
        (data.role !== 'NEW' && data.role !== next.role) ||
        !['NEW', 'BUSINESS', 'CREATOR', 'CONSUMER'].includes(next.role)
      )
        return fail('This area is unavailable.', 403);
      next.ops = data.ops;
      next.newProfile = data.newProfile;
      for (const p of [next.work.profile, next.creator.profile, next.shop.profile]) p.email = row.email!;
    } else if (!demoRoles.includes(next.role)) return fail('That preview is not available.');
    for (const w of [next.work, next.creator]) {
      if (
        !Array.isArray(w.posts) ||
        !Array.isArray(w.accounts) ||
        !Array.isArray(w.media) ||
        !w.automation ||
        w.posts.some(
          (p) =>
            p.caption?.length > 5000 ||
            p.brief?.length > 5000 ||
            p.targets?.length > 20 ||
            p.media?.length > 10,
        )
      )
        return fail('One of your posts exceeds its limits.');
      for (const a of w.accounts) {
        const clean = a as unknown as Record<string, unknown>;
        delete clean.token;
        delete clean.accessToken;
        delete clean.refreshToken;
      }
    }
    await db
      .update(workspaces)
      .set({ content: next, updated: new Date() })
      .where(eq(workspaces.id, row.id));
    return response(true);
  }
  return fail('Endpoint not found.', 404);
}
async function handle(req: NextRequest) {
  try {
    return await api(req);
  } catch (e) {
    console.error('Workspace API error', e instanceof Error ? e.name : 'Service error');
    return fail('Couldn’t reach your workspace. Please try again.', 503);
  }
}
export { handle as GET, handle as PUT, handle as POST };
