// web/src/modules/hrms/components/leave/CustomLeaveEditorModal.jsx
// Dynamic Custom Leave Allocation & Quota Tool for Admin (mirrors custom attendance timing/shift tools)

import React, { useState, useEffect, useMemo } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { toast } from '../../../../components/Toast';

import { isInactiveEmployee } from '../../services/hrmsAccountUtils';
const DEFAULT_ANNUAL_QUOTA = {
  CL: { id: 'CL', name: 'Casual Leave', quota: 12, paid: true, color: '#0a4ca3' },
  SL: { id: 'SL', name: 'Sick Leave', quota: 8, paid: true, color: '#dc2626' },
  EL: { id: 'EL', name: 'Earned Leave', quota: 10, paid: true, color: '#16a34a' },
  AL: { id: 'AL', name: 'Annual Leave', quota: 15, paid: true, color: '#0d9488' },
  ML: { id: 'ML', name: 'Maternity Leave', quota: 182, paid: true, color: '#c026d3' },
  PL: { id: 'PL', name: 'Paternity Leave', quota: 15, paid: true, color: '#7c3aed' },
  LOP: { id: 'LOP', name: 'Loss of Pay', quota: 30, paid: false, color: '#d97706' },
  COMP: { id: 'COMP', name: 'Compensatory Off', quota: 4, paid: true, color: '#ea580c' },
};

