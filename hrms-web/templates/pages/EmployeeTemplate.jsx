import * as React from 'react';
import { Clock, UserCheck, UserMinus, Users } from 'lucide-react';
import { StatCardTemplate } from '../components/CardTemplate';
import { TableTemplate } from '../components/TableTemplate';
import { FormTemplate } from '../components/FormTemplate';
import { Button } from '../components/ui/button';

const employeeRows = [
  { id: 1, name: 'Habiba Khan', empId: 'AMB-002', department: 'Training', status: 'Working', statusVariant: 'accent', joined: '12 Jan 2026' },
  { id: 2, name: 'AL Hannan', empId: 'AMB-003', department: 'Counseling', status: 'On Leave', statusVariant: 'secondary', joined: '03 Mar 2026' },
  { id: 3, name: 'Sarah Thomas', empId: 'AMB-004', department: 'Front Desk', status: 'Working', statusVariant: 'accent', joined: '27 Jun 2026' },
  { id: 4, name: 'Mohan Das', empId: 'AMB-005', department: 'Training', status: 'Resigned', statusVariant: 'destructive', joined: '15 Aug 2025' },
];

/** EmployeeTemplate — headcount KPIs, directory table and an add-employee
 *  form. UI only. */
export function EmployeeTemplate() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCardTemplate label="Total Employees" value="248" delta="+12 this month" deltaTone="up" icon={<Users />} />
        <StatCardTemplate label="Active" value="231" delta="93% of headcount" deltaTone="up" icon={<UserCheck />} />
        <StatCardTemplate label="On Leave" value="9" icon={<Clock />} />
        <StatCardTemplate label="Exits (90d)" value="8" delta="2 in notice period" deltaTone="down" icon={<UserMinus />} />
      </div>

      <TableTemplate
        title="Employee Directory"
        description="All active and archived employees"
        searchPlaceholder="Search employees…"
        actions={
          <Button variant="gradient" size="sm">
            Add Employee
          </Button>
        }
        columns={[
          { key: 'name', header: 'Name', className: 'font-medium text-ink' },
          { key: 'empId', header: 'Employee ID', className: 'text-muted' },
          { key: 'department', header: 'Department' },
          { key: 'status', header: 'Status', badge: true },
          { key: 'joined', header: 'Joined' },
        ]}
        rows={employeeRows}
      />

      <FormTemplate
        title="Employee Details"
        description="Onboard a new employee — UI template only"
        submitLabel="Save Employee"
        fields={[
          { name: 'fullName', label: 'Full Name', type: 'text', placeholder: 'e.g. Habiba Khan', required: true },
          { name: 'empId', label: 'Employee ID', type: 'text', placeholder: 'AMB-00X', required: true, hint: 'Auto-suggested next ID' },
          { name: 'email', label: 'Work Email', type: 'email', placeholder: 'name@ambrits.test', required: true },
          { name: 'phone', label: 'Phone', type: 'tel', placeholder: '+91 98765 43210' },
          { name: 'department', label: 'Department', type: 'select', options: ['Training', 'Counseling', 'Front Desk', 'Admin'], placeholder: 'Select department' },
          { name: 'designation', label: 'Designation', type: 'text', placeholder: 'e.g. Senior Trainer' },
          { name: 'joiningDate', label: 'Joining Date', type: 'date' },
          { name: 'employmentType', label: 'Employment Type', type: 'select', options: ['Full-time', 'Part-time', 'Intern'], placeholder: 'Select type' },
          { name: 'address', label: 'Address', type: 'textarea', colSpan: 2 },
        ]}
      />
    </div>
  );
}
