import * as React from 'react';
import './templates.css';
import { cn } from './lib/utils';
import {
  LayoutDashboard, TrendingUp, Fingerprint, Clock, Calendar, Users, Network,
  Building, Banknote, CreditCard, Target, Briefcase, UserPlus, LogOut,
  FolderOpen, FileText, MessageCircle, Package, Layers, Settings,
} from 'lucide-react';
import { MainLayoutTemplate } from './layout/MainLayoutTemplate';
import { ExecutiveDashboardTemplate } from './pages/ExecutiveDashboardTemplate';
import { HRDashboardTemplate } from './pages/HRDashboardTemplate';
import { AttendanceTimeTemplate } from './pages/AttendanceTimeTemplate';
import { ShiftScheduleTemplate } from './pages/ShiftScheduleTemplate';
import { LeaveManagementTemplate } from './pages/LeaveManagementTemplate';
import { EmployeeManagementTemplate } from './pages/EmployeeManagementTemplate';
import { TeamManagementTemplate } from './pages/TeamManagementTemplate';
import { OrganizationTemplate } from './pages/OrganizationTemplate';
import { PayrollTemplate } from './pages/PayrollTemplate';
import { ExpenseClaimsTemplate } from './pages/ExpenseClaimsTemplate';
import { PerformanceTemplate } from './pages/PerformanceTemplate';
import { RecruitmentATSTemplate } from './pages/RecruitmentATSTemplate';
import { OnboardingTemplate } from './pages/OnboardingTemplate';
import { OffboardingTemplate } from './pages/OffboardingTemplate';
import { EmployeeDocumentsTemplate } from './pages/EmployeeDocumentsTemplate';
import { HRLettersTemplate } from './pages/HRLettersTemplate';
import { HRHelpdeskTemplate } from './pages/HRHelpdeskTemplate';
import { InstituteAssetsTemplate } from './pages/InstituteAssetsTemplate';
import { HRReportsTemplate } from './pages/HRReportsTemplate';
import { PolicyRulesSettingsTemplate } from './pages/PolicySettingsTemplate';
import { EssPortalTemplate } from './pages/EssPortalTemplate';

/**
 * NAV_SECTIONS — exact structure of HrmsAdminPortal.jsx sidebar:
 * 5 groups, all 20 real screens. Icons mapped to lucide equivalents of the
 * real HrmsIcon names.
 */
export const NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [
      { key: 'dashboard', icon: LayoutDashboard, label: 'Executive Dashboard' },
      { key: 'hrdashboard', icon: TrendingUp, label: 'HR Dashboard' },
    ],
  },
  {
    label: 'Time & Leave',
    items: [
      { key: 'attendance', icon: Fingerprint, label: 'Attendance & Time' },
      { key: 'shifts', icon: Clock, label: 'Shift & Work Schedule' },
      { key: 'leave', icon: Calendar, label: 'Leave Management' },
    ],
  },
  {
    label: 'People',
    items: [
      { key: 'employees', icon: Users, label: 'Employee Management' },
      { key: 'team', icon: Network, label: 'HR Manager / Team' },
      { key: 'organization', icon: Building, label: 'Organization' },
    ],
  },
  {
    label: 'Pay & Talent',
    items: [
      { key: 'payroll', icon: Banknote, label: 'Payroll Management' },
      { key: 'expenses', icon: CreditCard, label: 'Expense Claims' },
      { key: 'performance', icon: Target, label: 'Performance / OKRs' },
      { key: 'recruitment', icon: Briefcase, label: 'Recruitment / ATS' },
      { key: 'onboarding', icon: UserPlus, label: 'Onboarding' },
      { key: 'offboarding', icon: LogOut, label: 'Exit / Offboarding' },
    ],
  },
  {
    label: 'Documents & Ops',
    items: [
      { key: 'documents', icon: FolderOpen, label: 'Employee Documents' },
      { key: 'letters', icon: FileText, label: 'HR Letters' },
      { key: 'helpdesk', icon: MessageCircle, label: 'HR Helpdesk' },
      { key: 'assets', icon: Package, label: 'Institute Assets' },
      { key: 'reports', icon: Layers, label: 'HR Reports' },
      { key: 'settings', icon: Settings, label: 'Policy Rules & Settings' },
    ],
  },
];

