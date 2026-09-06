import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

import DirectoryPage from '../components/directory/DirectoryPage';
import EmployeeCard from '../components/directory/EmployeeCard';
import DirectoryFilters from '../components/directory/DirectoryFilters';
import PayrollTable from '../components/payroll/PayrollTable';
import PayslipPrint from '../components/payroll/PayslipPrint';
import KanbanBoard from '../components/recruitment/KanbanBoard';
import CandidateCard from '../components/recruitment/CandidateCard';
import KycChecklist from '../components/lifecycle/KycChecklist';
import ExitChecklist from '../components/lifecycle/ExitChecklist';
import EmployeeDatabase from '../components/employee/EmployeeDatabase';
import EmployeeProfile from '../components/employee/EmployeeProfile';
import OrgChart from '../components/organization/OrgChart';
import AttendanceManagement from '../components/attendance/AttendanceManagement';
import HrmsIcon from '../components/common/HrmsIcon';

import {
  initialEmployees,
  initialPayrollRecords,
  initialCandidates,
} from '../mockData';
import '../HrmsPortal.css';

/* ────────────────────────────────────────────────────────────
   Small gallery chrome (separate namespace so it never clashes
   with the HRMS component styles it is showcasing).
   ──────────────────────────────────────────────────────────── */
const DEMO_CSS = `
  html { scroll-behavior: smooth; }
  .dc-root { background: #eef2f7; min-height: 100vh; color: #0f172a;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }

  /* ── Left sidebar (mirrors .hrms-sidebar look) ── */
  .dc-layout { display: flex; align-items: flex-start; }
  .dc-sidebar { position: fixed; top: 0; left: 0; bottom: 0; width: 260px;
    background: #0f172a; color: #f8fafc; border-right: 1px solid #1e293b;
    display: flex; flex-direction: column; overflow-y: auto; z-index: 30; }
  .dc-brand { padding: 24px 20px; display: flex; align-items: center; gap: 12px;
    border-bottom: 1px solid #1e293b; flex-shrink: 0; }
  .dc-logo-box { width: 38px; height: 38px; background: linear-gradient(135deg, #2563eb, #1d4ed8);
    color: #ffffff; font-weight: 800; display: flex; align-items: center; justify-content: center;
    border-radius: 8px; font-size: 14px; letter-spacing: -0.5px; flex-shrink: 0; }
  .dc-brand-title { font-size: 15px; font-weight: 700; margin: 0; color: #ffffff; }
  .dc-brand-badge { font-size: 10px; background: rgba(37, 99, 235, 0.2); color: #93c5fd;
    padding: 2px 6px; border-radius: 4px; text-transform: uppercase; font-weight: 600; }
  .dc-side-nav { padding: 16px 12px; display: flex; flex-direction: column; gap: 4px; flex: 1; }
  .dc-side-label { color: #64748b; font-size: 10px; font-weight: 800; letter-spacing: 1px;
    text-transform: uppercase; padding: 2px 14px 6px; }
  .dc-side-item { display: flex; align-items: center; gap: 12px; padding: 9px 14px;
    color: #94a3b8; font-size: 13px; font-weight: 500; border-radius: 6px; text-decoration: none;
    transition: all 0.15s ease; }
  .dc-side-item:hover { background: rgba(255, 255, 255, 0.05); color: #ffffff; }
  .dc-side-item.active { background: #2563eb; color: #ffffff; font-weight: 600; }
  .dc-side-icon { display: flex; flex-shrink: 0; }
  .dc-side-text { display: flex; flex-direction: column; min-width: 0; }
  .dc-side-file { font-size: 9.5px; font-weight: 800; letter-spacing: 0.6px;
    text-transform: uppercase; opacity: 0.65; }
  .dc-side-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dc-side-foot { padding: 16px 20px; border-top: 1px solid #1e293b; font-size: 11px;
    color: #64748b; display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
  .dc-side-dot { width: 8px; height: 8px; background: #16a34a; border-radius: 50%; }

  /* ── Main content column ── */
  .dc-content { flex: 1; margin-left: 260px; min-width: 0; }
  .dc-content-head { background: #0f172a; color: #ffffff; padding: 22px 32px 20px;
    border-bottom: 1px solid #1e293b; }
  .dc-content-head h1 { margin: 0 0 6px; font-size: 21px; letter-spacing: -0.3px; }
  .dc-content-head h1 .dc-accent { color: #38bdf8; }
  .dc-content-head p { margin: 0; color: #94a3b8; font-size: 13px; max-width: 720px; }
  .dc-content-head code { background: #1e293b; color: #93c5fd; padding: 1px 6px;
    border-radius: 4px; font-size: 11.5px; }

  .dc-main { max-width: 1280px; margin: 0 auto; padding: 24px 32px; display: flex;
    flex-direction: column; gap: 20px; }
  .dc-section { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;
    overflow: hidden; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06); scroll-margin-top: 24px; }
  .dc-section-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
    padding: 13px 20px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }
  .dc-file-chip { font-size: 10.5px; font-weight: 800; letter-spacing: 0.6px; color: #0369a1;
    background: #e0f2fe; border: 1px solid #bae6fd; padding: 3px 8px; border-radius: 4px; }
  .dc-mod-chip { font-size: 10.5px; font-weight: 700; letter-spacing: 0.4px; color: #475569;
    background: #f1f5f9; border: 1px solid #cbd5e1; padding: 3px 8px; border-radius: 4px;
    text-transform: uppercase; }
  .dc-section-title { margin: 0; font-size: 15px; font-weight: 700; color: #0f172a; }
  .dc-section-blurb { margin: 0; padding: 10px 20px 0; font-size: 12.5px; color: #64748b; }
  .dc-section-body { padding: 20px; }
  .dc-section-body.narrow { max-width: 380px; }
  .dc-scroll { overflow-x: auto; }
  .dc-open-btn { background: #0284c7; color: #ffffff; border: none; padding: 10px 18px;
    border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer; font-family: inherit;
    display: inline-flex; align-items: center; gap: 6px; }
  .dc-open-btn:hover { background: #0369a1; }
  .dc-footer { max-width: 1280px; margin: 28px auto 0; padding: 0 32px; color: #64748b;
    font-size: 12px; line-height: 1.7; }
  .dc-footer code { background: #f1f5f9; padding: 1px 6px; border-radius: 4px;
    border: 1px solid #e2e8f0; font-size: 11.5px; }

  @media (max-width: 900px) {
    .dc-layout { flex-direction: column; align-items: stretch; }
    .dc-sidebar { position: static; width: auto; border-right: none;
      border-bottom: 1px solid #1e293b; }
    .dc-side-nav { flex-direction: row; flex-wrap: wrap; gap: 6px; }
    .dc-side-item { width: auto; }
    .dc-content { margin-left: 0; width: 100%; }
    .dc-main { padding: 16px; }
  }
`;

