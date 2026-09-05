// web/src/modules/hrms/components/directory/EmployeeCard.jsx
// Professional Faculty profile card with avatar, department badge, status, and leave balances.

import React from 'react';

const STATUS_COLORS = {
  Active:         { bg: '#dcfce7', text: '#15803d', border: '#bbf7d0' },
  Confirmed:      { bg: '#dbeafe', text: '#1d4ed8', border: '#bfdbfe' },
  Probation:      { bg: '#fef3c7', text: '#b45309', border: '#fde68a' },
  'Notice Period':{ bg: '#fee2e2', text: '#b91c1c', border: '#fecaca' },
  Blacklisted:    { bg: '#fef2f2', text: '#991b1b', border: '#f87171' },
  Relieved:       { bg: '#f1f5f9', text: '#64748b', border: '#e2e8f0' },
};

export default function EmployeeCard({ employee, onSelect, onEdit }) {
  if (!employee) return null;

  const st = STATUS_COLORS[employee.status] || STATUS_COLORS.Active;
  const casualLeaves = employee.leaveBalance?.casual ?? 0;
  const sickLeaves = employee.leaveBalance?.sick ?? 0;
  const totalLeaves = casualLeaves + sickLeaves;

  return (
    <div
      onClick={() => onSelect && onSelect(employee)}
      style={{
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: '8px',
        padding: '18px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: 'pointer',
        transition: 'transform 0.15s, box-shadow 0.15s',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.06)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      <div>
        {/* Top bar: ID and Status */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', background: '#f1f5f9', padding: '2px 8px', borderRadius: '4px' }}>
            {employee.employeeId}
          </span>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            <span style={{
              fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '12px',
              background: st.bg, color: st.text, border: `1px solid ${st.border}`
            }}>
              {employee.status}
            </span>
            {onEdit && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(employee);
                }}
                title="Edit Faculty Member"
                style={{
                  background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '4px',
                  padding: '2px 8px', fontSize: '10.5px', fontWeight: 600, color: '#475569',
                  cursor: 'pointer'
                }}
              >
                Edit
              </button>
            )}
          </div>
        </div>

        {/* Avatar + Name */}
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '12px' }}>
          <img
            src={employee.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(employee.name)}&background=0284c7&color=fff`}
            alt={employee.name}
            style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #e2e8f0' }}
          />
          <div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>{employee.name}</div>
            <div style={{ fontSize: '12px', color: '#64748b' }}>{employee.role}</div>
          </div>
        </div>

        {/* Department Badge */}
        <div style={{ marginBottom: '12px' }}>
          <span style={{ fontSize: '11px', background: '#eff6ff', color: '#2563eb', padding: '3px 8px', borderRadius: '4px', fontWeight: 600 }}>
            {employee.department}
          </span>
        </div>

        {/* Contacts */}
        <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '14px', lineHeight: '1.6' }}>
          <div>Email: {employee.email}</div>
          <div>Phone: +91 {employee.phone}</div>
          <div>Joined: {employee.joiningDate}</div>
        </div>

        {(employee.isBlacklisted || employee.status === 'Blacklisted') && (
          <div style={{
            background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '4px',
            padding: '6px 8px', marginBottom: '12px', fontSize: '11px', color: '#991b1b'
          }}>
            <strong>Blacklisted:</strong> {employee.blacklistReason || 'Disciplinary misconduct / Absconded'}
          </div>
        )}
      </div>

      {/* Bottom info: Leave Balance & Performance */}
      <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Leave Balance</span>
          <div style={{ fontSize: '12px', fontWeight: 700, color: totalLeaves > 3 ? '#16a34a' : '#ea580c' }}>
            {casualLeaves} Casual | {sickLeaves} Sick
          </div>
        </div>
        {employee.performanceScore && (
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 700 }}>Score</span>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#2563eb' }}>
              {employee.performanceScore}%
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
