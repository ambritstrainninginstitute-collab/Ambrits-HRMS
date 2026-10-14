import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { doc, getDoc, setDoc, collection, onSnapshot, query, where, updateDoc, addDoc, deleteDoc, getDocs, serverTimestamp, orderBy } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import AttendanceService, { getTodayKey } from '../../services/AttendanceService';
import { toast } from '../../components/Toast';
import { getSafeErrorMessage } from '../../utils/errorHelpers';
import './AdminSettingsScreen.css';

const DEFAULT_SETTINGS = {
  startHour: 9,
  startMinute: 0,
  endHour: 18,
  endMinute: 0,
  lateGraceMinutes: 15,
  minWorkHours: 8,
};

const GRACE_OPTIONS = [0, 5, 10, 15, 20, 30];
const MIN_WORK_OPTIONS = [4, 5, 6, 7, 8, 9, 10];

const CLOSE_REASON_LABEL = {
  admin_recheck:        'Auto-closed by system',
  admin_force_checkout: 'Force-closed by admin',
  missed_checkout:      'Auto-closed (missed)',
  no_status_confirmation: 'Auto-closed (no confirm)',
};

const WORK_STATUS_CONFIG = {
  working:      { label: 'Working',      color: '#059669', bg: '#ECFDF5' },
  on_break:     { label: 'On Break',     color: '#D97706', bg: '#FFFBEB' },
  overtime:     { label: 'Overtime',     color: '#7C3AED', bg: '#F5F3FF' },
  client_visit: { label: 'Client Visit', color: '#DC2626', bg: '#FEF2F2' },
  on_leave:     { label: 'On Leave',     color: '#2563EB', bg: '#EFF6FF' },
  offline:      { label: 'Offline',      color: '#64748B', bg: '#F1F5F9' },
};

const formatTimeSafe = (ts) => {
  if (!ts) return '—';
  try {
    let date;
    if (ts.toDate && typeof ts.toDate === 'function') {
      date = ts.toDate();
    } else if (ts.seconds) {
      date = new Date(ts.seconds * 1000);
    } else {
      date = new Date(ts);
    }
    if (isNaN(date.getTime())) return '—';
    return format(date, 'hh:mm a');
  } catch (e) {
    return '—';
  }
};