const MODULE_ICONS = {
  Directory: 'users',
  Payroll: 'banknote',
  Recruitment: 'briefcase',
  Lifecycle: 'lifecycle',
  Employee: 'user',
  Organization: 'sitemap',
  Attendance: 'clock',
};

const FILES = [
  {
    file: 1,
    module: 'Directory',
    nav: 'DirectoryPage',
    title: 'DirectoryPage — Search + Filters + Employee Grid',
    blurb:
      'Search bar, department filter pills and the employee card grid. Renders Files 2 & 3 internally (fallback: mockData.initialEmployees).',
    body: 'wide',
    render: () => <DirectoryPage />,
  },
  {
    file: 2,
    module: 'Directory',
    nav: 'EmployeeCard',
    title: 'EmployeeCard — single employee card',
    blurb:
      'Avatar (or initials fallback), name, role, department pill and Active / On-Notice status.',
    body: 'narrow',
    render: () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <EmployeeCard employee={initialEmployees[0]} />
        <EmployeeCard employee={initialEmployees[3]} />
      </div>
    ),
  },
  {
    file: 3,
    module: 'Directory',
    nav: 'DirectoryFilters',
    title: 'DirectoryFilters — department pill row',
    blurb: 'Click a pill — the active department is highlighted.',
    body: 'narrow',
    render: () => <FiltersDemo />,
  },
  {
    file: 4,
    module: 'Payroll',
    nav: 'PayrollTable',
    title: 'PayrollTable — editable monthly salary sheet',
    blurb:
      'Editable LOP / Bonus / Deduction cells with live Net Pay. Click “Payslip” to open File 5 from the table.',
    body: 'wide',
    render: () => (
      <div className="dc-scroll">
        <PayrollTable />
      </div>
    ),
  },
  {
    file: 5,
    module: 'Payroll',
    nav: 'PayslipPrint',
    title: 'PayslipPrint — A4 printable payslip modal',
    blurb:
      'A real A4-sized salary slip modal. The “Print Payslip (A4)” button prints only the payslip sheet.',
    body: 'wide',
    render: () => <PayslipDemo />,
  },
  {
    file: 6,
    module: 'Recruitment',
    nav: 'KanbanBoard',
    title: 'KanbanBoard — 4-column hiring pipeline',
    blurb:
      'Applied / Shortlisted / Interview / Offered columns. Move a candidate by changing their stage dropdown.',
    body: 'wide',
    render: () => <KanbanDemo />,
  },
  {
    file: 7,
    module: 'Recruitment',
    nav: 'CandidateCard',
    title: 'CandidateCard — single candidate card',
    blurb:
      'Name, source badge, position, experience, expected salary (₹), stage dropdown and WhatsApp launcher.',
    body: 'narrow',
    render: () => <CandidateDemo />,
  },
  {
    file: 8,
    module: 'Lifecycle',
    nav: 'KycChecklist',
    title: 'KycChecklist — onboarding document verification',
    blurb:
      'Check a row to verify, or click the status badge to cycle Verified → Pending → Missing.',
    body: 'narrow',
    render: () => <KycChecklist employeeName={initialEmployees[1].name} />,
  },
  {
    file: 9,
    module: 'Lifecycle',
    nav: 'ExitChecklist',
    title: 'ExitChecklist — 60-day notice tracker + clearance',
    blurb:
      'Progress bar across the mandatory 2-month notice, 4-department clearance rows and the FnF badge.',
    body: 'narrow',
    render: () => <ExitChecklist employee={initialEmployees[3]} />,
  },
  {
    file: 10,
    module: 'Employee',
    nav: 'EmployeeDatabase',
    title: 'EmployeeDatabase — central employee database',
    blurb:
      'Live summary counts, search, status filter pills and the full database table. Click any row to open the profile modal (File 11).',
    body: 'wide',
    render: () => <EmpDbDemo />,
  },
  {
    file: 11,
    module: 'Employee',
    nav: 'EmployeeProfile',
    title: 'EmployeeProfile — full employee profile modal',
    blurb:
      'Personal & contact, job & organization, salary & bank, documents — plus the clickable lifecycle stepper (File 12).',
    body: 'wide',
    render: () => <ProfileDemo />,
  },
  {
    file: 12,
    module: 'Organization',
    nav: 'OrgChart',
    title: 'OrgChart — centered top-down reporting hierarchy',
    blurb:
      'CEO → Department Head → Manager → Employees, rendered as a centered vertical pyramid with elbow connectors. Collapse or expand any branch via the node chevron; Expand/Collapse All in the toolbar.',
    body: 'wide',
    render: () => <OrgChart />,
  },
  {
    file: 13,
    module: 'Attendance',
    nav: 'AttendanceManagement',
    title: 'AttendanceManagement — punches, shifts & corrections',
    blurb:
      "Today's register with editable check-in/out and live worked-hours math, exception flags (late, early departure, missing punch), the corrections queue, biometric device health and shift rules.",
    body: 'wide',
    render: () => <AttendanceManagement />,
  },
];

