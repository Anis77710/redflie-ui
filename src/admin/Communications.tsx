'use client';
import { useState } from 'react';
import { Bell, Copy, Eye, Files, Megaphone, Save, Send } from 'lucide-react';
import { ago, fmt, local, notice, relative, uid, when } from '@/services/core';
import { type AdminUser, type Announcement, type Audit } from '@/services/admin';
import { useDirty } from '@/ui/state';
import { wait } from '@/services/preview';
import {
  Button,
  Field,
  Header,
  Menu,
  Modal,
  Panel,
  Pill,
  Select,
  Status,
  Tabs,
  useDebounce,
} from '@/ui/kit';
import {
  DataGrid,
  ExportButton,
  FilterBar,
  optionsOf,
  useOps,
  type FilterValues,
  type Column,
} from './common';

const audiences = ['Everyone', 'Creators', 'Businesses', 'Consumers', 'Plan', 'Town'];
const fresh = (lang = 'English'): Announcement => ({
  id: uid(),
  title: '',
  body: '',
  lang,
  audience: 'Everyone',
  detail: '',
  status: 'Draft',
  sent: '',
  count: 0,
});
function recipients(people: AdminUser[], v: Announcement) {
  return people.filter(
    (u) =>
      u.status === 'Active' &&
      (v.audience === 'Everyone' ||
        (v.audience === 'Creators' && u.role === 'CREATOR') ||
        (v.audience === 'Consumers' && u.role === 'CONSUMER') ||
        (v.audience === 'Businesses' && u.role === 'BUSINESS') ||
        (v.audience === 'Town' && u.town === v.detail) ||
        (v.audience === 'Plan' && u.plan === v.detail)),
  );
}
export function Announcements() {
  const { ops, readOnly, requires, ask, change } = useOps();
  const [drafts, setDrafts] = useState<Record<string, Announcement>>(() => ({
    English: fresh(),
    नेपाली: fresh('नेपाली'),
  }));
  const [lang, setLang] = useState('English');
  const item = drafts[lang];
  const [busy, setBusy] = useState('');
  const [view, setView] = useState<Announcement>();
  const [touched, setTouched] = useState<string[]>([]);
  useDirty(!!touched.length);
  const audience = recipients(ops.users, item);
  const invalid = !item.title.trim() || !item.body.trim() || !!busy || readOnly;
  const needsDetail = ['Town', 'Plan'].includes(item.audience);
  const patch = (changes: Partial<Announcement>) => {
    setDrafts({ ...drafts, [lang]: { ...item, ...changes } });
    if (!touched.includes(lang)) setTouched([...touched, lang]);
  };
  function open(v: Announcement, duplicate = false) {
    setLang(v.lang);
    setDrafts({
      ...drafts,
      [v.lang]: duplicate ? { ...v, id: uid(), status: 'Draft', sent: '', count: 0 } : v,
    });
    if (duplicate) setTouched([...new Set([...touched, v.lang])]);
    setView(undefined);
    document.getElementById('main-scroll')?.scrollTo(0, 0);
  }
  async function send(status: 'Draft' | 'Test' | 'Sent', source = item) {
    if (busy || readOnly) return;
    const users =
      status === 'Test' ? ops.users.filter((u) => u.id === 'u1') : recipients(ops.users, source);
    const count = status === 'Draft' ? 0 : users.length;
    const reason =
      status === 'Sent'
        ? await ask({
            title: `Send to ${count} users?`,
            body: `“${source.title}” will appear in the in-app inbox for matching sample personas. No external messages are sent.`,
            confirm: 'Send announcement',
            reason: true,
          })
        : status === 'Test'
          ? 'Preview test'
          : 'Saved draft';
    if (!reason) return;
    setBusy(status);
    await wait(410);
    const saved: Announcement = {
      ...source,
      count,
      status,
      sent: ago(0),
      id: status === 'Test' || source.status === 'Sent' ? uid() : source.id,
    };
    change(
      status === 'Draft' ? 'Save draft' : status === 'Test' ? 'Test announcement' : 'Send announcement',
      saved.id,
      reason,
      (o, d) => {
        o.announcements = [saved, ...o.announcements.filter((v) => v.id !== saved.id)];
        if (status !== 'Draft')
          for (const u of users.filter((u) => ['u0', 'u1', 'u2', 'u3'].includes(u.id))) {
            d.notices.unshift(
              notice(u.role, (status === 'Test' ? 'Test · ' : '') + source.title, source.body),
            );
          }
      },
      status === 'Draft'
        ? 'Announcement draft saved'
        : status === 'Test'
          ? 'Test sent to your preview inbox'
          : `Announcement sent to ${count} preview users`,
    );
    if (status !== 'Test' && source.id === item.id) {
      setTouched(touched.filter((k) => k !== lang));
      setDrafts({ ...drafts, [lang]: fresh(lang) });
    }
    setBusy('');
    setView(undefined);
  }
  const columns: Column<Announcement>[] = [
    {
      name: 'Title',
      cell: (v) => (
        <button className="table-link clip" onClick={() => setView(v)}>
          {v.title}
        </button>
      ),
      sort: (v) => v.title,
    },
    { name: 'Audience', cell: (v) => (v.status === 'Test' ? 'Just me' : v.detail || v.audience) },
    { name: 'Channels', cell: () => 'In-app' },
    { name: 'Status', cell: (v) => <Status value={v.status} /> },
    { name: 'Recipients', cell: (v) => v.count },
    { name: 'Sent at', cell: (v) => (v.status === 'Draft' ? '-' : when(v.sent)), sort: (v) => v.sent },
    {
      name: 'Actions',
      cell: (v) => (
        <Menu
          label={'Actions for ' + v.title}
          items={[
            { name: 'View', icon: Eye, run: () => setView(v) },
            v.status === 'Draft' && {
              name: 'Continue editing',
              icon: Files,
              disabled: readOnly ? requires : undefined,
              run: () => open(v),
            },
            {
              name: 'Duplicate',
              icon: Copy,
              disabled: readOnly ? requires : undefined,
              run: () => open(v, true),
            },
            v.status !== 'Draft' && {
              name: 'Resend',
              icon: Send,
              disabled: readOnly
                ? requires
                : !recipients(ops.users, v).length
                  ? 'No matching users'
                  : undefined,
              run: () => send('Sent', v),
            },
          ]}
        />
      ),
    },
  ];
  return (
    <>
      <Header
        title="Announcements"
        sub="Send an update to an in-app audience in the preview."
        actions={<Pill tone="red-tint">In-app only</Pill>}
      />
      <div className="flow">
        <div className="split-grid">
          <Panel
            title="Compose"
            action={
              <Tabs
                value={lang}
                onChange={setLang}
                options={['English', 'नेपाली']}
                label="Announcement language"
              />
            }
          >
            <fieldset disabled={readOnly || !!busy} className="flow min-w-0">
              <Field label="Title" counter={item.title.length + '/120'}>
                <input
                  maxLength={120}
                  placeholder={lang === 'English' ? 'What’s the news?' : 'नयाँ खबर के छ?'}
                  value={item.title}
                  onChange={(e) => patch({ title: e.target.value })}
                />
              </Field>
              <Field label="Body" counter={item.body.length + '/2000'}>
                <textarea
                  rows={6}
                  maxLength={2000}
                  placeholder={
                    lang === 'English' ? 'Share a short, helpful message…' : 'छोटो सन्देश लेख्नुहोस्…'
                  }
                  value={item.body}
                  onChange={(e) => patch({ body: e.target.value })}
                />
              </Field>
              <div className="actions">
                <Button
                  size="sm"
                  variant="outline"
                  icon={Eye}
                  disabled={invalid}
                  title={readOnly ? requires : 'Enter a title and body to preview'}
                  onClick={() => setView(item)}
                >
                  Preview
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  icon={Bell}
                  busy={busy === 'Test' ? 'Sending…' : ''}
                  disabled={invalid}
                  onClick={() => send('Test')}
                >
                  Send test to me
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Save}
                  disabled={invalid}
                  busy={busy === 'Draft' ? 'Saving…' : ''}
                  onClick={() => send('Draft')}
                >
                  Save draft
                </Button>
              </div>
            </fieldset>
          </Panel>
          <Panel title="Delivery">
            <fieldset className="flow min-w-0" disabled={readOnly || !!busy}>
              <Field label="Audience">
                <Select
                  label="Audience"
                  options={audiences}
                  value={item.audience}
                  onChange={(audience) => patch({ audience, detail: '' })}
                />
              </Field>
              {needsDetail && (
                <Field label={item.audience}>
                  <Select
                    label={item.audience}
                    placeholder={'Choose ' + item.audience.toLowerCase()}
                    value={item.detail}
                    onChange={(detail) => patch({ detail })}
                    options={
                      item.audience === 'Town'
                        ? optionsOf(ops.users.map((u) => u.town))
                        : ops.plans.map((p) => p.id)
                    }
                  />
                </Field>
              )}
              <b>Channels</b>
              <div className="actions">
                <label className="row" title="In-app is required">
                  <input type="checkbox" checked readOnly disabled />
                  In-app
                </label>
                {['SMS', 'WhatsApp'].map((c) => (
                  <label className="row muted" key={c} title="Requires delivery setup">
                    <input type="checkbox" disabled />
                    {c}
                  </label>
                ))}
              </div>
              <small>SMS and WhatsApp require delivery setup.</small>
              <div className="line" />
              <b>{audience.length} recipients</b>
              <Button
                icon={Send}
                disabled={invalid || !audience.length}
                title={
                  readOnly
                    ? requires
                    : !audience.length
                      ? 'Choose an audience with recipients'
                      : 'Complete both fields to send'
                }
                busy={busy === 'Sent' ? 'Sending…' : ''}
                onClick={() => send('Sent')}
              >
                Send now
              </Button>
            </fieldset>
          </Panel>
        </div>
        <Panel title="History" action={<Pill>{ops.announcements.length}</Pill>}>
          <DataGrid columns={columns} rows={ops.announcements} empty="No announcements yet" />
        </Panel>
      </div>
      {view && (
        <Modal
          title="Announcement preview"
          onClose={() => setView(undefined)}
          footer={
            <Button variant="outline" onClick={() => setView(undefined)}>
              Close
            </Button>
          }
        >
          <div className="flow">
            <div className="notice-preview">
              <div className="row">
                <span className="icon-tile">
                  <Megaphone size={21} />
                </span>
                <h3>{view.title}</h3>
              </div>
              <p>{view.body}</p>
              <small>Redflie · {view.sent ? relative(view.sent) : 'Just now'}</small>
            </div>
            <div className="spread">
              <b>
                {view.detail || view.audience} · {view.lang}
              </b>
              <Pill>{view.sent ? view.count : audience.length} recipients</Pill>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
export function AuditLog() {
  const { ops } = useOps();
  const [f, set] = useState<FilterValues>({});
  const [term, setTerm] = useState('');
  const q = useDebounce(term).toLowerCase();
  const [view, setView] = useState<Audit>();
  const type = (v: Audit) => {
    const id = v.entity.split(',')[0];
    if (ops.users.some((u) => u.id === id)) return 'User';
    if (ops.plans.some((p) => p.id === id)) return 'Plan';
    if (id.startsWith('RF-')) return 'Publishing';
    if (id.startsWith('R-')) return 'Report';
    if (ops.announcements.some((a) => a.id === id)) return 'Announcement';
    if (ops.accounts.some((a) => a.id === id)) return 'Account';
    if (ops.templates.some((t) => t.id === id)) return 'Template';
    return 'Settings';
  };
  const rows = ops.audit.filter(
    (a) =>
      (!f.actor || a.actor === f.actor) &&
      (!f.action || f.action === a.action) &&
      (!f.type || f.type === type(a)) &&
      (!f.since || local(a.at).slice(0, 10) >= f.since) &&
      (!f.until || local(a.at).slice(0, 10) <= f.until) &&
      [a.action, a.entity, a.actor, a.reason, type(a)].join(' ').toLowerCase().includes(q),
  );
  const cols: Column<Audit>[] = [
    {
      name: 'Time',
      cell: (a) => (
        <button className="table-link" onClick={() => setView(a)}>
          {when(a.at)}
        </button>
      ),
      sort: (a) => a.at,
    },
    { name: 'Actor', cell: (a) => a.actor },
    {
      name: 'Action',
      cell: (a) => (
        <button className="text-left" onClick={() => setView(a)}>
          {a.action}
        </button>
      ),
      sort: (a) => a.action,
    },
    {
      name: 'Entity',
      cell: (a) => (
        <div>
          {type(a)}
          <small className="block">{a.entity}</small>
        </div>
      ),
    },
    {
      name: 'Reason',
      cell: (a) => (
        <span className="clip" title={a.reason}>
          {a.reason}
        </span>
      ),
    },
    { name: 'IP', cell: (a) => <span className="mono">{a.ip}</span> },
    {
      name: 'Details',
      cell: (a) => (
        <Button variant="outline" size="sm" onClick={() => setView(a)}>
          View
        </Button>
      ),
    },
  ];
  return (
    <>
      <Header
        title="Audit log"
        sub="Read-only history of changes in the admin preview."
        actions={<ExportButton rows={rows} name="audit-log" />}
      />
      <Panel>
        <FilterBar
          value={f}
          apply={set}
          search={term}
          setSearch={setTerm}
          placeholder="Search actions, entities or reasons"
          fields={[
            ['actor', 'Actor', optionsOf(ops.audit.map((a) => a.actor))],
            ['action', 'Action', optionsOf(ops.audit.map((a) => a.action))],
            ['type', 'Entity type', optionsOf(ops.audit.map(type))],
            ['since', 'From', 'date'],
            ['until', 'Until', 'date'],
          ]}
        />
        <DataGrid
          columns={cols}
          rows={rows}
          empty="No matching audit events"
          clear={() => {
            set({});
            setTerm('');
          }}
        />
      </Panel>
      {view && (
        <Modal drawer title="Audit details" onClose={() => setView(undefined)}>
          <div className="flow">
            <h3>{view.action}</h3>
            <small>
              {fmt(view.at)} · {fmt(view.at, 'time')} · {view.actor}
            </small>
            <div className="detail-grid">
              <div className="detail-field">
                <small>Entity</small>
                <b>
                  {type(view)} · {view.entity}
                </b>
              </div>
              <div className="detail-field">
                <small>IP address</small>
                <b>{view.ip}</b>
              </div>
            </div>
            <div className="well">{view.reason}</div>
            <h3>Before</h3>
            <pre className="mono well">{view.before || 'No previous value'}</pre>
            <h3>After</h3>
            <pre className="mono well">{view.after || 'No new value'}</pre>
          </div>
        </Modal>
      )}
    </>
  );
}
