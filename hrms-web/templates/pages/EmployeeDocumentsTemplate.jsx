import * as React from 'react';
import { AlertTriangle, Clock, Download, Eye, FileText, Folder, HardDrive, Layers, Trash2, Upload, X } from 'lucide-react';
import { AvatarTemplate } from '../components/PageHeaderTemplate';
import { HeaderTemplate } from '../layout/HeaderTemplate';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';
import { documents } from '../data/hrmsFixtures';

/**
 * EmployeeDocumentsTemplate — content mirror of the REAL 'Employee Documents' screen
 * (EmployeeDocuments.jsx): 4 KPI cards (Total Documents / Expiring Soon
 * (<30d) / Categories / Storage Used) → expiry alert banner → search +
 * employee filter + bulk actions + Upload Document → category pills
 * (All + the 11 real DOC_CATEGORIES with counts) → documents table
 * (Document w/ access level, Employee, Category, Uploaded, Expiry Status
 * Valid/Exp in Nd/Expired/(Lifetime), Size KB, view/download/delete actions)
 * → Upload Document modal (drop zone, Employee*, Category*, Document Name*,
 * Expiry Date (Optional), Access Level) → preview modal (Uploaded On, Expiry
 * Date, Access Level, Storage Path). UI only.
 */

const DOC_CATEGORIES = ['Resume', 'Identity', 'Offer Letter', 'Appointment Letter', 'Experience Letter', 'Relieving Letter', 'Salary Documents', 'Certificates', 'Agreements', 'KYC', 'General'];

const STAFF = [
  { employeeId: 'AMB-001', name: 'Habiba' },
  { employeeId: 'AMB-002', name: 'AL Hannan' },
  { employeeId: 'AMB-003', name: 'Safa Mahveen' },
  { employeeId: 'AMB-004', name: 'SYID' },
  { employeeId: 'AMB-005', name: 'Sabita' },
];

// Fixture rows shaped like the real hrms_documents listener docs.
const DOCS = [
  ...documents.map((d) => ({ ...d, access: 'HR + Employee', expiryDate: null, storagePath: `hrms_documents/${d.employeeId}/${d.name}` })),
  { id: 'DOC-07', employeeId: 'AMB-002', employeeName: 'AL Hannan', name: 'Passport_ALHannan.pdf', category: 'KYC', size: '740 KB', uploadedOn: '2026-03-01', verified: true, access: 'HR Only', expiryDate: '2031-06-15', storagePath: 'hrms_documents/AMB-002/Passport_ALHannan.pdf' },
  { id: 'DOC-08', employeeId: 'AMB-004', employeeName: 'SYID', name: 'Overseas_Placement_Agreement.pdf', category: 'Agreements', size: '412 KB', uploadedOn: '2026-02-12', verified: true, access: 'Confidential', expiryDate: '2026-10-20', storagePath: 'hrms_documents/AMB-004/Overseas_Placement_Agreement.pdf' },
];

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const daysUntil = (d) => (d ? Math.ceil((new Date(d) - new Date()) / 86400000) : null);

const catBreakdown = DOCS.reduce((acc, d) => { acc[d.category] = (acc[d.category] || 0) + 1; return acc; }, {});
const expiringDocs = DOCS.filter((d) => { const t = daysUntil(d.expiryDate); return t !== null && t > 0 && t <= 30; });
const storageMb = (DOCS.reduce((s, d) => s + parseFloat(d.size), 0) / 1024).toFixed(1);

