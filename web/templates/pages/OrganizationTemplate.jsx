import * as React from 'react';
import { Grid3x3, Layers, MapPin, Network, Plus, Users } from 'lucide-react';
import { cn } from '../lib/utils';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

/**
 * OrganizationTemplate — content mirror of the REAL 'Organization Management'
 * screen (web/src/modules/hrms/components/organization/OrganizationManagement.jsx
 * + OrgChart.jsx): module KPI strip → section switcher (Organization Chart /
 * Departments / Teams / Designations & Job Titles / Locations & Branches) →
 * the Reporting Hierarchy tree with real toolbar (legend, zoom −/%/+/Fit,
 * Expand All / Collapse All, chevron collapse) and the real seed tree
 * (Rashad Ahmed CEO → 5 heads/employees) → per-section table + the real add
 * forms (Add Department / Add Team / Add Designation / Add New Branch). UI only.
 */

const SECTIONS = [
  { id: 'chart', label: 'Organization Chart', icon: Network },
  { id: 'departments', label: 'Departments', icon: Grid3x3 },
  { id: 'teams', label: 'Teams', icon: Users },
  { id: 'designations', label: 'Designations & Job Titles', icon: Layers },
  { id: 'locations', label: 'Locations & Branches', icon: MapPin },
];

// Real initialDepartments (mockData) — the module seeds these into Firestore.
const DEPARTMENTS = [
  { name: 'Academic Faculty & Counseling', head: 'Habiba', headcount: 2, costCenter: 'CC-ACAD', budget: '₹18,00,000', established: '2022-01-01' },
  { name: 'Student Counseling & Admissions', head: 'AL Hannan', headcount: 1, costCenter: 'CC-ADM', budget: '₹10,00,000', established: '2022-01-01' },
  { name: 'Overseas & PTE Faculty', head: 'SYID', headcount: 1, costCenter: 'CC-PTE', budget: '₹8,00,000', established: '2023-01-01' },
  { name: 'Campus Operations', head: 'Sabita', headcount: 1, costCenter: 'CC-OPS', budget: '₹4,50,000', established: '2022-01-01' },
];

const DESIGNATION_DEPARTMENTS = ['Academic Faculty & Counseling', 'Student Counseling & Admissions', 'Academic Faculty', 'Overseas & PTE Faculty', 'Campus Operations', 'Executive Leadership'];

// Real OrgChart seed: root + 5 staff (dept heads from the seed roster + the
// safety-sweep employee) — exactly as OrgChart.jsx builds the dynamic tree.
const CHART_ROOT = { id: 'AMB-KEAR', name: 'Rashad Ahmed', tag: 'CEO / Governing Body', title: 'Institute Owner & Director', dept: 'Executive Leadership', reports: 5 };
const CHART_CHILDREN = [
  { id: 'AMB-001', name: 'Habiba', tag: 'Department Head', title: 'Counselor', dept: 'Counseling' },
  { id: 'AMB-002', name: 'AL Hannan', tag: 'Department Head', title: 'Counselor', dept: 'Counseling' },
  { id: 'AMB-004', name: 'SYID', tag: 'Department Head', title: 'Overseas Specialist', dept: 'Overseas' },
  { id: 'AMB-005', name: 'Sabita', tag: 'Department Head', title: 'Maid', dept: 'Housekeeping' },
  { id: 'AMB-003', name: 'Safa Mahveen', tag: 'Employee', title: 'Trainer', dept: 'Trainer' },
];

const TAG_CLS = {
  'CEO / Governing Body': 'bg-[#0f172a] text-[#f8fafc]',
  'Department Head': 'bg-[#dbeafe] text-[#1d4ed8]',
  Manager: 'bg-[#dcfce7] text-[#15803d]',
  Employee: 'bg-[#f1f5f9] text-[#64748b]',
};