export default function CustomLeaveEditorModal({
  isOpen,
  onClose,
  employee,
  staff = [],
  globalPolicy = null,
  onSaveSuccess = null,
}) {
  const [selectedEmpId, setSelectedEmpId] = useState(employee?.employeeId || employee?.id || '');
  const activeStaff = useMemo(() => (staff || []).filter((s) => !isInactiveEmployee(s)), [staff]);

  const currentEmp = useMemo(() => {
    return activeStaff.find((s) => s.employeeId === selectedEmpId || s.id === selectedEmpId) || employee;
  }, [activeStaff, selectedEmpId, employee]);

  useEffect(() => {
    if (employee?.employeeId || employee?.id) {
      setSelectedEmpId(employee.employeeId || employee.id);
    }
  }, [employee]);

  // Initial custom state based on current employee
  const [hasCustomAllocation, setHasCustomAllocation] = useState(false);
  const [quotas, setQuotas] = useState({});
  const [customTypes, setCustomTypes] = useState([]);
  const [adminNote, setAdminNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New custom leave type inputs
  const [showAddType, setShowAddType] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeQuota, setNewTypeQuota] = useState(5);
  const [newTypePaid, setNewTypePaid] = useState(true);
  const [newTypeColor, setNewTypeColor] = useState('#8b5cf6');

  // Load state when current employee changes
  useEffect(() => {
    if (!currentEmp) return;
    const existingCustom = currentEmp.customLeaves;
    if (existingCustom && typeof existingCustom === 'object') {
      setHasCustomAllocation(true);
      const q = existingCustom.quotas || existingCustom;
      setQuotas({
        CL: q.CL != null ? q.CL : (globalPolicy?.CL?.quota ?? DEFAULT_ANNUAL_QUOTA.CL.quota),
        SL: q.SL != null ? q.SL : (globalPolicy?.SL?.quota ?? DEFAULT_ANNUAL_QUOTA.SL.quota),
        EL: q.EL != null ? q.EL : (globalPolicy?.EL?.quota ?? DEFAULT_ANNUAL_QUOTA.EL.quota),
        AL: q.AL != null ? q.AL : (globalPolicy?.AL?.quota ?? DEFAULT_ANNUAL_QUOTA.AL.quota),
        ML: q.ML != null ? q.ML : (globalPolicy?.ML?.quota ?? DEFAULT_ANNUAL_QUOTA.ML.quota),
        PL: q.PL != null ? q.PL : (globalPolicy?.PL?.quota ?? DEFAULT_ANNUAL_QUOTA.PL.quota),
        LOP: q.LOP != null ? q.LOP : (globalPolicy?.LOP?.quota ?? DEFAULT_ANNUAL_QUOTA.LOP.quota),
        COMP: q.COMP != null ? q.COMP : (globalPolicy?.COMP?.quota ?? DEFAULT_ANNUAL_QUOTA.COMP.quota),
      });
      setCustomTypes(Array.isArray(existingCustom.customTypes) ? existingCustom.customTypes : []);
      setAdminNote(existingCustom.adminNote || '');
    } else {
      setHasCustomAllocation(false);
      setQuotas({
        CL: globalPolicy?.CL?.quota ?? DEFAULT_ANNUAL_QUOTA.CL.quota,
        SL: globalPolicy?.SL?.quota ?? DEFAULT_ANNUAL_QUOTA.SL.quota,
        EL: globalPolicy?.EL?.quota ?? DEFAULT_ANNUAL_QUOTA.EL.quota,
        AL: globalPolicy?.AL?.quota ?? DEFAULT_ANNUAL_QUOTA.AL.quota,
        ML: globalPolicy?.ML?.quota ?? DEFAULT_ANNUAL_QUOTA.ML.quota,
        PL: globalPolicy?.PL?.quota ?? DEFAULT_ANNUAL_QUOTA.PL.quota,
        LOP: globalPolicy?.LOP?.quota ?? DEFAULT_ANNUAL_QUOTA.LOP.quota,
        COMP: globalPolicy?.COMP?.quota ?? DEFAULT_ANNUAL_QUOTA.COMP.quota,
      });
      setCustomTypes([]);
      setAdminNote('');
    }
  }, [currentEmp, globalPolicy]);

  if (!isOpen || !currentEmp) return null;

  const handleQuotaChange = (typeCode, val) => {
    const num = Math.max(0, parseInt(val, 10) || 0);
    setQuotas((prev) => ({ ...prev, [typeCode]: num }));
    setHasCustomAllocation(true);
  };

  const handleAddCustomType = (e) => {
    e.preventDefault();
    if (!newTypeName.trim()) {
      toast.error('Invalid Name', 'Please specify a name for the custom leave type.');
      return;
    }
    const id = `CUST_${newTypeName.trim().toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 10)}_${Date.now().toString().slice(-4)}`;
    const newEntry = {
      id,
      code: id,
      name: newTypeName.trim(),
      quota: Math.max(1, parseInt(newTypeQuota, 10) || 1),
      paid: !!newTypePaid,
      color: newTypeColor || '#8b5cf6',
      isCustomType: true,
    };
    setCustomTypes((prev) => [...prev, newEntry]);
    setNewTypeName('');
    setNewTypeQuota(5);
    setShowAddType(false);
    setHasCustomAllocation(true);
    toast.success('Custom Leave Added', `Added "${newEntry.name}" with ${newEntry.quota} days quota.`);
  };

  const handleRemoveCustomType = (typeId) => {
    setCustomTypes((prev) => prev.filter((t) => t.id !== typeId));
  };

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      const targetEmpId = currentEmp.employeeId || currentEmp.id;
      const targetDocId = currentEmp.id || currentEmp.employeeId;

      if (!hasCustomAllocation) {
        // Reset to default
        await db.updateEmployeeCustomLeaves(targetDocId, null);
        toast.success('Reset Complete', `Reset ${currentEmp.name}'s leaves to institute default policies.`);
      } else {
        const payload = {
          quotas,
          customTypes,
          adminNote: adminNote.trim(),
          updatedAt: new Date().toISOString(),
          assignedBy: 'Director / Admin',
        };
        // Also update leaveBalance for casual and sick so transactions respect it
        const currentBal = currentEmp.leaveBalance || {};
        const balancePatch = {
          ...currentBal,
          casual: Number(quotas.CL ?? currentBal.casual ?? 12),
          sick: Number(quotas.SL ?? currentBal.sick ?? 8),
          earned: Number(quotas.EL ?? currentBal.earned ?? 10),
        };
        await db.updateEmployeeCustomLeaves(targetDocId, payload, balancePatch);
        toast.success('Quotas Saved', `Custom leave allocation saved dynamically for ${currentEmp.name}!`);
      }

      if (typeof onSaveSuccess === 'function') {
        onSaveSuccess();
      }
      onClose();
    } catch (err) {
      console.error('[CustomLeaveEditorModal] Save failed:', err);
      toast.error('Save Failed', err?.message || 'Could not update employee custom leave allocation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1100,
        padding: 16,
      }}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: 14,
          width: 720,
          maxWidth: '100%',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          border: '1px solid #e5e7eb',
          overflow: 'hidden',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid #e5e7eb',
            background: 'linear-gradient(135deg, #0a4ca3 0%, #083a7d 100%)',
            color: '#ffffff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <HrmsIcon name="wallet" size={20} />
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#ffffff' }}>
                Dynamic Staff Leave Allocation &amp; Quotas
              </h2>
            </div>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#bfdbfe' }}>
              Assign custom annual quotas and special leaves for individual staff members (like custom shifts).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              borderRadius: 8,
              width: 32,
              height: 32,
              color: '#ffffff',
              fontSize: 16,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '20px 22px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Employee Selector & Persona Card */}
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 10,
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: '#0a4ca3',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: 16,
                }}
              >
                {currentEmp.name?.split(' ').map((n) => n[0]).join('').slice(0, 2) || 'ST'}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: 15, color: '#0f172a' }}>{currentEmp.name}</strong>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      background: '#0a4ca3',
                      color: '#ffffff',
                      padding: '1px 6px',
                      borderRadius: 4,
                    }}
                  >
                    {currentEmp.employeeId}
                  </span>
                  {hasCustomAllocation && (
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        background: '#fef3c7',
                        color: '#92400e',
                        padding: '1px 6px',
                        borderRadius: 4,
                        border: '1px solid #fde68a',
                      }}
                    >
                      ⭐ Custom Quota Active
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                  {currentEmp.designation} • {currentEmp.department}
                </div>
              </div>
            </div>

            {activeStaff.length > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>Switch Staff:</span>
                <select
                  value={selectedEmpId}
                  onChange={(e) => setSelectedEmpId(e.target.value)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    fontSize: 12.5,
                    background: '#ffffff',
                    fontWeight: 600,
                    color: '#1e293b',
                  }}
                >
                  {activeStaff.map((s) => (
                    <option key={s.employeeId || s.id} value={s.employeeId || s.id}>
                      {s.name} ({s.employeeId})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Allocation Mode Banner / Toggle */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 16px',
              background: hasCustomAllocation ? '#f0fdf4' : '#f8fafc',
              border: hasCustomAllocation ? '1px solid #bbf7d0' : '1px solid #e2e8f0',
              borderRadius: 8,
            }}
          >
            <div>
              <strong style={{ fontSize: 13.5, color: hasCustomAllocation ? '#166534' : '#334155' }}>
                {hasCustomAllocation
                  ? 'Custom Personalized Allocation Enabled'
                  : 'Currently Following Standard Institute Policy'}
              </strong>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: hasCustomAllocation ? '#15803d' : '#64748b' }}>
                {hasCustomAllocation
                  ? 'Any number modified below overrides default institutional quotas specifically for this employee.'
                  : 'Toggle custom allocation or modify values below to give personalized leave entitlements.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (hasCustomAllocation) {
                  if (window.confirm('Reset this staff member to standard institute leave policies?')) {
                    setHasCustomAllocation(false);
                    setQuotas({
                      CL: DEFAULT_ANNUAL_QUOTA.CL.quota,
                      SL: DEFAULT_ANNUAL_QUOTA.SL.quota,
                      EL: DEFAULT_ANNUAL_QUOTA.EL.quota,
                      AL: DEFAULT_ANNUAL_QUOTA.AL.quota,
                      ML: DEFAULT_ANNUAL_QUOTA.ML.quota,
                      PL: DEFAULT_ANNUAL_QUOTA.PL.quota,
                      LOP: DEFAULT_ANNUAL_QUOTA.LOP.quota,
                      COMP: DEFAULT_ANNUAL_QUOTA.COMP.quota,
                    });
                    setCustomTypes([]);
                  }
                } else {
                  setHasCustomAllocation(true);
                }
              }}
              style={{
                padding: '6px 14px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                background: hasCustomAllocation ? '#dc2626' : '#0a4ca3',
                color: '#ffffff',
                transition: 'all 0.15s ease',
              }}
            >
              {hasCustomAllocation ? 'Reset to Defaults' : 'Enable Custom Allocation'}
            </button>
          </div>

          {/* Statutory Quotas Table */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#1e293b' }}>
                Statutory Leave Allocations (Days / Year)
              </h4>
              <span style={{ fontSize: 11.5, color: '#64748b' }}>Directly updates employee balance</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 10 }}>
              {Object.entries(DEFAULT_ANNUAL_QUOTA).map(([id, meta]) => {
                const currentVal = quotas[id] != null ? quotas[id] : meta.quota;
                const isOverridden = currentVal !== meta.quota;

                return (
                  <div
                    key={id}
                    style={{
                      border: isOverridden ? '2px solid #0a4ca3' : '1px solid #e2e8f0',
                      borderRadius: 8,
                      padding: '10px 12px',
                      background: isOverridden ? '#eff6ff' : '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>{meta.name}</span>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '1px 5px',
                          borderRadius: 3,
                          background: meta.paid ? '#dcfce7' : '#fee2e2',
                          color: meta.paid ? '#166534' : '#991b1b',
                        }}
                      >
                        {meta.paid ? 'Paid' : 'Unpaid'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                      <label style={{ fontSize: 11.5, color: '#64748b', flex: 1 }}>Quota (Days):</label>
                      <input
                        type="number"
                        min="0"
                        max="365"
                        value={currentVal}
                        onChange={(e) => handleQuotaChange(id, e.target.value)}
                        style={{
                          width: 68,
                          padding: '4px 8px',
                          borderRadius: 6,
                          border: '1px solid #cbd5e1',
                          fontSize: 13,
                          fontWeight: 700,
                          textAlign: 'center',
                          color: '#0f172a',
                          background: '#ffffff',
                        }}
                      />
                    </div>
                    {isOverridden && (
                      <span style={{ fontSize: 10.5, color: '#0a4ca3', fontWeight: 600 }}>
                        Overridden (Default: {meta.quota})
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Extra Custom / Special Leave Types */}
          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div>
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#1e293b' }}>
                  Extra Discretionary / Custom Leave Types
                </h4>
                <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#64748b' }}>
                  Add custom allowances (e.g. Director Discretionary, Workshop / Conference, Marriage).
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAddType(!showAddType)}
                style={{
                  padding: '5px 12px',
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  border: '1px solid #c5d8ee',
                  background: '#f8fafc',
                  color: '#0a4ca3',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <HrmsIcon name="plus" size={13} /> Add Custom Leave Type
              </button>
            </div>

            {/* Add Custom Type Box */}
            {showAddType && (
              <form
                onSubmit={handleAddCustomType}
                style={{
                  background: '#f8fafc',
                  border: '1px dashed #cbd5e1',
                  borderRadius: 8,
                  padding: 12,
                  marginBottom: 12,
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 10,
                  alignItems: 'flex-end',
                }}
              >
                <div style={{ flex: '1 1 180px' }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 3 }}>
                    Leave Name:
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Director Special Leave"
                    value={newTypeName}
                    onChange={(e) => setNewTypeName(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '5px 8px',
                      fontSize: 12,
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                    }}
                  />
                </div>

                <div style={{ width: 90 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 3 }}>
                    Days Quota:
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={newTypeQuota}
                    onChange={(e) => setNewTypeQuota(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '5px 8px',
                      fontSize: 12,
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      textAlign: 'center',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, height: 32 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#334155', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                      type="checkbox"
                      checked={newTypePaid}
                      onChange={(e) => setNewTypePaid(e.target.checked)}
                    />
                    Paid Leave
                  </label>
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="submit"
                    style={{
                      padding: '6px 12px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      background: '#0a4ca3',
                      color: '#ffffff',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    Add Bucket
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddType(false)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 6,
                      fontSize: 12,
                      background: '#e2e8f0',
                      color: '#334155',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* List of Custom Types */}
            {customTypes.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 10 }}>
                {customTypes.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      border: '1px solid #c084fc',
                      borderRadius: 8,
                      padding: '10px 12px',
                      background: '#faf5ff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#6b21a8' }}>{t.name}</div>
                      <div style={{ fontSize: 11.5, color: '#7e22ce', marginTop: 2 }}>
                        {t.quota} Days • {t.paid ? 'Paid' : 'Unpaid'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomType(t.id)}
                      title="Remove custom leave"
                      style={{
                        background: '#f3e8ff',
                        border: 'none',
                        color: '#9333ea',
                        borderRadius: 4,
                        padding: '4px 6px',
                        cursor: 'pointer',
                        fontSize: 12,
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic', padding: '6px 0' }}>
                No extra custom leave types assigned to this employee.
              </div>
            )}
          </div>

          {/* Administrative Sign-off Note */}
          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: 14 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 4 }}>
              Administrative Sign-off &amp; Justification Note:
            </label>
            <input
              type="text"
              placeholder="e.g. Approved custom allowance per Director review for faculty leadership"
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                fontSize: 12.5,
              }}
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1px solid #e5e7eb',
            background: '#f8fafc',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 10,
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSubmitting}
            style={{
              padding: '8px 20px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
              background: '#0a4ca3',
              border: 'none',
              color: '#ffffff',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.7 : 1,
              boxShadow: '0 2px 4px rgba(10, 76, 163, 0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {isSubmitting ? 'Saving...' : '💾 Save Dynamic Quotas'}
          </button>
        </div>
      </div>
    </div>
  );
}
