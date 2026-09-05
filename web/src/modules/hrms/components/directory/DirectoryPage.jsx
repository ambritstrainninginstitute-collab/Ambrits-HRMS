// web/src/modules/hrms/components/directory/DirectoryPage.jsx
// Interactive Faculty Directory with Department filter pills and responsive card grid.

import React, { useState, useMemo } from 'react';
import EmployeeCard from './EmployeeCard';

export default function DirectoryPage({ employees = [] }) {
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // Unique departments
  const departments = useMemo(() => {
    return ['All', ...new Set(employees.map(e => e.department).filter(Boolean))];
  }, [employees]);

  // Unique statuses
  const statuses = ['All', 'Active', 'Confirmed', 'Probation', 'Notice Period', 'Relieved'];

  // Filtered employees
  const filtered = useMemo(() => {
    return employees.filter(emp => {
      const matchDept = selectedDept === 'All' || emp.department === selectedDept;
      const matchStatus = selectedStatus === 'All' || emp.status === selectedStatus;
      return matchDept && matchStatus;
    });
  }, [employees, selectedDept, selectedStatus]);

  return (
    <div>
      {/* Filter Toolbar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
        {/* Department Filter Pills */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          {departments.map(dept => (
            <button
              key={dept}
              onClick={() => setSelectedDept(dept)}
              style={{
                padding: '6px 14px',
                borderRadius: '20px',
                border: selectedDept === dept ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                background: selectedDept === dept ? '#eff6ff' : '#fff',
                color: selectedDept === dept ? '#2563eb' : '#64748b',
                fontWeight: selectedDept === dept ? 700 : 500,
                fontSize: '12.5px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s'
              }}
            >
              {dept === 'All' ? '🏢 All Departments' : dept}
            </button>
          ))}
        </div>

        {/* Status Filter Bar */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>Status:</span>
          {statuses.map(st => (
            <button
              key={st}
              onClick={() => setSelectedStatus(st)}
              style={{
                padding: '4px 10px',
                borderRadius: '4px',
                border: 'none',
                background: selectedStatus === st ? '#0f172a' : '#f1f5f9',
                color: selectedStatus === st ? '#fff' : '#475569',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {st}
            </button>
          ))}
          <span style={{ marginLeft: 'auto', fontSize: '12px', color: '#64748b' }}>
            Showing <strong>{filtered.length}</strong> of {employees.length} faculty
          </span>
        </div>
      </div>

      {/* Grid of Employee Cards */}
      {filtered.length === 0 ? (
        <div style={{ padding: '60px', textAlign: 'center', background: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔍</div>
          <div style={{ fontSize: '15px', fontWeight: 600, color: '#334155' }}>No faculty match the selected criteria</div>
          <p style={{ fontSize: '13px', color: '#94a3b8', margin: '4px 0 0 0' }}>Try resetting department or status filters.</p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '16px'
        }}>
          {filtered.map(emp => (
            <EmployeeCard key={emp.id} employee={emp} />
          ))}
        </div>
      )}
    </div>
  );
}