// Real avatar fallback palette (OrgChart AVATAR_FALLBACK_COLORS by id hash).
const AVATAR_COLORS = ['#dbeafe', '#dcfce7', '#fef3c7', '#ede9fe', '#cffafe', '#ffedd5'];
const avatarStyle = (id) => ({
  background: AVATAR_COLORS[(id || '').split('').reduce((s, ch) => s + ch.charCodeAt(0), 0) % AVATAR_COLORS.length],
  color: '#1e293b',
});

const NodeCard = ({ node, root = false, collapsed, onToggle, selected, onSelect }) => (
  <div
    role="button"
    tabIndex={0}
    aria-expanded={root ? !collapsed : undefined}
    onClick={() => onSelect(selected ? null : node)}
    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(selected ? null : node); } }}
    className={cn(
      'relative flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] border-[1.5px] bg-white px-3 py-2.5 text-left shadow-sm transition-colors',
      selected ? 'border-primary ring-primary/20 ring-2' : 'border-line hover:border-primary/40',
      root && !selected && 'border-primary/40',
    )}
  >
    {root ? (
      <button
        type="button"
        aria-label={collapsed ? `Expand ${node.name}` : `Collapse ${node.name}`}
        onClick={(e) => { e.stopPropagation(); onToggle(); }}
        className="border-line text-muted hover:border-primary hover:bg-blue-50 hover:text-primary flex size-7 shrink-0 items-center justify-center rounded-md border text-xs"
      >
        {collapsed ? '›' : '⌄'}
      </button>
    ) : (
      <span aria-hidden className="size-7 shrink-0" />
    )}
    <span style={avatarStyle(node.id)} className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-slate-200 text-[13px] font-extrabold">
      {node.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
    </span>
    <span className="min-w-0 flex-1">
      <span className="text-ink block truncate text-[13.5px] font-bold">{node.name}</span>
      <span className="mt-px block">
        <span className={cn('inline-block rounded-full px-[7px] py-px text-[9.5px] font-extrabold tracking-wide uppercase', TAG_CLS[node.tag])}>{node.tag}</span>
      </span>
      <span className="block truncate text-[11.5px] text-slate-600">{node.title}</span>
      <span className="mt-1 block">
        <span className="bg-surface text-muted inline-block rounded-full px-2 py-0.5 text-[10.5px] font-semibold">{node.dept}</span>
      </span>
    </span>
    {root && <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10.5px] font-extrabold text-blue-600" title={`${node.reports} reports`}>{node.reports}</span>}
  </div>
);