const PAGES = {
  dashboard: { title: 'Executive Overview & Attendance Controls', node: <ExecutiveDashboardTemplate /> },
  hrdashboard: { title: 'HR Dashboard — Workforce Overview', node: <HRDashboardTemplate /> },
  attendance: { title: 'Attendance & Time', node: <AttendanceTimeTemplate /> },
  shifts: { title: 'Shift & Work Schedule', node: <ShiftScheduleTemplate /> },
  leave: { title: 'Leave Management', node: <LeaveManagementTemplate /> },
  employees: { title: 'Central Employee Database & Lifecycle', node: <EmployeeManagementTemplate /> },
  team: { title: 'HR Manager / Team Management', node: <TeamManagementTemplate /> },
  organization: { title: 'Organization Management', node: <OrganizationTemplate /> },
  payroll: { title: 'Payroll Management (Gross − Deductions = Net)', node: <PayrollTemplate /> },
  expenses: { title: 'Employee Expense Claims & Reimbursements', node: <ExpenseClaimsTemplate /> },
  performance: { title: 'Performance Management — Goals, KPIs & Appraisals', node: <PerformanceTemplate /> },
  recruitment: { title: 'Recruitment / ATS — Full Hiring Pipeline', node: <RecruitmentATSTemplate /> },
  onboarding: { title: 'Onboarding', node: <OnboardingTemplate /> },
  offboarding: { title: 'Employee Exit / Offboarding', node: <OffboardingTemplate /> },
  documents: { title: 'Employee Documents', node: <EmployeeDocumentsTemplate /> },
  letters: { title: 'HR Letters & Document Generation', node: <HRLettersTemplate /> },
  helpdesk: { title: 'HR Helpdesk', node: <HRHelpdeskTemplate /> },
  assets: { title: 'Institute Assets', node: <InstituteAssetsTemplate /> },
  reports: { title: 'HR Reports', node: <HRReportsTemplate /> },
  settings: { title: 'Policy Rules & Settings', node: <PolicyRulesSettingsTemplate /> },
  // The screen behind the header's "Open Employee Portal (ESS)" button —
  // rendered WITHOUT the admin layout (it has its own Faculty Portal shell).
  ess: { title: 'Employee Self-Service (ESS) — Faculty Portal', node: <EssPortalTemplate />, bare: true },
};

/**
 * TemplatePreviewApp — standalone shell for reviewing the HRMS screen
 * templates. The sidebar IS the navigation: grouped exactly like the real
 * portal (Overview / Time & Leave / People / Pay & Talent / Documents & Ops).
 * Renders inside .ds-root (token scoping); not wired into the real router.
 */
export default function TemplatePreviewApp() {
  const [activeKey, setActiveKey] = React.useState('dashboard');
  const page = PAGES[activeKey] || PAGES.dashboard;

  // HeaderTemplate's ESS button (and any in-page deep link) dispatches
  // 'template-navigate' — the preview shell's stand-in for the real router.
  React.useEffect(() => {
    const onNavigate = (e) => {
      if (e.detail?.key && PAGES[e.detail.key]) setActiveKey(e.detail.key);
    };
    window.addEventListener('template-navigate', onNavigate);
    return () => window.removeEventListener('template-navigate', onNavigate);
  }, []);

  // ESS renders bare (own Faculty Portal shell); everything else sits in the
  // admin layout exactly like the real admin portal.
  if (page.bare) {
    return <div className="ds-root min-h-dvh">{page.node}</div>;
  }

  return (
    <div className="ds-root min-h-dvh">
      <MainLayoutTemplate
        sections={NAV_SECTIONS}
        activeKey={activeKey}
        onSelect={setActiveKey}
        pageTitle={page.title}
        notificationCount={3}
      >
        {page.node}
      </MainLayoutTemplate>
    </div>
  );
}