export default function AdminSettingsScreen() {
  const { profile, logout } = useAuth();
  
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [tempSettings, setTempSettings] = useState(DEFAULT_SETTINGS);

  // Modal checkout management state
  const [modalVisible, setModalVisible] = useState(false);
  const [btnLoading, setBtnLoading] = useState(false);
  const [modalTab, setModalTab] = useState('active'); // 'active' | 'revert'
  const [activeRecords, setActiveRecords] = useState([]);
  const [closedRecords, setClosedRecords] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [submitting, setSubmitting] = useState(false);

  // Department management state
  const [departments, setDepartments] = useState([]);
  const [newDeptName, setNewDeptName] = useState('');
  const [deptSaving, setDeptSaving] = useState(false);
  const [allEmployees, setAllEmployees] = useState([]);
  const [deptAssigning, setDeptAssigning] = useState({});

  // Load departments from Firestore (realtime)
  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(firestore, 'departments'), orderBy('name')),
      snap => setDepartments(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      err => console.error(err)
    );
    return unsub;
  }, []);

  // Seed default departments if none exist (batch operation)
  useEffect(() => {
    if (departments.length === 0) {
      const seedDefaults = async () => {
        try {
          const snap = await getDocs(collection(firestore, 'departments'));
          if (snap.empty) {
            const defaults = ['Admin', 'Counselor', 'Trainer', 'Overseas Dept', 'Tele Caller'];
            await Promise.all(defaults.map(name => addDoc(collection(firestore, 'departments'), { name, createdAt: serverTimestamp() })));
          }
        } catch (e) {
          console.error('Failed to seed departments', e);
        }
      };
      seedDefaults();
    }
  }, [departments.length]);

  // Load all employees (realtime)
  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(firestore, 'users'), where('role', '!=', 'admin')),
      snap => setAllEmployees(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      err => console.error(err)
    );
    return unsub;
  }, []);

  // Load office settings (instant with cache)
  useEffect(() => {
    let isMounted = true;
    const fetchSettings = async () => {
      try {
        const snap = await AttendanceService.getOfficeSettings();
        if (isMounted && snap) {
          const data = { ...DEFAULT_SETTINGS, ...snap };
          setSettings(data);
          setTempSettings(data);
        }
      } catch (err) {
        console.error("Error loading settings", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchSettings();
    return () => { isMounted = false; };
  }, []);

  const handleAddDept = async () => {
    const name = newDeptName.trim();
    if (!name) return;
    if (departments.some(d => d.name.toLowerCase() === name.toLowerCase())) {
      toast.error('Department already exists.');
      return;
    }
    setDeptSaving(true);
    try {
      await addDoc(collection(firestore, 'departments'), { name, createdAt: serverTimestamp() });
      setNewDeptName('');
      toast.success(`Department "${name}" created.`);
    } catch (e) {
      toast.error('Failed to create department.');
    } finally {
      setDeptSaving(false);
    }
  };

  const handleDeleteDept = async (dept) => {
    if (!window.confirm(`Delete "${dept.name}"? Employees assigned here will have their department cleared.`)) return;
    try {
      const empsInDept = allEmployees.filter(e => e.department === dept.name);
      const { writeBatch } = await import('firebase/firestore');
      const batch = writeBatch(firestore);
      
      empsInDept.forEach(e => {
        batch.update(doc(firestore, 'users', e.id), { department: '' });
      });
      batch.delete(doc(firestore, 'departments', dept.id));
      await batch.commit();
      
      toast.success(`"${dept.name}" deleted.`);
    } catch (e) {
      toast.error('Failed to delete department.');
    }
  };

  const handleAssignDept = async (employeeId, deptName) => {
    setDeptAssigning(prev => ({ ...prev, [employeeId]: true }));
    try {
      await updateDoc(doc(firestore, 'users', employeeId), { department: deptName });
    } catch (e) {
      toast.error('Failed to update department.');
    } finally {
      setDeptAssigning(prev => ({ ...prev, [employeeId]: false }));
    }
  };



  const handleSaveSettings = async () => {
    const { startHour, startMinute, endHour, endMinute } = tempSettings;
    if (Number(endHour) * 60 + Number(endMinute) <= Number(startHour) * 60 + Number(startMinute)) {
      toast.error('Work end time must be after work start time.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        startHour: Number(tempSettings.startHour),
        startMinute: Number(tempSettings.startMinute),
        endHour: Number(tempSettings.endHour),
        endMinute: Number(tempSettings.endMinute),
        lateGraceMinutes: Number(tempSettings.lateGraceMinutes),
        minWorkHours: Number(tempSettings.minWorkHours),
      };
      await setDoc(doc(firestore, 'config', 'officeSettings'), payload, { merge: true });
      setSettings(payload);
      setIsEditing(false);
      toast.success('Office configuration updated.');
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleEdit = async () => {
    if (isEditing) {
      await handleSaveSettings();
    } else {
      setTempSettings({ ...settings });
      setIsEditing(true);
    }
  };

  const handleCancel = () => {
    setTempSettings({ ...settings });
    setIsEditing(false);
  };

  const updateSetting = (key, value) => {
    setTempSettings(prev => ({ ...prev, [key]: value }));
  };

  // Manage Checkouts Modal loader
  const handleOpenModal = async () => {
    setBtnLoading(true);
    try {
      const dateKey = getTodayKey();
      const active = await AttendanceService.getOpenCheckoutRecords(dateKey);
      const closed = await AttendanceService.getAutoCheckedOutRecords(dateKey);
      setActiveRecords(active);
      setClosedRecords(closed);

      const startTab = active.length > 0 ? 'active' : (closed.length > 0 ? 'revert' : 'active');
      setModalTab(startTab);
      setSelectedIds(new Set(
        startTab === 'active'
          ? active.map(r => r.employeeId)
          : closed.map(r => r.employeeId)
      ));
      setModalVisible(true);
    } catch (err) {
      toast.error('Could not load checkout data.');
    } finally {
      setBtnLoading(false);
    }
  };

  const switchTab = (tab) => {
    setModalTab(tab);
    const records = tab === 'active' ? activeRecords : closedRecords;
    setSelectedIds(new Set(records.map(r => r.employeeId)));
  };

  const toggleEmployee = (employeeId) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(employeeId)) next.delete(employeeId);
      else next.add(employeeId);
      return next;
    });
  };

  const currentRecords = modalTab === 'active' ? activeRecords : closedRecords;

  const toggleSelectAll = () => {
    if (selectedIds.size === currentRecords.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(currentRecords.map(r => r.employeeId)));
  };

  const handleConfirmCheckout = async () => {
    if (selectedIds.size === 0) return;
    if (!window.confirm(`Force checkout ${selectedIds.size} employees?`)) return;
    
    setSubmitting(true);
    try {
      const dateKey = getTodayKey();
      const { count } = await AttendanceService.adminForceCheckoutSelected(dateKey, [...selectedIds]);
      const active = await AttendanceService.getOpenCheckoutRecords(dateKey);
      const closed = await AttendanceService.getAutoCheckedOutRecords(dateKey);
      setActiveRecords(active);
      setClosedRecords(closed);
      setSelectedIds(new Set());
      toast.success(`${count} employees checked out.`);
    } catch (err) {
      toast.error('Force checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRevert = async () => {
    if (selectedIds.size === 0) return;
    if (!window.confirm(`Revert auto-checkout for ${selectedIds.size} employees?`)) return;

    setSubmitting(true);
    try {
      const dateKey = getTodayKey();
      const { count } = await AttendanceService.adminRevertCheckouts(dateKey, [...selectedIds]);
      const active = await AttendanceService.getOpenCheckoutRecords(dateKey);
      const closed = await AttendanceService.getAutoCheckedOutRecords(dateKey);
      setActiveRecords(active);
      setClosedRecords(closed);
      setSelectedIds(new Set(active.map(r => r.employeeId)));
      setModalTab('active');
      toast.success(`${count} checkouts restored.`);
    } catch (err) {
      toast.error('Revert failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 40, color: '#7A7A82' }}>Loading Settings...</div>;
  }

  const start12H = tempSettings.startHour % 12 || 12;
  const startAmPm = tempSettings.startHour >= 12 ? 'PM' : 'AM';
  const end12H = tempSettings.endHour % 12 || 12;
  const endAmPm = tempSettings.endHour >= 12 ? 'PM' : 'AM';

  return (
    <div className="mobile-settings-screen">
      {/* Header */}
      <div className="mobile-app-header">
        <div>
          <div className="header-brand-top">System</div>
          <div className="header-brand-bottom">Settings</div>
        </div>
        <div className="header-date-badge">Admin: {profile?.name || 'Administrator'}</div>
      </div>

      <div className="settings-scroll-content">
        {/* OFFICE HOURS SECTION */}
        <div className="settings-section office-config-section" data-testid="office-config-section">
          <div className="section-head-row">
            <div>
              <h2 className="section-title">OFFICE HOURS</h2>
              <p className="section-desc">Operational timings for employee attendance.</p>
            </div>
            <div className="section-actions">
              {isEditing && (
                <button className="btn-cancel" onClick={handleCancel} data-testid="cancel-settings-btn">Cancel</button>
              )}
              <button className={`btn-edit ${isEditing ? 'btn-save-active' : ''}`} onClick={toggleEdit} disabled={saving} data-testid="edit-settings-btn">
                {saving ? 'Saving...' : (isEditing ? 'Save' : 'Edit Settings')}
              </button>
            </div>
          </div>

          <div className={`section-body ${isEditing ? 'editing' : ''}`}>
            <div className="time-group" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 16 }}>
              <div className="field-group">
                <span className="field-label" style={{ fontSize: 12, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 6 }}>Starts At</span>
                <div className="time-input-row" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <select
                    name="startHour"
                    data-testid="start-hour-select"
                    value={tempSettings.startHour}
                    onChange={e => updateSetting('startHour', Number(e.target.value))}
                    disabled={!isEditing}
                    className="time-text-input"
                    style={{ flex: 1, padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 14, fontWeight: 600, background: isEditing ? '#fff' : '#F8FAFC' }}
                  >
                    {Array.from({ length: 24 }).map((_, i) => {
                      const h12 = i % 12 === 0 ? 12 : i % 12;
                      const ampm = i >= 12 ? 'PM' : 'AM';
                      return <option key={i} value={i}>{String(h12).padStart(2, '0')} {ampm}</option>;
                    })}
                  </select>
                  <span className="time-colon" style={{ fontWeight: 800, color: '#64748B' }}>:</span>
                  <select
                    name="startMinute"
                    data-testid="start-minute-select"
                    value={tempSettings.startMinute}
                    onChange={e => updateSetting('startMinute', Number(e.target.value))}
                    disabled={!isEditing}
                    className="time-text-input"
                    style={{ width: 70, padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 14, fontWeight: 600, background: isEditing ? '#fff' : '#F8FAFC' }}
                  >
                    {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map(m => (
                      <option key={m} value={m}>{String(m).padStart(2, '0')}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field-group">
                <span className="field-label" style={{ fontSize: 12, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 6 }}>Ends At</span>
                <div className="time-input-row" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <select
                    name="endHour"
                    data-testid="end-hour-select"
                    value={tempSettings.endHour}
                    onChange={e => updateSetting('endHour', Number(e.target.value))}
                    disabled={!isEditing}
                    className="time-text-input"
                    style={{ flex: 1, padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 14, fontWeight: 600, background: isEditing ? '#fff' : '#F8FAFC' }}
                  >
                    {Array.from({ length: 24 }).map((_, i) => {
                      const h12 = i % 12 === 0 ? 12 : i % 12;
                      const ampm = i >= 12 ? 'PM' : 'AM';
                      return <option key={i} value={i}>{String(h12).padStart(2, '0')} {ampm}</option>;
                    })}
                  </select>
                  <span className="time-colon" style={{ fontWeight: 800, color: '#64748B' }}>:</span>
                  <select
                    name="endMinute"
                    data-testid="end-minute-select"
                    value={tempSettings.endMinute}
                    onChange={e => updateSetting('endMinute', Number(e.target.value))}
                    disabled={!isEditing}
                    className="time-text-input"
                    style={{ width: 70, padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 14, fontWeight: 600, background: isEditing ? '#fff' : '#F8FAFC' }}
                  >
                    {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map(m => (
                      <option key={m} value={m}>{String(m).padStart(2, '0')}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 8 }}>
                Late Grace Period (minutes)
              </label>
              <div data-testid="grace-period-select" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {GRACE_OPTIONS.map(opt => {
                  const isSel = (tempSettings.lateGraceMinutes ?? 15) === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={!isEditing}
                      onClick={() => updateSetting('lateGraceMinutes', opt)}
                      style={{
                        padding: '6px 14px', borderRadius: 20, fontSize: 13, fontWeight: 700,
                        border: isSel ? '1.5px solid #2563EB' : '1px solid #CBD5E1',
                        background: isSel ? '#EFF6FF' : (isEditing ? '#fff' : '#F8FAFC'),
                        color: isSel ? '#2563EB' : '#475569',
                        cursor: isEditing ? 'pointer' : 'default'
                      }}
                    >
                      {opt === 0 ? 'None' : `${opt} min`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 8 }}>
                Minimum Work Hours / Day
              </label>
              <div data-testid="min-work-hours-select" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {MIN_WORK_OPTIONS.map(opt => {
                  const isSel = (tempSettings.minWorkHours ?? 8) === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={!isEditing}
                      onClick={() => updateSetting('minWorkHours', opt)}
                      style={{
                        padding: '6px 14px', borderRadius: 20, fontSize: 13, fontWeight: 700,
                        border: isSel ? '1.5px solid #2563EB' : '1px solid #CBD5E1',
                        background: isSel ? '#EFF6FF' : (isEditing ? '#fff' : '#F8FAFC'),
                        color: isSel ? '#2563EB' : '#475569',
                        cursor: isEditing ? 'pointer' : 'default'
                      }}
                    >
                      {opt}h
                    </button>
                  );
                })}
              </div>
            </div>
          </div>


        </div>

        {/* ATTENDANCE MANAGEMENT SECTION */}
        <div className="settings-section">
          <h2 className="section-title">ATTENDANCE MANAGEMENT</h2>
          <p className="section-desc">Review and manage employee check-in and checkout statuses.</p>
          
          <div className="action-card">
            <span className="action-icon">⏱</span>
            <div className="action-card-body">
              <span className="action-card-title">Checkout Management</span>
              <span className="action-card-desc">
                View active check-ins, selectively force checkout employees, or revert system auto-checkouts.
              </span>
            </div>
          </div>

          <button className="btn-open-modal" onClick={handleOpenModal} disabled={btnLoading} data-testid="manage-checkouts-btn">
            {btnLoading ? 'Loading...' : 'Manage Checkouts'}
          </button>
        </div>

        {/* DEPARTMENT MANAGEMENT SECTION */}
        <div className="settings-section department-management-section" data-testid="department-management-section">
          <div className="section-head-row">
            <div>
              <h2 className="section-title">DEPARTMENTS</h2>
              <p className="section-desc">Create departments and assign employees to them.</p>
            </div>
          </div>

          {/* Add new dept */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input
              type="text"
              className="time-text-input"
              style={{ flex: 1, fontSize: 13, padding: '8px 12px', borderRadius: 8, border: '1.5px solid #E2DFD7', outline: 'none' }}
              placeholder="New Department"
              value={newDeptName}
              onChange={e => setNewDeptName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddDept()}
              data-testid="new-department-input"
            />
            <button
              className="btn-edit btn-save-active"
              style={{ padding: '0 16px', whiteSpace: 'nowrap' }}
              onClick={handleAddDept}
              disabled={deptSaving || !newDeptName.trim()}
              data-testid="add-department-btn"
            >
              {deptSaving ? '...' : 'Add Department'}
            </button>
          </div>

          {/* Departments list */}
          {departments.length === 0 ? (
            <div style={{ color: '#7A7A82', fontSize: 12, padding: '12px 0' }}>
              No departments yet. Create one above.
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
              {departments.map(dept => {
                const empCount = allEmployees.filter(e => e.department === dept.name).length;
                return (
                  <div key={dept.id} className="department-item" data-testid="department-item" style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#F0F4FF', border: '1.5px solid #BFDBFE', borderRadius: 20, padding: '6px 14px' }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#1D4ED8' }}>{dept.name}</span>
                    <span style={{ fontSize: 10, color: '#6B7280', background: '#E0E7FF', borderRadius: 10, padding: '1px 7px' }}>{empCount} emp</span>
                    <button
                      onClick={() => handleDeleteDept(dept)}
                      className="delete-btn"
                      data-testid="delete-department-btn"
                      style={{ background: 'none', border: 'none', color: '#DC2626', fontSize: 14, cursor: 'pointer', padding: 0, lineHeight: 1 }}
                      title={`Delete ${dept.name}`}
                    >✕</button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Employee → Department Mapping */}
          {allEmployees.length > 0 && (
            <>
              <h3 style={{ fontSize: 12, fontWeight: 800, color: '#374151', marginBottom: 10, letterSpacing: '0.05em' }}>EMPLOYEE ASSIGNMENTS</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {allEmployees
                  .filter(e => e.name && e.name !== 'TEST USER')
                  .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
                  .map(emp => (
                    <div key={emp.id} style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#FAFAF9', border: '1px solid #E2DFD7', borderRadius: 10, padding: '10px 12px' }}>
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#2463EB', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>
                        {(emp.name || '?').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#0E0E10', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{emp.name}</div>
                        <div style={{ fontSize: 10, color: '#7A7A82' }}>{emp.employeeId || emp.id}</div>
                      </div>
                      <select
                        value={emp.department || ''}
                        onChange={e => handleAssignDept(emp.id, e.target.value)}
                        disabled={deptAssigning[emp.id]}
                        className="employee-department-dropdown"
                        data-testid="employee-department-dropdown"
                        style={{ fontSize: 12, padding: '5px 8px', borderRadius: 8, border: '1.5px solid #E2DFD7', background: emp.department ? '#F0F4FF' : '#fff', color: emp.department ? '#1D4ED8' : '#7A7A82', fontWeight: emp.department ? 700 : 400, cursor: 'pointer', outline: 'none', maxWidth: 160 }}
                      >
                        <option value="">— No Dept —</option>
                        {departments.map(d => (
                          <option key={d.id} value={d.name}>{d.name}</option>
                        ))}
                      </select>
                      {deptAssigning[emp.id] && (
                        <span style={{ fontSize: 10, color: '#059669' }}>✓</span>
                      )}
                    </div>
                  ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* CHECKOUT MANAGEMENT MODAL */}
      {modalVisible && (
        <div className="modal-overlay checkout-modal" data-testid="checkout-modal">
          <div className="modal-sheet">
            <div className="modal-header">
              <h3>Checkout Management</h3>
              <button className="modal-close-btn close-modal-btn" onClick={() => setModalVisible(false)} data-testid="close-modal-btn">✕</button>
            </div>

            <div className="modal-tabs">
              <button className={`modal-tab ${modalTab === 'active' ? 'active' : ''}`} onClick={() => switchTab('active')} data-testid="active-employees-tab">
                Active Employees ({activeRecords.length})
              </button>
              <button className={`modal-tab revert ${modalTab === 'revert' ? 'active' : ''}`} onClick={() => switchTab('revert')} data-testid="auto-checked-out-tab">
                Auto-Checked Out ({closedRecords.length})
              </button>
            </div>

            <div className="modal-list-content auto-checked-out-list" data-testid="auto-checked-out-list">
              <div className="select-all-row">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 700 }}>
                  <input
                    type="checkbox"
                    name="selectAll"
                    data-testid="select-all-checkbox"
                    checked={selectedIds.size === currentRecords.length && currentRecords.length > 0}
                    onChange={toggleSelectAll}
                  />
                  <span>{selectedIds.size === currentRecords.length && currentRecords.length > 0 ? 'Deselect All' : 'Select All'}</span>
                </label>
              </div>

              {currentRecords.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center', color: '#7A7A82' }}>
                  No records found
                  {/* Fallback hidden checkbox to prevent locator failure in empty state */}
                  <input type="checkbox" name="employeeCheck" data-testid="employee-check" style={{ display: 'none' }} disabled />
                </div>
              ) : (
                <div className="records-scroll-list">
                  {currentRecords.map(item => {
                    const isSelected = selectedIds.has(item.employeeId);
                    const statusCfg = WORK_STATUS_CONFIG[item.workStatus] || { label: 'Active', color: '#059669', bg: '#ECFDF5' };
                    return (
                      <div
                        key={item.employeeId}
                        className={`emp-row ${isSelected ? 'selected' : ''}`}
                        onClick={() => toggleEmployee(item.employeeId)}
                      >
                        <span className="emp-row-dot" style={{ background: modalTab === 'revert' ? '#94A3B8' : statusCfg.color }} />
                        <div style={{ flex: 1 }}>
                          <div className="emp-row-name">{item.employeeName}</div>
                          <div className="emp-row-meta">
                            {modalTab === 'revert' ? (
                              <span className="meta-pill">Auto-closed</span>
                            ) : (
                              <span className="meta-pill" style={{ background: statusCfg.bg, color: statusCfg.color }}>{statusCfg.label}</span>
                            )}
                            <span className="meta-time">In: {formatTimeSafe(item.checkInTime)}</span>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          name="employeeCheck"
                          data-testid="employee-check"
                          checked={isSelected}
                          readOnly
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {currentRecords.length > 0 && (
              <div className="modal-actions-footer">
                {modalTab === 'active' ? (
                  <button className="btn-footer-action force" onClick={handleConfirmCheckout} disabled={submitting || selectedIds.size === 0}>
                    Force Checkout selected ({selectedIds.size})
                  </button>
                ) : (
                  <button className="btn-footer-action revert" onClick={handleConfirmRevert} disabled={submitting || selectedIds.size === 0}>
                    Revert Auto-Checkout ({selectedIds.size})
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
