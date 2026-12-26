'use client';
import { useState } from 'react';
import { ArrowLeft, Files, Plus, Sparkles, Trash2 } from 'lucide-react';
import { generate, home, offer } from '@/services/core';
import { useApp } from '@/ui/state';
import {
  Alert,
  Brand,
  Button,
  Empty,
  Field,
  Header,
  Menu,
  Meter,
  Panel,
  Pill,
  PlatformMark,
  Select,
  Status,
  Switch,
  Tabs,
  Wing,
} from '@/ui/kit';
import { Poster } from './Creative';
import { Rhythm } from './Dashboard';
const colors = [
  ['Ink', '#19191C'],
  ['Muted', '#696C73'],
  ['Paper', '#F7F2E8'],
  ['Desk', '#F6F6F7'],
  ['Vermilion', '#C72E28'],
  ['Wine', '#7E1018'],
  ['Marigold', '#E8A23A'],
  ['Teal', '#177A67'],
  ['Info', '#315FD8'],
  ['Warning', '#965504'],
  ['Danger', '#B42318'],
  ['Border', '#E6E5E5'],
];
export default function StyleGuide() {
  const { role, ask, toast } = useApp();
  const [on, set] = useState(true);
  const [tab, change] = useState('English');
  const [kind, setKind] = useState('Business');
  return (
    <div className="min-h-dvh p-5 md:p-10">
      <main id="content" className="max-w-[1120px] mx-auto">
        <div className="spread mb-9 flex-wrap">
          <Brand href="/?site=1" />
          <Button variant="outline" icon={ArrowLeft} href={role === 'GUEST' ? '/?site=1' : home(role)}>
            Back to Redflie
          </Button>
        </div>
        <Header
          title="The Redflie design system"
          sub="A publishing desk with the warmth of a Nepali letterpress poster."
        />
        <div className="flow">
          <Panel title="Color" action={<Pill>Light theme</Pill>}>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {colors.map(([name, hex]) => (
                <div key={name}>
                  <div className="h-20 rounded-xl mb-2" style={{ background: hex }} />
                  <b>{name}</b>
                  <small className="block">{hex}</small>
                </div>
              ))}
            </div>
          </Panel>
          <div className="grid-two">
            <Panel title="Typography">
              <p className="text-4xl font-display tracking-tight my-3">Good afternoon, Anisha.</p>
              <p className="text-lg">Plan a post for the people nearby.</p>
              <p className="text-2xl my-4" lang="ne">
                नमस्कार, आजको विशेष अफर
              </p>
              <small>
                Bricolage Grotesque for headlines and metrics. Figtree for controls and body. Noto Sans
                Devanagari for Nepali.
              </small>
              <p className="mt-3">12 · 14 · 16 · 18 · 24 · 32 · 44 · 64</p>
            </Panel>
            <Panel title="Composition">
              <div className="flow">
                <div className="row">
                  <Wing />
                  <b>Brand mark</b>
                </div>
                <div className="row">
                  <PlatformMark platform="Instagram" size={28} />
                  <PlatformMark platform="Facebook" size={28} />
                  Publishing channels
                </div>
                <p>
                  4 px rhythm · 20 px panel radius · 12 px input radius · pill actions. White panels on a
                  soft gray desk, rice paper on public surfaces.
                </p>
                <p>
                  Use vermilion for actions, marigold for festivals and outlined danger buttons for
                  destructive actions.
                </p>
              </div>
            </Panel>
          </div>
          <Panel title="Actions & overlays">
            <div className="actions">
              <Button icon={Sparkles} onClick={() => toast('Post generated')}>
                Generate post
              </Button>
              <Button variant="outline" onClick={() => toast('Draft saved')}>
                Save draft
              </Button>
              <Button variant="ghost" onClick={() => toast('This is a design preview', 'info')}>
                More information
              </Button>
              <Button
                variant="danger"
                icon={Trash2}
                onClick={async () => {
                  if (
                    await ask({
                      title: 'Delete this sample?',
                      body: 'This demonstrates the confirmation pattern. No records will be changed.',
                      confirm: 'Delete',
                      danger: true,
                    })
                  )
                    toast('Sample confirmation complete');
                }}
              >
                Delete
              </Button>
              <Button disabled title="Coming soon">
                Upload file
              </Button>
              <Menu
                items={[
                  { name: 'Success message', run: () => toast('All changes saved') },
                  { name: 'Error message', run: () => toast('Try again', 'error') },
                ]}
              />
            </div>
          </Panel>
          <div className="grid-two">
            <Panel title="Form controls">
              <div className="flow">
                <Field label="Town / city">
                  <input placeholder="Kathmandu" />
                </Field>
                <Field label="Profile">
                  <Select
                    value={kind}
                    onChange={setKind}
                    label="Profile"
                    options={['Creator', 'Business', 'Shopper']}
                  />
                </Field>
                <div className="spread">
                  <Tabs options={['English', 'नेपाली']} value={tab} onChange={change} />
                  <Switch checked={on} onChange={set} label="Enabled" />
                </div>
                <Meter label="Posts" value={12} limit={20} />
              </div>
            </Panel>
            <Panel title="States">
              <div className="flow">
                <div className="actions">
                  {['Scheduled', 'Published', 'Draft', 'Failed', 'Paused'].map((s) => (
                    <Status key={s} value={s} />
                  ))}
                </div>
                <Alert>Attach media to publish an image.</Alert>
                <Alert tone="warn">You’ve used 80% of your plan.</Alert>
                <Alert
                  tone="error"
                  action={
                    <Button size="sm" variant="white" onClick={() => toast('Sample refreshed')}>
                      Try again
                    </Button>
                  }
                >
                  We couldn’t load this post.
                </Alert>
              </div>
            </Panel>
          </div>
          <div className="split-grid">
            <div className="flow">
              <Rhythm />
              <Panel title="Compact table">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Account</th>
                      <th>Platform</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Himalayan Threads</td>
                      <td>
                        <PlatformMark platform="Instagram" />
                      </td>
                      <td>
                        <Status value="Active" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </Panel>
              <Panel>
                <Empty title="No drafts yet" icon={Files} sub="Start with a short brief." compact>
                  <Button icon={Plus} href="/register">
                    Get started
                  </Button>
                </Empty>
              </Panel>
            </div>
            <Panel title="4:5 poster frame">
              <Poster art={generate(offer, tab === 'नेपाली' ? 'ne' : 'en', 0, 'Himalayan Threads')} />
            </Panel>
          </div>
        </div>
      </main>
    </div>
  );
}