/* Small stateful wrappers only where the component itself is purely presentational. */
function FiltersDemo() {
  const [activeFilter, setActiveFilter] = useState('All');
  return (
    <DirectoryFilters
      activeFilter={activeFilter}
      onFilterChange={setActiveFilter}
    />
  );
}

function PayslipDemo() {
  const [open, setOpen] = useState(false);
  const record =
    initialPayrollRecords.find((r) => r.status === 'Approved') ||
    initialPayrollRecords[0];
  const payslipData = { ...record };

  return (
    <div>
      <button type="button" className="dc-open-btn" onClick={() => setOpen(true)}>
        <HrmsIcon name="fileText" size={14} /> Open Payslip Preview (File 5)
      </button>
      {open && (
        <PayslipPrint payslipData={payslipData} onClose={() => setOpen(false)} />
      )}
    </div>
  );
}

function KanbanDemo() {
  const [candidates, setCandidates] = useState(initialCandidates);
  const handleStageChange = (id, newStage) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: newStage } : c)),
    );
  };
  return <KanbanBoard candidates={candidates} onStageChange={handleStageChange} />;
}

function CandidateDemo() {
  const [candidate, setCandidate] = useState(initialCandidates[0]);
  return (
    <CandidateCard
      candidate={candidate}
      onStageChange={(id, stage) => setCandidate((c) => ({ ...c, status: stage }))}
    />
  );
}

