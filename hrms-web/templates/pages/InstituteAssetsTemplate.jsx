import * as React from 'react';
import { Briefcase, Download, Eye, Package, Plus, X } from 'lucide-react';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';
import { assets } from '../data/hrmsFixtures';

/**
 * InstituteAssetsTemplate — content mirror of the REAL 'Institute Assets'
 * screen (AssetManagement.jsx): 5 KPI cards (Total Assets / Total Value /
 * Under Maintenance / Unassigned / Recently Added) → search + All Categories
 * (the 7 real categories) + All Conditions (Good / Under Maintenance /
 * Damaged / Lost) + Export + Register Asset → table (Asset ID, Item Name,
 * Category pill, inline Condition select, Assigned To or Unassigned,
 * Purchase Value, Location, view/transfer actions) → Register New Asset
 * modal (Item Name*, Category*, Serial Number, Purchase Date*, Purchase
 * Value (₹)*, Initial Condition, Assigned To, Location/Branch*, Warranty
 * Expiry, Notes) → Asset Details modal (info grid, Current Status, Asset
 * History) → Transfer Asset modal (asset + current custodian, New
 * Custodian*, Transfer Note / Reason). UI only.
 */

const CATEGORIES = ['Hardware', 'Furniture', 'Pedagogy Tools', 'Lab Equipment', 'Stationery', 'Software Licenses', 'Vehicles'];
const CONDITIONS = ['Good', 'Under Maintenance', 'Damaged', 'Lost'];

const STAFF = { 'AMB-001': 'Habiba', 'AMB-002': 'AL Hannan', 'AMB-003': 'Safa Mahveen', 'AMB-004': 'SYID', 'AMB-005': 'Sabita' };

const ROWS = assets.map((a) => ({ ...a, assetId: a.id, assignedName: a.assignedToId ? STAFF[a.assignedToId] : null, createdAt: a.purchaseDate }));

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN') : '-');

const COND_CLS = { Good: 'bg-emerald-100 text-emerald-700', 'Under Maintenance': 'bg-amber-100 text-amber-700', Damaged: 'bg-red-100 text-red-700', Lost: 'bg-red-100 text-red-700' };
const CAT_CLS = { Hardware: 'bg-blue-100 text-blue-700', Furniture: 'bg-amber-100 text-amber-700', Vehicles: 'bg-emerald-100 text-emerald-700', 'Lab Equipment': 'bg-violet-100 text-violet-700', 'Software Licenses': 'bg-teal-100 text-teal-700' };