export function OrganizationTemplate() {
  const [section, setSection] = React.useState('chart');
  const [newDept, setNewDept] = React.useState('');
  const [depts, setDepts] = React.useState(DEPARTMENTS);

  // Teams tab (real: table + Add Team form)
  const [teams, setTeams] = React.useState([
    { name: 'Academic & Training Squad', department: 'Academic Faculty & Counseling', members: 2 },
    { name: 'Counseling & Overseas Squad', department: 'Student Counseling & Admissions', members: 2 },
    { name: 'Campus Facilities & Support', department: 'Campus Operations', members: 1 },
  ]);
  const [newTeam, setNewTeam] = React.useState({ name: '', department: '' });

  // Designations tab (real initialDesignations: table + Add Designation form)
  const [designations, setDesignations] = React.useState([
    { title: 'Senior Counselor & Faculty Lead', department: 'Academic Faculty & Counseling', grade: 'L4 — Lead', band: '₹65,000 – ₹85,000' },
    { title: 'Counselor / Admissions', department: 'Student Counseling & Admissions', grade: 'L3 — Senior', band: '₹40,000 – ₹55,000' },
    { title: 'Faculty Trainer', department: 'Academic Faculty', grade: 'L2 — Faculty', band: '₹38,000 – ₹50,000' },
    { title: 'Overseas Specialist', department: 'Overseas & PTE Faculty', grade: 'L3 — Senior', band: '₹45,000 – ₹60,000' },
    { title: 'Campus Facilities & Support', department: 'Campus Operations', grade: 'L1 — Staff', band: '₹20,000 – ₹28,000' },
  ]);
  const [newDesig, setNewDesig] = React.useState({ title: '', department: '', grade: '' });

  // Locations tab (real: BranchContext starts empty — "—" KPI, "No branches yet" + Add New Branch)
  const [branches, setBranches] = React.useState([]);
  const [newBranch, setNewBranch] = React.useState({ name: '', city: '', address: '' });

  // Chart toolbar state (real OrgChart): zoom fits to 75%, chevron collapses the root branch
  const [zoom, setZoom] = React.useState(0.75);
  const [rootCollapsed, setRootCollapsed] = React.useState(false);
  const [selectedNode, setSelectedNode] = React.useState(null);

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="Organization Management — Structure & Reporting Hierarchy" description="Ambrits Training Institute • Production Isolated Portal" />

      {/* Module KPI strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Departments', val: String(depts.length), sub: 'Academic · Counseling · Overseas · Operations' },
          { label: 'Teams', val: String(teams.length), sub: 'Cross-functional pods' },
          { label: 'Designations', val: String(designations.length), sub: 'Graded G2 → G5' },
          { label: 'Locations', val: branches.length ? String(branches.length) : '—', sub: `${branches.filter((b) => b.status === 'Active').length} active` },
        ].map((k) => (
          <div key={k.label} className="bg-card border-line rounded-xl border p-4 shadow-sm">
            <p className="text-muted text-[11.5px] font-bold tracking-wide uppercase">{k.label}</p>
            <p className="text-ink mt-1 text-[26px] leading-none font-extrabold">{k.val}</p>
            <p className="text-muted/80 mt-1.5 text-[11.5px]">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* Section switcher */}
      <div role="tablist" aria-label="Organization sections" className="flex flex-wrap gap-1.5">
        {SECTIONS.map((s) => {
          const Icon = s.icon;
          const active = section === s.id;
          return (
            <button key={s.id} type="button" role="tab" aria-selected={active} onClick={() => setSection(s.id)}
              className={cn('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors', active ? 'bg-primary text-white' : 'text-muted hover:bg-surface hover:text-ink')}>
              <Icon className="size-3.5" /> {s.label}
            </button>
          );
        })}
      </div>

      {/* ── Reporting Hierarchy (real OrgChart) ── */}
      {section === 'chart' && (
        <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
          <h3 className="text-ink flex items-center gap-2 text-base font-bold"><Network className="size-4" /> Reporting Hierarchy</h3>
          <p className="text-muted mt-1 text-xs">CEO → Department Head → Manager → Employees. Click a node to select it; use the chevron to collapse or expand its branch.</p>

          {/* Toolbar: legend + people count + zoom + expand/collapse (real org-chart-toolbar) */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-slate-900 px-2 py-0.5 text-[10.5px] font-extrabold tracking-wide text-white uppercase">CEO</span>
              <span className="rounded bg-blue-100 px-2 py-0.5 text-[10.5px] font-extrabold tracking-wide text-blue-700 uppercase">Dept Head</span>
              <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10.5px] font-extrabold tracking-wide text-emerald-700 uppercase">Manager</span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[10.5px] font-extrabold tracking-wide text-slate-600 uppercase">Employee</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted text-[11.5px] font-semibold">{CHART_CHILDREN.length} people in hierarchy</span>
              <div className="border-line flex items-center overflow-hidden rounded-lg border">
                <button type="button" aria-label="Zoom out" className="text-muted hover:bg-surface px-2.5 py-1 text-sm font-bold" onClick={() => setZoom((z) => Math.max(0.4, Math.round((z - 0.05) * 100) / 100))}>−</button>
                <button type="button" title="Reset zoom to 100%" className="text-ink hover:bg-surface border-line border-x px-2.5 py-1 text-[11.5px] font-bold" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
                <button type="button" aria-label="Zoom in" className="text-muted hover:bg-surface px-2.5 py-1 text-sm font-bold" onClick={() => setZoom((z) => Math.min(1.5, Math.round((z + 0.05) * 100) / 100))}>+</button>
                <button type="button" className="text-muted hover:bg-surface border-line border-l px-2.5 py-1 text-[11.5px] font-semibold" onClick={() => setZoom(0.75)}>Fit</button>
              </div>
              <Button variant="outline" size="sm" className="h-7 text-[11.5px]" onClick={() => setRootCollapsed(false)}>Expand All</Button>
              <Button variant="outline" size="sm" className="h-7 text-[11.5px]" onClick={() => setRootCollapsed(true)}>Collapse All</Button>
            </div>
          </div>

          {/* Chart canvas — centered top-down tree with connector lines */}
          <div className="border-line mt-4 overflow-x-auto rounded-xl border bg-slate-50/60 p-4">
            <div style={{ zoom }} className="mx-auto w-max min-w-full">
              <div className="mx-auto w-fit">
                <NodeCard node={CHART_ROOT} root collapsed={rootCollapsed} onToggle={() => setRootCollapsed((v) => !v)} selected={selectedNode?.id === CHART_ROOT.id} onSelect={setSelectedNode} />
              </div>
              {!rootCollapsed && (
                <>
                  <span className="bg-slate-300 mx-auto block h-5 w-px" />
                  <div className="relative">
                    <span className="bg-slate-300 absolute top-0 right-[10%] left-[10%] h-px" />
                    <div className="grid grid-cols-2 gap-4 pt-0 sm:grid-cols-3 xl:grid-cols-5">
                      {CHART_CHILDREN.map((c) => (
                        <div key={c.id} className="flex flex-col items-center">
                          <span className="bg-slate-300 h-5 w-px" />
                          <NodeCard node={c} selected={selectedNode?.id === c.id} onSelect={setSelectedNode} />
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Selected-node detail bar (real OrgChart) */}
          {selectedNode && (
            <div className="border-slate-300 bg-surface mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 px-5">
              <div className="flex items-center gap-3">
                <span style={avatarStyle(selectedNode.id)} className="flex size-10 items-center justify-center rounded-full text-[15px] font-extrabold">
                  {selectedNode.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-ink text-[15px]">{selectedNode.name}</strong>
                    <code className="border-line bg-card rounded border px-1.5 py-px text-[11px]">{selectedNode.id}</code>
                    <span className={cn('rounded-full px-[7px] py-px text-[9.5px] font-extrabold tracking-wide uppercase', TAG_CLS[selectedNode.tag])}>{selectedNode.tag}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {selectedNode.title} • <strong>{selectedNode.dept}</strong>
                    {selectedNode.id === CHART_ROOT.id && ` • ${CHART_ROOT.reports} direct report(s)`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {selectedNode.id === CHART_ROOT.id && (
                  <Button variant="outline" size="sm" className="h-7 text-[11.5px]" onClick={() => setRootCollapsed((v) => !v)}>
                    {rootCollapsed ? 'Expand Branch' : 'Collapse Branch'}
                  </Button>
                )}
                <Button variant="outline" size="sm" className="h-7 text-[11.5px]" onClick={() => setSelectedNode(null)}>Clear Selection ✕</Button>
              </div>
            </div>
          )}

          <p className="text-muted/70 mt-3 text-center text-[11px]">Tip: use the chevron on a node to collapse or expand its branch.</p>
        </div>
      )}

      {/* Departments */}
      {section === 'departments' && (
        <div className="flex flex-col gap-4">
          <div className="bg-card border-line overflow-x-auto rounded-xl border shadow-sm">
            <table className="w-full text-sm">
              <thead><tr className="bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
                {['Department', 'Head', 'Headcount', 'Cost Center', 'Budget', ''].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
              </tr></thead>
              <tbody>
                {depts.map((d) => (
                  <tr key={d.name} className="border-line border-t">
                    <td className="px-4 py-3"><p className="font-bold">{d.name}</p><p className="text-muted text-[11px]">Since {d.established}</p></td>
                    <td className="px-4 py-3 text-xs">{d.head}</td>
                    <td className="px-4 py-3 text-xs font-bold">{d.headcount}</td>
                    <td className="px-4 py-3"><code className="text-[11px]">{d.costCenter}</code></td>
                    <td className="text-muted px-4 py-3 text-xs">{d.budget}</td>
                    <td className="px-4 py-3"><Button variant="outline" size="sm" className="text-red-600 border-red-200 h-7 text-[11px]" onClick={() => setDepts((p) => p.filter((x) => x.name !== d.name))}>Delete</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-card border-line max-w-md rounded-xl border p-5 shadow-sm">
            <h4 className="text-ink mb-3 text-sm font-bold">Add Department</h4>
            <div className="flex gap-2">
              <input value={newDept} onChange={(e) => setNewDept(e.target.value)} placeholder="Department name" className="border-line bg-surface flex-1 rounded-md border px-3 py-2 text-sm" />
              <Button variant="default" size="sm" disabled={!newDept.trim()} className="font-bold" onClick={() => { setDepts((p) => [...p, { name: newDept.trim(), head: '—', headcount: 0, costCenter: '—', established: new Date().toISOString().slice(0, 10) }]); setNewDept(''); }}>
                <Plus /> Add
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Teams — real: table + Add Team form (name + department select) */}
      {section === 'teams' && (
        <div className="flex flex-col gap-4">
          <div className="bg-card border-line overflow-x-auto rounded-xl border shadow-sm">
            <table className="w-full text-sm">
              <thead><tr className="bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
                {['Team', 'Department', 'Members', ''].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
              </tr></thead>
              <tbody>
                {teams.map((t) => (
                  <tr key={t.name} className="border-line border-t">
                    <td className="px-4 py-3 font-bold">{t.name}</td>
                    <td className="px-4 py-3"><span className="bg-primary/10 text-primary rounded px-2 py-0.5 text-[11px] font-bold">{t.department}</span></td>
                    <td className="px-4 py-3"><span className="bg-surface border-line text-muted rounded-full border px-2.5 py-0.5 text-[11px] font-bold">{t.members} members</span></td>
                    <td className="px-4 py-3"><Button variant="outline" size="sm" className="text-red-600 border-red-200 h-7 text-[11px]" onClick={() => setTeams((p) => p.filter((x) => x.name !== t.name))}>Delete</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-card border-line max-w-md rounded-xl border p-5 shadow-sm">
            <h4 className="text-ink mb-3 text-sm font-bold">Add Team</h4>
            <div className="flex flex-col gap-2">
              <input value={newTeam.name} onChange={(e) => setNewTeam((p) => ({ ...p, name: e.target.value }))} placeholder="Team name" className="border-line bg-surface rounded-md border px-3 py-2 text-sm" />
              <select value={newTeam.department} onChange={(e) => setNewTeam((p) => ({ ...p, department: e.target.value }))} className="border-line bg-surface rounded-md border px-3 py-2 text-sm">
                <option value="">— Select Department —</option>
                {depts.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
              </select>
              <Button variant="default" size="sm" disabled={!newTeam.name.trim() || !newTeam.department} className="self-start font-bold" onClick={() => { setTeams((p) => [...p, { ...newTeam, members: 0 }]); setNewTeam({ name: '', department: '' }); }}>
                <Plus /> Add Team
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Designations — real: table + Add Designation form (title + department + grade) */}
      {section === 'designations' && (
        <div className="flex flex-col gap-4">
          <div className="bg-card border-line overflow-x-auto rounded-xl border shadow-sm">
            <table className="w-full text-sm">
              <thead><tr className="bg-surface text-muted text-left text-[11px] font-bold tracking-wide uppercase">
                {['Job Title', 'Department', 'Grade', 'Salary Band', ''].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
              </tr></thead>
              <tbody>
                {designations.map((d) => (
                  <tr key={d.title} className="border-line border-t">
                    <td className="px-4 py-3 font-bold">{d.title}</td>
                    <td className="px-4 py-3"><span className="bg-primary/10 text-primary rounded px-2 py-0.5 text-[11px] font-bold">{d.department}</span></td>
                    <td className="px-4 py-3 text-xs font-semibold">{d.grade}</td>
                    <td className="px-4 py-3 text-xs">{d.band}</td>
                    <td className="px-4 py-3"><Button variant="outline" size="sm" className="text-red-600 border-red-200 h-7 text-[11px]" onClick={() => setDesignations((p) => p.filter((x) => x.title !== d.title))}>Delete</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="bg-card border-line max-w-md rounded-xl border p-5 shadow-sm">
            <h4 className="text-ink mb-3 text-sm font-bold">Add Designation</h4>
            <div className="flex flex-col gap-2">
              <input value={newDesig.title} onChange={(e) => setNewDesig((p) => ({ ...p, title: e.target.value }))} placeholder="Job title" className="border-line bg-surface rounded-md border px-3 py-2 text-sm" />
              <select value={newDesig.department} onChange={(e) => setNewDesig((p) => ({ ...p, department: e.target.value }))} className="border-line bg-surface rounded-md border px-3 py-2 text-sm">
                <option value="">— Select Department —</option>
                {depts.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
              </select>
              <input value={newDesig.grade} onChange={(e) => setNewDesig((p) => ({ ...p, grade: e.target.value }))} placeholder="Grade (e.g. L3 — Senior)" className="border-line bg-surface rounded-md border px-3 py-2 text-sm" />
              <Button variant="default" size="sm" disabled={!newDesig.title.trim() || !newDesig.department} className="self-start font-bold" onClick={() => { setDesignations((p) => [...p, { ...newDesig, band: '—' }]); setNewDesig({ title: '', department: '', grade: '' }); }}>
                <Plus /> Add Designation
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Locations — real: branch cards (context starts empty) + Add New Branch form */}
      {section === 'locations' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {branches.length === 0 && (
              <p className="text-muted border-line rounded-xl border border-dashed p-4 md:col-span-2">No branches yet. Add one below.</p>
            )}
            {branches.map((b) => (
              <div key={b.name} className="bg-card border-line rounded-xl border p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="bg-primary/10 text-primary rounded-lg p-2"><MapPin className="size-4" /></span>
                    <div><p className="text-ink text-sm font-bold">{b.name}</p><p className="text-muted text-xs">{b.city || 'Campus'}</p></div>
                  </div>
                  <Badge variant="accent">{b.status}</Badge>
                </div>
                <p className="text-muted mt-3 text-xs">{b.address}</p>
                <div className="border-line text-muted mt-3 flex items-center justify-between border-t pt-3 text-[11px]">
                  <span>Employees: <strong className="text-ink">0</strong></span>
                </div>
              </div>
            ))}
          </div>
          <div className="bg-card border-line max-w-md rounded-xl border p-5 shadow-sm">
            <h4 className="text-ink mb-3.5 text-sm font-bold">Add New Branch</h4>
            <div className="flex flex-col gap-2.5">
              <input value={newBranch.name} onChange={(e) => setNewBranch((p) => ({ ...p, name: e.target.value }))} placeholder="Branch name (e.g. Dilsukhnagar Campus)" className="border-line bg-surface rounded-md border px-3 py-2 text-sm" />
              <input value={newBranch.city} onChange={(e) => setNewBranch((p) => ({ ...p, city: e.target.value }))} placeholder="City" className="border-line bg-surface rounded-md border px-3 py-2 text-sm" />
              <input value={newBranch.address} onChange={(e) => setNewBranch((p) => ({ ...p, address: e.target.value }))} placeholder="Full address" className="border-line bg-surface rounded-md border px-3 py-2 text-sm" />
              <Button variant="default" size="sm" disabled={!newBranch.name.trim()} className="self-start font-bold" onClick={() => { setBranches((p) => [...p, { ...newBranch, status: 'Active' }]); setNewBranch({ name: '', city: '', address: '' }); }}>
                <Plus /> Create Branch
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
