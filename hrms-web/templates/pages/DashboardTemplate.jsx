import * as React from 'react';
import { CalendarCheck, TrendingUp, UserPlus, Users, Wallet } from 'lucide-react';
import { CardTemplate, StatCardTemplate } from '../components/CardTemplate';
import { TableTemplate } from '../components/TableTemplate';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

/** Static sample rows — UI demonstration only, no data binding. */
const attendanceRows = [
  { id: 1, employee: 'Habiba Khan', id2: 'AMB-002', status: 'Working', statusVariant: 'accent', checkin: '08:07 AM', duration: '8h 53m' },
  { id: 2, employee: 'AL Hannan', id2: 'AMB-003', status: 'Left', statusVariant: 'secondary', checkin: '08:46 AM', duration: '9h 44m' },
  { id: 3, employee: 'Sarah Thomas', id2: 'AMB-004', status: 'Late', statusVariant: 'destructive', checkin: '10:12 AM', duration: '7h 18m' },
  { id: 4, employee: 'Mohan Das', id2: 'AMB-005', status: 'Working', statusVariant: 'accent', checkin: '11:00 AM', duration: '6h 20m' },
];

/** DashboardTemplate — KPI row + attendance table + quick actions. UI only. */
export function DashboardTemplate() {
  return (
    <div className="flex flex-col gap-6">
      {/* KPI row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCardTemplate label="Total Employees" value="248" delta="+12 this month" deltaTone="up" icon={<Users />} />
        <StatCardTemplate label="Present Today" value="214" delta="86% attendance" deltaTone="up" icon={<CalendarCheck />} />
        <StatCardTemplate label="Open Positions" value="9" delta="3 added this week" icon={<TrendingUp />} />
        <StatCardTemplate label="Monthly Payroll" value="₹18.4L" delta="+2.1% vs last month" deltaTone="down" icon={<Wallet />} />
      </div>

      {/* Quick actions */}
      <CardTemplate
        title="Quick actions"
        description="Common tasks, one click away"
      >
        <div className="flex flex-wrap gap-3">
          <Button variant="gradient">
            <UserPlus /> Add Employee
          </Button>
          <Button variant="outline">Run Payroll</Button>
          <Button variant="outline">Post a Job</Button>
          <Button variant="outline">Generate Report</Button>
        </div>
      </CardTemplate>

      {/* Attendance overview */}
      <TableTemplate
        title="Today's Attendance"
        description="Live snapshot of check-ins"
        searchPlaceholder="Search employees…"
        actions={
          <Button variant="outline" size="sm">
            View full report
          </Button>
        }
        columns={[
          { key: 'employee', header: 'Employee', className: 'font-medium text-ink' },
          { key: 'id2', header: 'Employee ID', className: 'text-muted' },
          { key: 'status', header: 'Status', badge: true },
          { key: 'checkin', header: 'Check-in' },
          { key: 'duration', header: 'Duration' },
        ]}
        rows={attendanceRows}
      />
    </div>
  );
}
