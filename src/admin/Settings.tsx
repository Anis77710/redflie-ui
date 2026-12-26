'use client';
import { useState, type FormEvent } from 'react';
import { Ban, Copy, PenLine, Plus, ShieldCheck, Trash2, UserCheck, UserPlus } from 'lucide-react';
import { roleSummary, staffRoles, type Catalog, type Staff, type StaffRole } from '@/services/admin';
import { fmt, relative, uid } from '@/services/core';
import { useDirty } from '@/ui/state';
import {
  Alert,
  Button,
  Field,
  Header,
  Menu,
  Modal,
  Panel,
  Pill,
  Select,
  Status,
  Switch,
  Tabs,
} from '@/ui/kit';
import { DataGrid, useOps, type Column } from './common';

function StaffForm({ staff, close }: { staff?: Staff; close: () => void }) {
  const { ops, sensitive } = useOps();
  const [role, set] = useState<StaffRole>(staff?.role || 'MODERATOR');
  const [email, setEmail] = useState(staff?.email || '');
  const [error, setError] = useState('');
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!staff && ops.staff.some((u) => u.email.toLowerCase() === email.trim().toLowerCase()))
      return setError('That email is already on the staff list.');
    const id = staff?.id || uid();
    if (
      await sensitive({
        action: staff ? 'Change staff role' : 'Invite staff',
        title: staff ? 'Change role for ' + staff.name + '?' : 'Invite ' + email + '?',
        confirm: staff ? 'Change role' : 'Send invite',
        body: `${role.replace('_', ' ')} · ${roleSummary[role]}. This updates sample access only.`,
        entity: id,
        patch: (o) => {
          if (staff) o.staff = o.staff.map((s) => (s.id === staff.id ? { ...s, role } : s));
          else
            o.staff.unshift({ id, email, name: email.split('@')[0], role, status: 'Invited', last: '' });
        },
        message: staff ? 'Staff role updated' : 'Invitation added to preview',
      })
    )
      close();
  }
  return (
    <Modal
      title={staff ? 'Change role' : 'Invite staff'}
      onClose={close}
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="staff-edit"
            disabled={!email || staff?.role === role}
            title={staff ? 'Select a different role' : 'Enter an email address'}
          >
            {staff ? 'Save role' : 'Send invite'}
          </Button>
        </>
      }
    >
      <form id="staff-edit" className="flow" onSubmit={save}>
        {!staff && <Alert>Email delivery is coming soon. No external invite will be sent.</Alert>}
        <Field label="Email" error={error}>
          <input
            type="email"
            data-initial
            required
            readOnly={!!staff}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Role">
          <Select
            value={role}
            label="Staff role"
            options={[...staffRoles]}
            onChange={(v) => set(v as StaffRole)}
          />
        </Field>
        <p className="muted">{roleSummary[role]}</p>
      </form>
    </Modal>
  );
}
function StaffList() {
  const { ops, query, go, readOnly, requires, sensitive } = useOps();
  const [invite, set] = useState<boolean | Staff>(query.has('invite') && !readOnly);
  const close = () => {
    set(false);
    if (query.has('invite')) go('/admin/settings', true);
  };
  async function act(s: Staff, remove = false) {
    const active = s.status === 'Suspended';
    const action = remove ? 'Remove' : active ? 'Reactivate' : 'Suspend';
    await sensitive({
      action: action + ' staff',
      title: `${action} ${s.name}?`,
      confirm: action,
      body: remove
        ? 'Remove this team member from the preview staff directory.'
        : active
          ? 'Restore preview access to the admin modules assigned to their role.'
          : 'Suspend this team member’s preview access. Their audit events remain available.',
      entity: s.id,
      danger: remove || !active,
      patch: (o) => {
        if (remove) o.staff = o.staff.filter((u) => u.id !== s.id);
        else o.staff.find((u) => u.id === s.id)!.status = active ? 'Active' : 'Suspended';
      },
      message: 'Staff directory updated',
    });
  }
  const cols: Column<Staff>[] = [
    { name: 'Name', cell: (s) => <b>{s.name}</b>, sort: (s) => s.name },
    { name: 'Email', cell: (s) => s.email },
    { name: 'Role', cell: (s) => <Pill>{s.role}</Pill> },
    { name: 'Status', cell: (s) => <Status value={s.status} /> },
    { name: 'Last active', cell: (s) => (s.last ? relative(s.last) : '-') },
    {
      name: 'Actions',
      cell: (s) => {
        const disabled = readOnly
          ? requires
          : s.id === 's1'
            ? 'Your own admin role is protected'
            : undefined;
        return (
          <Menu
            label={'Staff actions for ' + s.name}
            items={[
              { name: 'Change role', icon: ShieldCheck, disabled, run: () => set(s) },
              {
                name: s.status === 'Suspended' ? 'Reactivate' : 'Suspend',
                icon: s.status === 'Suspended' ? UserCheck : Ban,
                disabled,
                run: () => act(s),
              },
              { name: 'Remove', icon: Trash2, danger: true, disabled, run: () => act(s, true) },
            ]}
          />
        );
      },
    },
  ];
  return (
    <div className="flow">
      <Panel
        title="Staff"
        action={
          <Button
            icon={UserPlus}
            disabled={readOnly}
            title={readOnly ? requires : 'Invite staff'}
            onClick={() => set(true)}
            size="sm"
          >
            Invite staff
          </Button>
        }
      >
        <DataGrid rows={ops.staff} columns={cols} />
      </Panel>
      <Panel title="Role permissions">
        {staffRoles.map((role) => (
          <div key={role} className="list-line flex-wrap">
            <Pill tone={role === ops.level ? 'red-tint' : 'neutral'}>{role}</Pill>
            <span>{roleSummary[role]}</span>
          </div>
        ))}
      </Panel>
      {invite && <StaffForm close={close} staff={typeof invite === 'object' ? invite : undefined} />}
    </div>
  );
}
function Flags() {
  const { ops, readOnly, requires, sensitive } = useOps();
  const [flags, setFlags] = useState(ops.flags);
  const [dirty, setDirty] = useState(false);
  useDirty(dirty);
  const pristine = JSON.stringify(ops.flags) === JSON.stringify(flags);
  const maintenance = flags['Maintenance mode'] !== ops.flags['Maintenance mode'];
  async function save() {
    if (
      await sensitive({
        action: 'Update feature flags',
        title: maintenance ? 'Change maintenance mode?' : 'Save feature flags?',
        body: 'This will change the feature settings in this mock admin panel only. It does not take the live site offline.',
        confirm: 'Save changes',
        danger: maintenance && flags['Maintenance mode'],
        entity: 'flags',
        patch: (o) => {
          o.flags = flags;
        },
        message: 'Preview flags saved',
      })
    )
      setDirty(false);
  }
  return (
    <Panel title="Feature flags" action={<Pill tone="warn">Preview only</Pill>}>
      {Object.entries(flags).map(([key, v]) => (
        <div key={key} className="list-line spread">
          <b>{key}</b>
          <Switch
            label={key}
            checked={v}
            disabled={readOnly}
            title={readOnly ? requires : key}
            onChange={(value) => {
              const next = { ...flags, [key]: value };
              setFlags(next);
              setDirty(JSON.stringify(next) !== JSON.stringify(ops.flags));
            }}
          />
        </div>
      ))}
      <div className="actions mt-5">
        <Button
          onClick={save}
          disabled={pristine || readOnly}
          title={readOnly ? requires : pristine ? 'No unsaved changes' : 'Save changes'}
        >
          Save changes
        </Button>
        <Button
          variant="outline"
          disabled={pristine}
          title={pristine ? 'No unsaved changes' : 'Reset'}
          onClick={() => {
            setFlags(ops.flags);
            setDirty(false);
          }}
        >
          Reset
        </Button>
      </div>
    </Panel>
  );
}
function Catalogs() {
  const { ops, sensitive, requires, readOnly } = useOps();
  const [type, setType] = useState('Categories');
  const [edit, setEdit] = useState<Catalog>();
  const list = ops.catalog.filter((c) => c.type === type);
  const festival = type === 'Festival calendar';
  const existing = edit && list.some((x) => x.id === edit.id);
  async function save(e: FormEvent) {
    e.preventDefault();
    const item = edit;
    if (!item) return;
    const action = existing ? 'Edit' : 'Add';
    if (
      await sensitive({
        action: action + ' catalog entry',
        entity: item.id,
        title: `${action} ${item.name}?`,
        body: `Save this entry under ${type} in the admin preview.`,
        confirm: 'Save',
        patch: (o) => {
          if (existing) o.catalog = o.catalog.map((v) => (v.id === item.id ? item : v));
          else o.catalog.push(item);
        },
        message: 'Catalog updated',
      })
    )
      setEdit(undefined);
  }
  function remove(item: Catalog) {
    return sensitive({
      action: 'Delete catalog entry',
      title: `Delete ${item.name}?`,
      confirm: 'Delete',
      danger: true,
      body: 'Remove this entry from the sample catalog. Existing workspaces are not changed.',
      entity: item.id,
      patch: (o) => {
        o.catalog = o.catalog.filter((c) => c.id !== item.id);
      },
      message: 'Catalog entry removed',
    });
  }
  return (
    <Panel
      title="Catalog"
      action={
        <Button
          size="sm"
          icon={Plus}
          onClick={() => setEdit({ id: uid(), type, name: '', date: '', ne: '' })}
          disabled={readOnly}
          title={readOnly ? requires : 'Add to catalog'}
        >
          Add
        </Button>
      }
    >
      <Tabs
        kind="underline"
        value={type}
        options={['Categories', 'Towns', 'Festival calendar']}
        onChange={setType}
      />
      <DataGrid
        rows={list}
        columns={[
          { name: 'Name', cell: (i) => <b>{i.name}</b>, sort: (i) => i.name },
          ...(festival
            ? [
                { name: 'नेपाली', cell: (i: Catalog) => i.ne },
                { name: 'Date', cell: (i: Catalog) => fmt(i.date), sort: (i: Catalog) => i.date },
              ]
            : []),
          {
            name: 'Actions',
            cell: (i) => (
              <div className="actions">
                <Button
                  size="sm"
                  icon={PenLine}
                  onClick={() => setEdit(i)}
                  disabled={readOnly}
                  title={readOnly ? requires : 'Edit'}
                  variant="outline"
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  icon={Trash2}
                  onClick={() => remove(i)}
                  disabled={readOnly}
                  title={readOnly ? requires : 'Delete'}
                  variant="danger"
                >
                  Delete
                </Button>
              </div>
            ),
          },
        ]}
      />
      {edit && (
        <Modal
          title={(existing ? 'Edit' : 'Add') + ' · ' + type}
          onClose={() => setEdit(undefined)}
          footer={
            <>
              <Button variant="outline" onClick={() => setEdit(undefined)}>
                Cancel
              </Button>
              <Button type="submit" form="catalog-item" disabled={!edit.name.trim()}>
                Save
              </Button>
            </>
          }
        >
          <form id="catalog-item" className="flow" onSubmit={save}>
            <Field label="Name">
              <input
                data-initial
                required
                value={edit.name}
                onChange={(e) => setEdit({ ...edit, name: e.target.value })}
              />
            </Field>
            {festival && (
              <>
                <Field label="Nepali name">
                  <input
                    required
                    value={edit.ne}
                    onChange={(e) => setEdit({ ...edit, ne: e.target.value })}
                  />
                </Field>
                <Field label="Date">
                  <input
                    type="date"
                    required
                    value={edit.date}
                    onChange={(e) => setEdit({ ...edit, date: e.target.value })}
                  />
                </Field>
              </>
            )}
          </form>
        </Modal>
      )}
    </Panel>
  );
}
function System() {
  const { copy } = useOps();
  const info = {
    API: 'v1 · Preview adapter',
    Environment: process.env.NEXT_PUBLIC_ENVIRONMENT === 'Production' ? 'Production' : 'Staging',
    'Meta OAuth': 'Not configured',
    'Payment gateway': 'Not connected',
    'SMS / WhatsApp': 'Not configured',
    'Time zone': 'Asia/Kathmandu',
  };
  return (
    <Panel title="System information">
      {Object.entries(info).map(([name, value]) => (
        <div key={name} className="list-line spread flex-wrap">
          <b>{name}</b>
          <span className="muted">{value}</span>
        </div>
      ))}
      <Button
        className="mt-6"
        variant="outline"
        icon={Copy}
        onClick={() => copy(JSON.stringify(info, null, 2), 'Support bundle copied')}
      >
        Copy support bundle
      </Button>
    </Panel>
  );
}
export default function AdminSettings() {
  const { query, go } = useOps();
  const tabs = ['Staff', 'Feature flags', 'Catalog', 'System info'];
  const tab = tabs.find((t) => query.get('tab') === t) || 'Staff';
  return (
    <>
      <Header
        title="Staff & settings"
        sub="Preview access, publishing catalogs and system configuration."
      />
      <div className="flow">
        <Tabs
          kind="pills"
          label="Admin settings"
          value={tab}
          onChange={(v) => go('/admin/settings?tab=' + encodeURIComponent(v))}
          options={tabs}
        />
        {tab === 'Staff' ? (
          <StaffList />
        ) : tab === 'Feature flags' ? (
          <Flags />
        ) : tab === 'Catalog' ? (
          <Catalogs />
        ) : (
          <System />
        )}
      </div>
    </>
  );
}