export function EmployeeDocumentsTemplate() {
  const [catFilter, setCatFilter] = React.useState('All');
  const [empFilter, setEmpFilter] = React.useState('All');
  // Real module: bulk buttons appear only with a selection, and both modals
  // open from their triggers (Upload Document button / row eye icon).
  const [selectedDocs, setSelectedDocs] = React.useState([]);
  const [showUploadModal, setShowUploadModal] = React.useState(false);
  const [previewDoc, setPreviewDoc] = React.useState(null);

  const filtered = DOCS
    .filter((d) => (catFilter === 'All' ? true : d.category === catFilter))
    .filter((d) => (empFilter === 'All' ? true : d.employeeId === empFilter));

  return (
    <div className="flex flex-col gap-5">
      <HeaderTemplate title="Employee Documents" description="Central document vault — upload, categorize and track expiry for every employee file" />

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="bg-card border-line flex items-center gap-4 rounded-xl border p-4 shadow-sm">
          <span className="bg-blue-100 text-blue-700 flex size-11 items-center justify-center rounded-lg"><Folder className="size-5" /></span>
          <div>
            <p className="text-muted text-[13px]">Total Documents</p>
            <p className="text-ink text-xl font-bold">{DOCS.length}</p>
          </div>
        </div>
        <div className="bg-card border-line flex items-center gap-4 rounded-xl border p-4 shadow-sm">
          <span className="bg-red-100 text-red-600 flex size-11 items-center justify-center rounded-lg"><Clock className="size-5" /></span>
          <div>
            <p className="text-muted text-[13px]">Expiring Soon (&lt;30d)</p>
            <p className="text-ink text-xl font-bold">{expiringDocs.length}</p>
          </div>
        </div>
        <div className="bg-card border-line flex items-center gap-4 rounded-xl border p-4 shadow-sm">
          <span className="bg-emerald-100 text-emerald-600 flex size-11 items-center justify-center rounded-lg"><Layers className="size-5" /></span>
          <div>
            <p className="text-muted text-[13px]">Categories</p>
            <p className="text-ink text-xl font-bold">{Object.keys(catBreakdown).length}</p>
          </div>
        </div>
        <div className="bg-card border-line flex items-center gap-4 rounded-xl border p-4 shadow-sm">
          <span className="bg-slate-100 text-slate-600 flex size-11 items-center justify-center rounded-lg"><HardDrive className="size-5" /></span>
          <div>
            <p className="text-muted text-[13px]">Storage Used</p>
            <p className="text-ink text-xl font-bold">{storageMb} MB</p>
          </div>
        </div>
      </div>

      {/* Expiry alert banner */}
      {expiringDocs.length > 0 && (
        <div className="border-amber-300 bg-amber-50 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5">
          <p className="text-amber-800 flex items-center gap-2 text-[13px]"><AlertTriangle className="size-4" /> <strong>Action Required:</strong> {expiringDocs.length} document(s) expiring within 30 days.</p>
          <Button variant="outline" size="sm" className="border-amber-500 text-amber-700">View Expiring</Button>
        </div>
      )}

      {/* Vault card: toolbar + pills + table */}
      <div className="bg-card border-line rounded-xl border p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-72 flex-1 gap-2.5">
            <input placeholder="Search documents by name or category..." className="border-line flex-1 rounded-lg border px-3 py-2 text-xs" />
            <select className="border-line rounded-lg border px-3 py-2 text-xs" value={empFilter} onChange={(e) => setEmpFilter(e.target.value)}>
              <option value="All">All Employees</option>
              {STAFF.map((e) => <option key={e.employeeId} value={e.employeeId}>{e.name} ({e.employeeId})</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            {selectedDocs.length > 0 && (
              <>
                <Button variant="outline" size="sm"><Download className="size-3.5" /> Download ({selectedDocs.length})</Button>
                <Button variant="outline" size="sm" className="bg-red-50 text-red-600"><Trash2 className="size-3.5" /> Delete ({selectedDocs.length})</Button>
              </>
            )}
            <Button variant="default" size="sm" className="font-bold" onClick={() => setShowUploadModal(true)}><Upload /> Upload Document</Button>
          </div>
        </div>

        {/* Category pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {['All', ...DOC_CATEGORIES].map((c) => (
            <button key={c} type="button" onClick={() => setCatFilter(c)} className={cn('rounded-full border px-3 py-1 text-[11px] font-bold transition-colors', catFilter === c ? 'border-primary bg-primary/5 text-primary' : 'border-line text-muted hover:border-primary/30')}>
              {c} {c !== 'All' && catBreakdown[c] ? `(${catBreakdown[c]})` : ''}
            </button>
          ))}
        </div>

        {/* Documents table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-190 text-xs">
            <thead>
              <tr className="bg-surface text-muted text-left text-[10px] font-bold tracking-wide uppercase">
                <th className="px-3 py-2.5"><input type="checkbox" readOnly /></th>
                <th className="px-3 py-2.5">Document</th>
                <th className="px-3 py-2.5">Employee</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Uploaded</th>
                <th className="px-3 py-2.5">Expiry Status</th>
                <th className="px-3 py-2.5">Size</th>
                <th className="px-3 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => {
                const dts = daysUntil(d.expiryDate);
                const isExpiring = dts !== null && dts > 0 && dts <= 30;
                const isExpired = dts !== null && dts <= 0;
                return (
                  <tr key={d.id} className="border-line border-t hover:bg-surface/50">
                    <td className="px-3 py-2.5"><input type="checkbox" checked={selectedDocs.includes(d.id)} onChange={() => setSelectedDocs((prev) => (prev.includes(d.id) ? prev.filter((x) => x !== d.id) : [...prev, d.id]))} /></td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="bg-surface text-muted flex size-8 items-center justify-center rounded">📄</span>
                        <div>
                          <p className="text-ink font-medium">{d.name}</p>
                          <p className="text-muted text-[11px]">{d.access}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <AvatarTemplate name={d.employeeName} size="sm" />
                        <div>
                          <p className="text-ink text-[13px]">{d.employeeName}</p>
                          <p className="text-muted text-[11px]">{d.employeeId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5"><span className="bg-primary/10 text-primary rounded px-2 py-0.5 text-[10px] font-bold">{d.category}</span></td>
                    <td className="px-3 py-2.5">{fmtDate(d.uploadedOn)}</td>
                    <td className="px-3 py-2.5">
                      {d.expiryDate ? (
                        <Badge className={isExpired ? 'bg-red-100 text-red-600' : isExpiring ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-600'}>
                          {isExpired ? 'Expired' : isExpiring ? `Exp in ${dts}d` : 'Valid'} ({fmtDate(d.expiryDate)})
                        </Badge>
                      ) : (
                        <span className="text-muted text-[12px]">Lifetime</span>
                      )}
                    </td>
                    <td className="text-muted px-3 py-2.5">{d.size}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex gap-1.5">
                        <Button variant="outline" size="sm" className="text-primary h-7 px-2" title="View Document" onClick={() => setPreviewDoc(d)}><Eye className="size-3.5" /></Button>
                        <Button variant="outline" size="sm" className="h-7 px-2" title="Download Document"><Download className="size-3.5" /></Button>
                        <Button variant="outline" size="sm" className="h-7 bg-red-50 px-2 text-red-600" title="Delete Document"><Trash2 className="size-3.5" /></Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="text-muted py-10 text-center text-xs">No documents found matching criteria.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload Document — overlay modal, opens from the toolbar button (real: drop zone, Employee + Category, Document Name, Expiry + Access) */}
      {showUploadModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setShowUploadModal(false)}>
      <div className="bg-card border-line flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><Upload className="size-4.5" /></span>
          <div className="flex-1">
            <h3 className="text-base font-bold">Upload Document</h3>
            <p className="text-xs text-white/75">Add a file to the employee document vault.</p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setShowUploadModal(false)}><X className="size-4.5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
        <div className="border-line bg-surface/60 cursor-pointer rounded-xl border-2 border-dashed px-4 py-8 text-center">
          <span className="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-full"><Upload className="size-5" /></span>
          <p className="text-ink mt-3 text-[13px] font-medium">Click to upload or drag and drop</p>
          <p className="text-muted mt-0.5 text-xs">PDF, DOCX, JPG, PNG (Max. 10MB)</p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <label className="block"><span className="text-ink mb-1.5 block text-xs font-medium">Employee *</span><select className="border-line w-full rounded-lg border px-3 py-2 text-xs"><option disabled>Select Employee</option>{STAFF.map((e) => <option key={e.employeeId}>{e.name}</option>)}</select></label>
          <label className="block"><span className="text-ink mb-1.5 block text-xs font-medium">Category *</span><select className="border-line w-full rounded-lg border px-3 py-2 text-xs">{DOC_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        </div>
        <label className="mt-4 block"><span className="text-ink mb-1.5 block text-xs font-medium">Document Name *</span><input placeholder="e.g. B.Tech Degree Certificate" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <label className="block"><span className="text-ink mb-1.5 block text-xs font-medium">Expiry Date (Optional)</span><input type="date" className="border-line w-full rounded-lg border px-3 py-2 text-xs" /></label>
          <label className="block"><span className="text-ink mb-1.5 block text-xs font-medium">Access Level</span><select className="border-line w-full rounded-lg border px-3 py-2 text-xs">{['HR + Employee', 'HR Only', 'Confidential'].map((a) => <option key={a}>{a}</option>)}</select></label>
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="outline" size="sm" onClick={() => setShowUploadModal(false)}>Cancel</Button>
          <Button variant="default" size="sm">Save Document</Button>
        </div>
        </div>
      </div>
      </div>
      )}

      {/* Document preview — overlay modal, opens from a row's eye icon (real: Uploaded On / Expiry Date / Access Level / Storage Path) */}
      {previewDoc && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setPreviewDoc(null)}>
      <div className="bg-card border-line flex w-full max-w-xl flex-col overflow-hidden rounded-xl border shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="ds-gradient flex shrink-0 items-center gap-3 rounded-t-xl p-5 text-white">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15"><FileText className="size-4.5" /></span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-bold">{previewDoc.name}</h3>
            <p className="mt-0.5 flex gap-2 text-xs text-white/75"><span>{previewDoc.employeeId}</span><span>•</span><span>{previewDoc.category}</span><span>•</span><span>{previewDoc.size}</span></p>
          </div>
          <button type="button" aria-label="Close" className="text-white/70 transition-colors hover:text-white" onClick={() => setPreviewDoc(null)}><X className="size-4.5" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-6">
        <div className="bg-surface grid grid-cols-2 gap-3 rounded-lg p-4 text-[13px]">
          <div><p className="text-muted mb-1">Uploaded On</p><p className="text-ink font-medium">{fmtDate(previewDoc.uploadedOn)}</p></div>
          <div><p className="text-muted mb-1">Expiry Date</p><p className="text-ink font-medium">{previewDoc.expiryDate ? fmtDate(previewDoc.expiryDate) : '—'}</p></div>
          <div><p className="text-muted mb-1">Access Level</p><p className="text-ink font-medium">{previewDoc.access}</p></div>
          <div><p className="text-muted mb-1">Storage Path</p><p className="text-ink truncate font-medium">{previewDoc.storagePath}</p></div>
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="outline" size="sm" onClick={() => setPreviewDoc(null)}>Close</Button>
          <Button variant="default" size="sm"><Download className="size-3.5" /> Download File</Button>
        </div>
        </div>
      </div>
      </div>
      )}
    </div>
  );
}
