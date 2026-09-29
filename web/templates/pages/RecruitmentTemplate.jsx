import * as React from 'react';
import { Briefcase, FileText, Users2, UserPlus } from 'lucide-react';
import { StatCardTemplate } from '../components/CardTemplate';
import { TableTemplate } from '../components/TableTemplate';
import { FormTemplate } from '../components/FormTemplate';
import { Button } from '../components/ui/button';

const candidateRows = [
  { id: 1, name: 'Ravi Kumar', role: 'Counselor', stage: 'Screening', stageVariant: 'secondary', source: 'Careers page', applied: '22 Sep 2026' },
  { id: 2, name: 'Priya Menon', role: 'Trainer', stage: 'Interview', stageVariant: 'default', source: 'Referral', applied: '20 Sep 2026' },
  { id: 3, name: 'Imran Sheikh', role: 'Counselor', stage: 'Offer', stageVariant: 'accent', source: 'Careers page', applied: '18 Sep 2026' },
  { id: 4, name: 'Divya Nair', role: 'Trainer', stage: 'Rejected', stageVariant: 'destructive', source: 'LinkedIn', applied: '15 Sep 2026' },
];

const jobRows = [
  { id: 1, title: 'Admissions Counselor', location: 'Kochi', type: 'Full-time', status: 'Published', statusVariant: 'accent', applicants: 14 },
  { id: 2, title: 'Fitness Trainer', location: 'Calicut', type: 'Full-time', status: 'Draft', statusVariant: 'secondary', applicants: 0 },
];

/** RecruitmentTemplate — pipeline KPIs, candidates table, jobs table and an
 *  add-candidate form. UI only. */
export function RecruitmentTemplate() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCardTemplate label="Open Positions" value="9" delta="1 published today" deltaTone="up" icon={<Briefcase />} />
        <StatCardTemplate label="Active Candidates" value="37" delta="+8 this week" deltaTone="up" icon={<Users2 />} />
        <StatCardTemplate label="In Interview" value="11" icon={<FileText />} />
        <StatCardTemplate label="Offers Out" value="4" delta="2 awaiting reply" icon={<UserPlus />} />
      </div>

      <TableTemplate
        title="Candidates"
        description="Applicants across all open roles"
        searchPlaceholder="Search candidates…"
        actions={
          <Button variant="gradient" size="sm">
            <UserPlus /> Add Candidate
          </Button>
        }
        columns={[
          { key: 'name', header: 'Candidate', className: 'font-medium text-ink' },
          { key: 'role', header: 'Role' },
          { key: 'stage', header: 'Stage', badge: true },
          { key: 'source', header: 'Source', className: 'text-muted' },
          { key: 'applied', header: 'Applied' },
        ]}
        rows={candidateRows}
      />

      <TableTemplate
        title="Job Postings"
        description="Published and draft vacancies"
        searchPlaceholder="Search jobs…"
        actions={
          <Button variant="outline" size="sm">
            New Posting
          </Button>
        }
        columns={[
          { key: 'title', header: 'Job Title', className: 'font-medium text-ink' },
          { key: 'location', header: 'Location' },
          { key: 'type', header: 'Type' },
          { key: 'status', header: 'Status', badge: true },
          { key: 'applicants', header: 'Applicants' },
        ]}
        rows={jobRows}
      />

      <FormTemplate
        title="Add Candidate"
        description="Create a candidate record — UI template only"
        submitLabel="Add Candidate"
        fields={[
          { name: 'fullName', label: 'Full Name', type: 'text', placeholder: 'e.g. Ravi Kumar', required: true },
          { name: 'email', label: 'Email', type: 'email', placeholder: 'name@example.com', required: true },
          { name: 'phone', label: 'Phone', type: 'tel', placeholder: '+91 98765 43210' },
          { name: 'role', label: 'Applying For', type: 'select', options: ['Admissions Counselor', 'Fitness Trainer', 'Other'], placeholder: 'Select role' },
          { name: 'source', label: 'Source', type: 'select', options: ['Careers page', 'Referral', 'LinkedIn', 'Walk-in'], placeholder: 'Select source' },
          { name: 'notes', label: 'Notes', type: 'textarea', placeholder: 'Screening notes…', colSpan: 2 },
        ]}
      />
    </div>
  );
}