export function InstituteAssetsTemplate() {
  const [searchTerm, setSearchTerm] = React.useState('');
  const [filterCategory, setFilterCategory] = React.useState('All');
  const [filterCondition, setFilterCondition] = React.useState('All');
  const [selected, setSelected] = React.useState(null);
  const [showRegister, setShowRegister] = React.useState(false);
  const [transferTarget, setTransferTarget] = React.useState(null);

  const filtered = ROWS.filter((a) =>
    (a.name.toLowerCase().includes(searchTerm.toLowerCase()) || a.assetId.toLowerCase().includes(searchTerm.toLowerCase())) &&
    (filterCategory === 'All' || a.category === filterCategory) &&
    (filterCondition === 'All' || a.condition === filterCondition));

  const totalAssets = ROWS.length;
  const totalValue = ROWS.reduce((s, a) => s + (Number(a.purchaseValue) || 0), 0);
  const underMaintenance = ROWS.filter((a) => a.condition === 'Under Maintenance').length;
  const unassigned = ROWS.filter((a) => !a.assignedName).length;
  const recentlyAdded = ROWS.filter((a) => new Date(a.createdAt || a.purchaseDate) >= new Date(Date.now() - 30 * 86400000)).length;

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="Institute Assets" description="Asset register — hardware, furniture, lab equipment, software licenses and their custodians" />

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-xs">Total Assets</p><p className="text-primary text-xl font-bold">{totalAssets}</p></div>
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-xs">Total Value</p><p className="text-primary text-xl font-bold">{inr(totalValue)}</p></div>
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-xs">Under Maintenance</p><p className="text-xl font-bold text-amber-600">{underMaintenance}</p></div>
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-xs">Unassigned</p><p className="text-xl font-bold text-red-600">{unassigned}</p></div>
        <div className="bg-card border-line rounded-xl border p-4 shadow-sm"><p className="text-muted text-xs">Recently Added</p><p className="text-xl font-bold text-emerald-600">{recentlyAdded}</p></div>
      </div>

      {/* Header actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2.5">
          <input placeholder="Search by name or ID..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="border-line w-64 rounded-lg border px-3 py-2 text-xs" />
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="border-line rounded-lg border px-3 py-2 text-xs">
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={filterCondition} onChange={(e) => setFilterCondition(e.target.value)} className="border-line rounded-lg border px-3 py-2 text-xs">
            <option value="All">All Conditions</option>
            {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm"><Download className="size-3.5" /> Export</Button>
          <Button variant="default" size="sm" className="font-bold" onClick={() => setShowRegister(true)}><Plus /> Register Asset</Button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border-line overflow-hidden rounded-xl border shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-190 text-xs">
            <thead>
              <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                <th className="px-4 py-2.5">Asset ID</th><th className="px-4 py-2.5">Item Name</th><th className="px-4 py-2.5">Category</th><th className="px-4 py-2.5">Condition</th><th className="px-4 py-2.5">Assigned To</th><th className="px-4 py-2.5">Purchase Value</th><th className="px-4 py-2.5">Location</th><th className="px-4 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.assetId} className="border-line border-t hover:bg-surface/50">
                  <td className="text-ink px-4 py-3 font-semibold"><code className="text-[11px]">{a.assetId}</code></td>
                  <td className="text-ink px-4 py-3 font-medium">{a.name}</td>
                  <td className="px-4 py-3"><span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold', CAT_CLS[a.category] || 'bg-slate-100 text-slate-600')}>{a.category}</span></td>
                  <td className="px-4 py-3"><select defaultValue={a.condition} className="border-line rounded border px-1.5 py-1 text-[11px]">{CONDITIONS.map((c) => <option key={c}>{c}</option>)}</select></td>
                  <td className="px-4 py-3">{a.assignedName || <span className="text-slate-400">Unassigned</span>}</td>
                  <td className="px-4 py-3">{inr(a.purchaseValue)}</td>
                  <td className="text-muted px-4 py-3">{a.location}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button type="button" title="View Details" onClick={() => setSelected(a)} className="text-primary"><Eye className="size-4" /></button>
                      <button type="button" title="Transfer Custodian" onClick={() => setTransferTarget(a)} className="text-amber-600"><Briefcase className="size-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={8} className="text-muted px-4 py-8 text-center text-xs">No assets found matching criteria.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Register New Asset — overlay modal (real: centered white modal + X) */}
      {showRegister && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setShowRegister(false)}>
      <div className="flex max-h-[90vh] w-125 max-w-full flex-col overflow-hidden rounded-xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Package className="size-4.5" /></span>
          <div className="flex-1">
            <h3 className="text-base font-bold">Register New Asset</h3>
            <p className="text-xs text-white/75">Add hardware, furniture or lab equipment to the institute register.</p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setShowRegister(false)}><X className="size-4.5" /></button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-6">
          <label className="block"><span className="text-ink mb-1 block text-[13px]">Item Name *</span><input className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="text-ink mb-1 block text-[13px]">Category *</span><select className="border-line w-full rounded-lg border px-3 py-2 text-xs">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="block"><span className="text-ink mb-1 block text-[13px]">Serial Number</span><input className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
            <label className="block"><span className="text-ink mb-1 block text-[13px]">Purchase Date *</span><input type="date" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
            <label className="block"><span className="text-ink mb-1 block text-[13px]">Purchase Value (₹) *</span><input type="number" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
            <label className="block"><span className="text-ink mb-1 block text-[13px]">Initial Condition</span><select className="border-line w-full rounded-lg border px-3 py-2 text-xs">{CONDITIONS.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="block"><span className="text-ink mb-1 block text-[13px]">Assigned To</span><select className="border-line w-full rounded-lg border px-3 py-2 text-xs"><option>-- Unassigned --</option>{Object.values(STAFF).map((n) => <option key={n}>{n}</option>)}</select></label>
            <label className="block"><span className="text-ink mb-1 block text-[13px]">Location/Branch *</span><input className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
            <label className="block"><span className="text-ink mb-1 block text-[13px]">Warranty Expiry</span><input type="date" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
          </div>
          <label className="block"><span className="text-ink mb-1 block text-[13px]">Notes</span><textarea rows={2} className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowRegister(false)}>Cancel</Button>
            <Button variant="default" size="sm" className="font-bold">Register Asset</Button>
          </div>
        </div>
      </div>
      </div>
      )}

      {/* Asset Details — overlay modal (real: centered white modal + X) */}
      {selected && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setSelected(null)}>
      <div className="flex max-h-[90vh] w-125 max-w-full flex-col overflow-hidden rounded-xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Package className="size-4.5" /></span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-bold">Asset Details: {selected.assetId}</h3>
            <p className="truncate text-xs text-white/75">{selected.name}</p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setSelected(null)}><X className="size-4.5" /></button>
        </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-6">
          <div className="bg-surface grid grid-cols-2 gap-3 rounded-lg p-4 text-xs">
            <div><p className="text-muted text-[11px]">Item Name</p><p className="text-ink font-medium">{selected.name}</p></div>
            <div><p className="text-muted text-[11px]">Category</p><p className="text-ink font-medium">{selected.category}</p></div>
            <div><p className="text-muted text-[11px]">Serial Number</p><p className="text-ink font-medium">{selected.serialNumber || '-'}</p></div>
            <div><p className="text-muted text-[11px]">Location</p><p className="text-ink font-medium">{selected.location}</p></div>
            <div><p className="text-muted text-[11px]">Purchase Date &amp; Value</p><p className="text-ink font-medium">{fmtDate(selected.purchaseDate)} ({inr(selected.purchaseValue)})</p></div>
            <div><p className="text-muted text-[11px]">Warranty Expiry</p><p className="text-ink font-medium">{selected.warrantyExpiry ? fmtDate(selected.warrantyExpiry) : '-'}</p></div>
          </div>
          <div className="mt-4">
            <h4 className="text-ink text-sm font-bold">Current Status</h4>
            <div className="mt-2 flex gap-4">
              <div><p className="text-muted text-[11px]">Condition</p><Badge className={cn('mt-0.5', COND_CLS[selected.condition])}>{selected.condition}</Badge></div>
              <div><p className="text-muted text-[11px]">Assigned To</p><p className="text-ink text-sm font-medium">{selected.assignedName || 'Unassigned'}</p></div>
            </div>
          </div>
          <div className="mt-4">
            <h4 className="text-ink text-sm font-bold">Asset History</h4>
            <div className="border-line mt-2 max-h-38 overflow-y-auto rounded-lg border p-3">
              <div className="text-xs"><span className="text-muted block text-[11px]">{new Date(selected.purchaseDate).toLocaleString('en-IN')}</span><strong className="text-ink">Registered:</strong> <span className="text-muted">Asset added to the institute register.</span></div>
            </div>
          </div>
          </div>
      </div>
      </div>
      )}

      {/* Transfer Asset — overlay modal (real: centered white modal + X) */}
      {transferTarget && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setTransferTarget(null)}>
      <div className="flex w-100 max-w-full flex-col overflow-hidden rounded-xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Briefcase className="size-4.5" /></span>
          <div className="flex-1">
            <h3 className="text-base font-bold">Transfer Asset</h3>
            <p className="text-xs text-white/75">Reassign custodianship of an institute asset.</p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setTransferTarget(null)}><X className="size-4.5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
        <div className="bg-surface rounded-lg p-3 text-[13px]"><strong className="text-ink">Asset:</strong> {transferTarget.name} ({transferTarget.assetId})<br /><strong className="text-ink">Current Custodian:</strong> {transferTarget.assignedName || 'Unassigned'}</div>
        <label className="mt-3 block"><span className="text-ink mb-1 block text-[13px]">New Custodian *</span><select className="border-line w-full rounded border px-3 py-2 text-xs"><option value="">Select Employee...</option>{Object.entries(STAFF).filter(([id]) => id !== transferTarget.assignedToId).map(([id, n]) => <option key={id}>{n}</option>)}</select></label>
        <label className="mt-3 block"><span className="text-ink mb-1 block text-[13px]">Transfer Note / Reason</span><textarea rows={2} className="border-line w-full rounded border px-3 py-2 text-xs" /></label>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setTransferTarget(null)}>Cancel</Button>
          <Button variant="default" size="sm" className="font-bold">Transfer Asset</Button>
        </div>
        </div>
      </div>
      </div>
      )}
    </div>
  );
}
