'use client';
import { useState, type FormEvent } from 'react';
import { Eye, PenLine, Plus, Save, X } from 'lucide-react';
import { adminCreative, owner, type Generation, type Template } from '@/services/admin';
import { money, uid, when, type Plan } from '@/services/core';
import { useDirty } from '@/ui/state';
import { Alert, Button, Field, Header, Modal, Panel, Pill, Switch, Tabs, useDebounce } from '@/ui/kit';
import { Poster } from '@/views/Creative';
import {
  BillTabs,
  DataGrid,
  FilterBar,
  KPIs,
  UserCell,
  optionsOf,
  useOps,
  type Column,
  type FilterValues,
} from './common';

type Close = { close: () => void };
function EditPlan({ value, close }: { value: Plan } & Close) {
  const { ops, sensitive } = useOps();
  const [plan, set] = useState(value);
  const [error, setError] = useState('');
  const edit = !!value.id;
  function patch(fields: Partial<Plan>) {
    set({ ...plan, ...fields });
    setError('');
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!/^[A-Z][A-Z0-9_]{1,30}$/.test(plan.id))
      return setError('Use a unique ID with uppercase letters, digits or underscores.');
    if (!edit && ops.plans.some((p) => p.id === plan.id)) return setError('This ID is already in use.');
    if (!plan.name.trim()) return setError('Enter a plan name.');
    const ok = await sensitive({
      action: edit ? 'Edit plan' : 'Create plan',
      entity: plan.id,
      title: !plan.enabled && value.enabled ? `Deactivate ${plan.name}?` : `Save ${plan.name}?`,
      confirm: 'Save plan',
      danger: !plan.enabled && value.enabled,
      body: `Set the preview price to ${money(plan.price)} per month with ${plan.posts} posts, ${plan.reels} reels and ${plan.accounts} accounts. This won’t change real subscriptions.`,
      patch: (o) => {
        if (edit) o.plans = o.plans.map((p) => (p.id === plan.id ? plan : p));
        else o.plans.push(plan);
      },
      message: 'Preview plan saved',
    });
    if (ok) close();
  }
  return (
    <Modal
      title={edit ? 'Edit plan' : 'New plan'}
      onClose={close}
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="plan-editor" icon={Save}>
            Save
          </Button>
        </>
      }
    >
      <form className="flow" id="plan-editor" onSubmit={save}>
        <div className="grid-two">
          <Field label="Plan ID">
            <input
              aria-label="Plan ID"
              value={plan.id}
              placeholder="TEAM"
              required
              readOnly={edit}
              onChange={(e) => patch({ id: e.target.value.toUpperCase() })}
            />
          </Field>
          <Field label="Name">
            <input
              data-initial
              value={plan.name}
              placeholder="Team"
              maxLength={45}
              required
              onChange={(e) => patch({ name: e.target.value })}
            />
          </Field>
          {(
            [
              ['price', 'Price (NPR)'],
              ['posts', 'Posts'],
              ['reels', 'Reels'],
              ['accounts', 'Accounts'],
              ['order', 'Sort order'],
            ] as const
          ).map(([k, name]) => (
            <Field label={name} key={k}>
              <input
                type="number"
                min={['posts', 'accounts'].includes(k) ? 1 : 0}
                max={99999999}
                step={1}
                value={plan[k]}
                required
                onChange={(e) => patch({ [k]: +e.target.value })}
              />
            </Field>
          ))}
          <div className="row self-end pb-2">
            <Switch
              label="Plan active"
              checked={plan.enabled}
              onChange={(enabled) => patch({ enabled })}
            />
            Active
          </div>
        </div>
        {error && <Alert tone="error">{error}</Alert>}
      </form>
    </Modal>
  );
}
export function Plans() {
  const { ops, readOnly, requires, sensitive } = useOps();
  const [edit, setEdit] = useState<Plan>();
  const sorted = ops.plans.slice().sort((a, b) => a.order - b.order);
  async function toggle(p: Plan) {
    const verb = p.enabled ? 'Deactivate' : 'Activate';
    await sensitive({
      action: verb + ' plan',
      title: `${verb} ${p.name}?`,
      body: p.enabled
        ? 'This hides the plan from new preview subscriptions. Existing subscribers keep their limits.'
        : 'This plan will be available for new preview subscriptions.',
      entity: p.id,
      confirm: verb,
      danger: p.enabled,
      patch: (o) => {
        o.plans.find((v) => v.id === p.id)!.enabled = !p.enabled;
      },
      message: 'Plan availability updated',
    });
  }
  const columns: Column<Plan>[] = [
    {
      name: 'Plan',
      cell: (p) => (
        <div>
          <b>{p.name}</b>
          <small className="block">{p.id}</small>
        </div>
      ),
      sort: (p) => p.name,
    },
    { name: 'NPR / month', cell: (p) => <b>{money(p.price)}</b>, sort: (p) => p.price },
    ...(['posts', 'reels', 'accounts', 'order'] as const).map((k) => ({
      name: k === 'order' ? 'Sort order' : k[0].toUpperCase() + k.slice(1),
      cell: (p: Plan) => p[k],
      sort: (p: Plan) => p[k],
    })),
    {
      name: 'Active',
      cell: (p) => (
        <Switch
          label={p.name + ' active'}
          checked={p.enabled}
          onChange={() => toggle(p)}
          disabled={readOnly}
          title={readOnly ? requires : 'Change availability'}
        />
      ),
    },
    {
      name: 'Actions',
      cell: (p) => (
        <Button
          variant="outline"
          size="sm"
          icon={PenLine}
          onClick={() => setEdit(p)}
          disabled={readOnly}
          title={readOnly ? requires : 'Edit ' + p.name}
        >
          Edit
        </Button>
      ),
    },
  ];
  return (
    <>
      <Header
        title="Plans & billing"
        sub="Edit monthly posting limits and plan availability."
        actions={
          <Button
            icon={Plus}
            disabled={readOnly}
            title={readOnly ? requires : 'Create a plan'}
            onClick={() =>
              setEdit({
                id: '',
                name: '',
                price: 0,
                posts: 1,
                reels: 0,
                accounts: 1,
                audience: '',
                order: sorted.length,
                enabled: true,
              })
            }
          >
            New plan
          </Button>
        }
      />
      <div className="flow">
        <BillTabs />
        <Panel title="Plan catalog" action={<Pill>Preview only</Pill>}>
          <DataGrid columns={columns} rows={sorted} />
        </Panel>
        <Panel title="Payments & invoices">
          <Alert tone="warn">
            Payment gateway not connected. Payments and invoices are coming soon. Admin plan changes stay
            in this preview.
          </Alert>
        </Panel>
      </div>
      {edit && <EditPlan value={edit} close={() => setEdit(undefined)} />}
    </>
  );
}
function TemplateModal({ value, preview, close }: { value: Template; preview: boolean } & Close) {
  const { ops, sensitive } = useOps();
  const [item, set] = useState(value);
  const [lang, change] = useState('English');
  const ne = lang === 'नेपाली';
  const edit = ops.templates.some((t) => t.id === item.id);
  const valid = [item.name, item.en, item.ne, item.headline, item.headlineNe].every((s) => s.trim());
  const art = {
    eyebrow: ne ? item.ne : item.en,
    headline: ne ? item.headlineNe : item.headline,
    value: ne ? '२०%' : '20%',
    unit: ne ? 'छुट' : 'OFF',
    inv: true,
    caption: '',
  };
  async function save() {
    if (!valid) return;
    const ok = await sensitive({
      action: edit ? 'Edit template' : 'Create template',
      entity: item.id,
      title: `Save ${item.name}?`,
      body: 'Updates the preview catalog only. This will not change the live generator.',
      confirm: 'Save template',
      patch: (o) => {
        if (edit) o.templates = o.templates.map((t) => (t.id === item.id ? item : t));
        else o.templates.push(item);
      },
      message: 'Template saved in preview',
    });
    if (ok) close();
  }
  return (
    <Modal
      title={preview ? 'Template preview' : edit ? 'Edit copy' : 'New template'}
      onClose={close}
      footer={
        !preview && (
          <>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button
              disabled={!valid}
              title={valid ? 'Save changes' : 'Complete the name and both languages'}
              onClick={save}
            >
              Save
            </Button>
          </>
        )
      }
    >
      <div className="flow">
        {preview ? (
          <>
            <Tabs value={lang} onChange={change} options={['English', 'नेपाली']} />
            <Poster art={art} />
          </>
        ) : (
          <>
            <Field label="Occasion">
              <input value={item.name} onChange={(e) => set({ ...item, name: e.target.value })} />
            </Field>
            {(
              [
                ['en', 'English eyebrow'],
                ['headline', 'English headline'],
                ['ne', 'नेपाली · Eyebrow'],
                ['headlineNe', 'नेपाली · Headline'],
              ] as const
            ).map(([field, name]) => (
              <Field key={field} label={name}>
                <input
                  value={item[field]}
                  onChange={(e) => set({ ...item, [field]: e.target.value })}
                  maxLength={60}
                />
              </Field>
            ))}
            <label className="row">
              <input
                type="checkbox"
                checked={item.active}
                onChange={(e) => set({ ...item, active: e.target.checked })}
              />
              Enabled
            </label>
          </>
        )}
      </div>
    </Modal>
  );
}
function Keywords() {
  const { ops, readOnly, requires, sensitive } = useOps();
  const [words, setWords] = useState(ops.keywords);
  const [input, setInput] = useState('');
  const changed = JSON.stringify(words) !== JSON.stringify(ops.keywords);
  const canAdd = input.trim() && !words.includes(input.trim().toLowerCase());
  useDirty(changed);
  function add(e: FormEvent) {
    e.preventDefault();
    if (!canAdd || readOnly) return;
    setWords([...words, input.trim().toLowerCase()]);
    setInput('');
  }
  return (
    <Panel title="Blocked keywords" action={<Pill tone="warn">Enforcement coming soon</Pill>}>
      <div className="flow">
        <form className="row" onSubmit={add}>
          <input
            aria-label="New keyword"
            placeholder="Enter a keyword"
            maxLength={80}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={readOnly}
          />
          <Button
            variant="outline"
            type="submit"
            icon={Plus}
            disabled={readOnly || !canAdd}
            title={readOnly ? requires : 'Enter a unique keyword'}
          >
            Add
          </Button>
        </form>
        <div className="actions">
          {words.map((w) => (
            <button
              key={w}
              className="chip"
              aria-label={'Remove ' + w}
              disabled={readOnly}
              title={readOnly ? requires : 'Remove ' + w}
              onClick={() => setWords(words.filter((a) => a !== w))}
            >
              {w}
              <X size={14} />
            </button>
          ))}
        </div>
        <div>
          <Button
            disabled={readOnly || !changed}
            title={readOnly ? requires : changed ? 'Save sample list' : 'No changes to save'}
            onClick={() =>
              sensitive({
                action: 'Save keywords',
                entity: 'keywords',
                body: 'Store this list in the preview. Live keyword blocking requires a backend rule.',
                patch: (o) => {
                  o.keywords = words;
                },
                message: 'Preview keywords saved',
              })
            }
          >
            Save keywords
          </Button>
        </div>
      </div>
    </Panel>
  );
}
export function AI() {
  const { ops, readOnly, requires, sensitive } = useOps();
  const [view, setView] = useState<Generation>();
  const [edit, setEdit] = useState<Template>();
  const [preview, setPreview] = useState(false);
  const [term, setTerm] = useState('');
  const q = useDebounce(term).trim().toLowerCase();
  const [f, set] = useState<FilterValues>({});
  const logs = ops.generations;
  const rows = logs.filter(
    (g) =>
      (!f.lang || f.lang === g.lang) &&
      (!f.variant || g.variant === f.variant) &&
      (!f.occasion || f.occasion === g.occasion) &&
      [owner(ops, g.user).name, g.brief].join(' ').toLowerCase().includes(q),
  );
  const ne = logs.filter((g) => g.lang === 'ne').length;
  const fields: Column<Generation>[] = [
    { name: 'User', cell: (g) => <UserCell user={owner(ops, g.user)} compact /> },
    {
      name: 'Brief',
      cell: (g) => (
        <span className="clip" title={g.brief}>
          {g.brief}
        </span>
      ),
    },
    { name: 'Language', cell: (g) => (g.lang === 'ne' ? 'नेपाली' : 'English') },
    { name: 'Variant', cell: (g) => g.variant },
    { name: 'Occasion', cell: (g) => g.occasion },
    { name: 'Created', cell: (g) => when(g.at), sort: (g) => g.at },
    {
      name: 'Actions',
      cell: (g) => (
        <Button size="sm" variant="outline" onClick={() => setView(g)}>
          View creative
        </Button>
      ),
    },
  ];
  const art = view && adminCreative(view, owner(ops, view.user));
  let top = '-';
  let best = 0;
  for (const t of ops.templates) {
    const n = logs.filter((g) => g.occasion === t.name).length;
    if (n > best) {
      best = n;
      top = t.name;
    }
  }
  const templates: Column<Template>[] = [
    { name: 'Occasion', cell: (t) => <b>{t.name}</b> },
    {
      name: 'English',
      cls: 'wrap-cell',
      cell: (t) => (
        <div>
          {t.en}
          <small className="block">{t.headline}</small>
        </div>
      ),
    },
    {
      name: 'नेपाली',
      cell: (t) => (
        <div>
          {t.ne}
          <small className="block">{t.headlineNe}</small>
        </div>
      ),
    },
    {
      name: 'Enabled',
      cell: (t) => (
        <Switch
          label={'Enable ' + t.name}
          checked={t.active}
          disabled={readOnly}
          title={readOnly ? requires : 'Enable or disable template'}
          onChange={(active) =>
            sensitive({
              action: (active ? 'Enable' : 'Disable') + ' template',
              entity: t.id,
              title: `${active ? 'Enable' : 'Disable'} ${t.name}?`,
              body: 'This changes availability in the template preview.',
              danger: !active,
              patch: (o) => {
                o.templates.find((v) => v.id === t.id)!.active = active;
              },
            })
          }
        />
      ),
    },
    {
      name: 'Actions',
      cell: (t) => (
        <div className="actions">
          <Button
            variant="ghost"
            size="sm"
            icon={Eye}
            onClick={() => {
              setEdit(t);
              setPreview(true);
            }}
          >
            Preview
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={readOnly}
            title={readOnly ? requires : 'Edit template'}
            onClick={() => {
              setEdit(t);
              setPreview(false);
            }}
          >
            Edit copy
          </Button>
        </div>
      ),
    },
  ];
  return (
    <>
      <Header
        title="AI & templates"
        sub="Review generated concepts and manage the sample template catalog."
      />
      <div className="flow">
        <KPIs
          items={[
            ['Generations', logs.length],
            ['Nepali / English', `${ne} / ${logs.length - ne}`],
            ['Variant B', logs.filter((g) => g.variant === 'B').length],
            ['Top occasion', top],
          ]}
        />
        <Panel title="Generation history">
          <FilterBar
            value={f}
            apply={set}
            search={term}
            setSearch={setTerm}
            placeholder="Search user or brief"
            fields={[
              [
                'lang',
                'Language',
                [
                  { id: 'ne', label: 'नेपाली' },
                  { id: 'en', label: 'English' },
                ],
              ],
              ['variant', 'Variant', ['A', 'B']],
              ['occasion', 'Occasion', optionsOf(ops.templates.map((t) => t.name))],
            ]}
          />
          <DataGrid
            columns={fields}
            rows={rows}
            empty="No matching generations"
            clear={() => {
              set({});
              setTerm('');
            }}
          />
        </Panel>
        <Panel
          title="Template manager"
          action={
            <Button
              size="sm"
              icon={Plus}
              disabled={readOnly}
              title={readOnly ? requires : 'New template'}
              onClick={() => {
                setEdit({
                  id: uid(),
                  name: '',
                  active: true,
                  en: '',
                  headline: '',
                  ne: '',
                  headlineNe: '',
                });
                setPreview(false);
              }}
            >
              New template
            </Button>
          }
        >
          <div className="flow">
            <Alert>
              The current generator is template-based. Publishing template edits requires backend
              support.
            </Alert>
            <DataGrid rows={ops.templates} columns={templates} />
          </div>
        </Panel>
        <Keywords />
      </div>
      {view && art && (
        <Modal drawer title="Generated creative" onClose={() => setView(undefined)}>
          <div className="flow">
            <p>{view.brief}</p>
            <Poster art={art} name={owner(ops, view.user).business} />
            <h3>Caption · Variant {view.variant}</h3>
            <p className="whitespace-pre-wrap">{art.caption}</p>
          </div>
        </Modal>
      )}
      {edit && <TemplateModal value={edit} preview={preview} close={() => setEdit(undefined)} />}
    </>
  );
}