function EmpDbDemo() {
  const [employees, setEmployees] = useState(initialEmployees);
  return <EmployeeDatabase employees={employees} setEmployees={setEmployees} />;
}

function ProfileDemo() {
  const [open, setOpen] = useState(false);
  const [emp, setEmp] = useState(
    initialEmployees[4] || initialEmployees[0], // Nimra — on Probation
  );
  return (
    <div>
      <button type="button" className="dc-open-btn" onClick={() => setOpen(true)}>
        <HrmsIcon name="user" size={14} /> Open Employee Profile (File 11)
      </button>
      {open && (
        <EmployeeProfile
          employee={emp}
          onClose={() => setOpen(false)}
          onStageChange={(id, updates) => setEmp((e) => ({ ...e, ...updates }))}
        />
      )}
    </div>
  );
}

function DemoApp() {
  const [activeFile, setActiveFile] = useState(FILES[0].file);

  /* Scroll-spy: highlight the sidebar item of the section currently in view. */
  useEffect(() => {
    const onScroll = () => {
      let current = FILES[0].file;
      for (const f of FILES) {
        const el = document.getElementById(`file-${f.file}`);
        if (el && el.getBoundingClientRect().top <= 120) current = f.file;
      }
      setActiveFile(current);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="dc-root">
      <style>{DEMO_CSS}</style>

      <div className="dc-layout">
        {/* ── Sidebar Navigation (File 1–11, like the portal's Modules) ── */}
        <aside className="dc-sidebar">
          <div className="dc-brand">
            <div className="dc-logo-box">AM</div>
            <div>
              <h2 className="dc-brand-title">Component Gallery</h2>
              <span className="dc-brand-badge">Files 1–13</span>
            </div>
          </div>

          <nav className="dc-side-nav">
            <div className="dc-side-label">Components</div>
            {FILES.map((f) => (
              <a
                key={f.file}
                href={`#file-${f.file}`}
                className={`dc-side-item ${activeFile === f.file ? 'active' : ''}`}
                onClick={() => setActiveFile(f.file)}
              >
                <span className="dc-side-icon">
                  <HrmsIcon name={MODULE_ICONS[f.module]} size={16} />
                </span>
                <span className="dc-side-text">
                  <span className="dc-side-file">
                    File {f.file} · {f.module}
                  </span>
                  <span className="dc-side-name">{f.nav}</span>
                </span>
              </a>
            ))}
          </nav>

          <div className="dc-side-foot">
            <div className="dc-side-dot" />
            <span>13 components · mock data</span>
          </div>
        </aside>

        {/* ── Content column ── */}
        <div className="dc-content">
          <header className="dc-content-head">
            <h1>
              Ambrits <span className="dc-accent">HRMS</span> — Component Gallery
            </h1>
            <p>
              Live rendering of the thirteen modular components (Files 1–13) from{' '}
              <code>web/src/modules/hrms/components</code>, using mock data.
            </p>
          </header>

          <main className="dc-main">
            {FILES.map((f) => (
              <section key={f.file} id={`file-${f.file}`} className="dc-section">
                <div className="dc-section-head">
                  <span className="dc-file-chip">FILE {f.file}</span>
                  <span className="dc-mod-chip">{f.module}</span>
                  <h2 className="dc-section-title">{f.title}</h2>
                </div>
                <p className="dc-section-blurb">{f.blurb}</p>
                <div className={`dc-section-body ${f.body === 'narrow' ? 'narrow' : ''}`}>
                  {f.render()}
                </div>
              </section>
            ))}
          </main>

          <div className="dc-footer">
            Source: <code>DirectoryPage.jsx</code> <code>EmployeeCard.jsx</code>{' '}
            <code>DirectoryFilters.jsx</code> <code>PayrollTable.jsx</code>{' '}
            <code>PayslipPrint.jsx</code> <code>KanbanBoard.jsx</code>{' '}
            <code>CandidateCard.jsx</code> <code>KycChecklist.jsx</code>{' '}
            <code>ExitChecklist.jsx</code> <code>EmployeeDatabase.jsx</code>{' '}
            <code>EmployeeProfile.jsx</code> <code>OrgChart.jsx</code>{' '}
            <code>AttendanceManagement.jsx</code> · Styles:{' '}
            <code>web/src/modules/hrms/HrmsPortal.css</code> · Data:{' '}
            <code>web/src/modules/hrms/mockData.js</code>
          </div>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<DemoApp />);
