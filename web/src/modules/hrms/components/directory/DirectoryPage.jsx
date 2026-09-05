// web/src/modules/hrms/components/directory/DirectoryPage.jsx
// Interactive Faculty Directory with Department filter pills and responsive card grid.

import React, { useState, useMemo } from 'react';
import EmployeeCard from './EmployeeCard';

export default function DirectoryPage({ employees = [], onAddEmployee, onUpdateEmployee, isAdmin = true }) {
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    role: 'IELTS Faculty Trainer',
    department: 'IELTS Academic Faculty',
    email: '',
    phone: '',
    baseSalary: 50000,
    status: 'Probation',
  });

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

  const handleOpenAdd = () => {
    setFormData({
      name: '',
      role: 'IELTS Faculty Trainer',
      department: 'IELTS Academic Faculty',
      email: '',
      phone: '',
      baseSalary: 50000,
      status: 'Probation',
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (emp) => {
    setEditingEmployee(emp);
    setFormData({
      name: emp.name || '',
      role: emp.role || '',
      department: emp.department || 'IELTS Academic Faculty',
      email: emp.email || '',
      phone: emp.phone || '',
      baseSalary: emp.baseSalary || 50000,
      status: emp.status || 'Active',
    });
  };

  const handleSaveAdd = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    if (onAddEmployee) {
      onAddEmployee({
        ...formData,
        baseSalary: Number(formData.baseSalary) || 45000,
        joiningDate: new Date().toISOString().split('T')[0],
      });
    }
    setIsAddModalOpen(false);
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingEmployee) return;
    if (onUpdateEmployee) {
      onUpdateEmployee(editingEmployee.id, {
        ...formData,
        baseSalary: Number(formData.baseSalary) || 45000,
      });
    }
    setEditingEmployee(null);
  };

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

        {/* Status Filter Bar & Action Button */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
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

          <div style={{ marginLeft: 'auto', display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              Showing <strong>{filtered.length}</strong> of {employees.length} faculty
            </span>
            {isAdmin && (
              <button
                onClick={handleOpenAdd}
                style={{
                  background: '#2563eb', color: '#fff', border: 'none',
                  padding: '6px 14px', borderRadius: '6px', fontSize: '12.5px',
                  fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                }}
              >
                + Add Faculty Member
              </button>
            )}
          </div>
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
            <EmployeeCard
              key={emp.id}
              employee={emp}
              onEdit={isAdmin ? handleOpenEdit : null}
            />
          ))}
        </div>
      )}

      {/* Modal for Add or Edit */}
      {(isAddModalOpen || editingEmployee) && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, padding: '16px', backdropFilter: 'blur(2px)'
        }}>
          <div style={{
            background: '#fff', borderRadius: '8px', width: '100%', maxWidth: '480px',
            padding: '24px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            border: '1px solid #e2e8f0'
          }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: 700 }}>
              {editingEmployee ? `✏️ Edit Faculty Member: ${editingEmployee.name}` : '➕ Add New Faculty Member'}
            </h3>

            <form onSubmit={editingEmployee ? handleSaveEdit : handleSaveAdd}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Full Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Designation / Role</label>
                  <input
                    type="text"
                    required
                    value={formData.role}
                    onChange={e => setFormData({ ...formData, role: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Department</label>
                  <select
                    value={formData.department}
                    onChange={e => setFormData({ ...formData, department: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="IELTS Academic Faculty">IELTS Academic Faculty</option>
                    <option value="IELTS General Faculty">IELTS General Faculty</option>
                    <option value="PTE Training Faculty">PTE Training Faculty</option>
                    <option value="Student Counseling & Admissions">Student Counseling & Admissions</option>
                    <option value="Administration & Front Desk">Administration & Front Desk</option>
                    <option value="Operations & Facilities">Operations & Facilities</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Phone</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Base Monthly Salary (₹)</label>
                  <input
                    type="number"
                    min="10000"
                    step="1000"
                    value={formData.baseSalary}
                    onChange={e => setFormData({ ...formData, baseSalary: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Status</label>
                  <select
                    value={formData.status}
                    onChange={e => setFormData({ ...formData, status: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="Probation">Probation</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Active">Active</option>
                    <option value="Notice Period">Notice Period</option>
                    <option value="Relieved">Relieved</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
                <button
                  type="button"
                  onClick={() => { setIsAddModalOpen(false); setEditingEmployee(null); }}
                  style={{
                    padding: '8px 16px', borderRadius: '6px', border: '1px solid #cbd5e1',
                    background: '#f8fafc', color: '#475569', fontSize: '13px', cursor: 'pointer', fontWeight: 600
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 18px', borderRadius: '6px', border: 'none',
                    background: '#2563eb', color: '#fff', fontSize: '13px', cursor: 'pointer', fontWeight: 700
                  }}
                >
                  {editingEmployee ? 'Save Changes' : 'Create Faculty'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
