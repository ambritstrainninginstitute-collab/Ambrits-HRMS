import React, { useState, useEffect, useMemo } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { firestore } from '../../config/firebase';
import { COLLECTIONS, ROLES } from '../../config/constants';
import AttendanceService from '../../services/AttendanceService';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../components/Toast';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

const AVATAR_COLORS = [
  '#2563EB', '#7C3AED', '#059669', '#D97706',
  '#DC2626', '#0284C7', '#DB2777', '#65A30D',
];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

export default function EmployeeManagementScreen() {
  const { adminCreateUser } = useAuth();
  const [employees,   setEmployees]   = useState([]);
  const [attendance,  setAttendance]  = useState({}); // { [userId]: status }
  const [loading,     setLoading]     = useState(true);
  const [search,      setSearch]      = useState('');
  const [filter,      setFilter]      = useState('all');
  const [deptFilter,  setDeptFilter]  = useState('All');
  
  // Modals state
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [regModalOpen, setRegModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState(ROLES.EMPLOYEE);

  const navigate = useNavigate();

  const loadData = async () => {
    try {
      const uQ = query(collection(firestore, COLLECTIONS.USERS), where('role', '==', ROLES.EMPLOYEE));
      const uSnap = await getDocs(uQ);
      const uList = uSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setEmployees(uList);

      const aSnap = await AttendanceService.getTodayRecords();
      const aMap = {};
      aSnap.forEach((r) => { aMap[r.userId] = r; });
      setAttendance(aMap);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Dynamic departments from employee data
  const departments = useMemo(() => {
    const depts = new Set();
    employees.forEach((e) => { if (e.department) depts.add(e.department); });
    return ['All', ...Array.from(depts).sort()];
  }, [employees]);

  // Counts
  const counts = useMemo(() => {
    let active = 0, onBreak = 0, offline = 0;
    employees.forEach((e) => {
      const att = attendance[e.id];
      if (att && !att.checkOutTime && att.workStatus !== 'offline') {
        if (att.workStatus === 'on_break') onBreak++;
        else active++;
      } else offline++;
    });
    return { total: employees.length, active, onBreak, offline };
  }, [employees, attendance]);

  const filtered = employees.filter((e) => {
    const s = search.toLowerCase();
    const matchesSearch = !s || e.name?.toLowerCase().includes(s) || e.employeeId?.toLowerCase().includes(s) || e.department?.toLowerCase().includes(s);
    if (!matchesSearch) return false;

    if (deptFilter !== 'All' && (e.department || '') !== deptFilter) return false;

    if (filter === 'all') return true;
    const att = attendance[e.id];
    const isPresent = !!att;
    const isLate = att?.status === 'late';
    const isWorking = att && !att.checkOutTime && att.workStatus === 'working';
    const isBreak = att?.workStatus === 'on_break';
    const isClient = att?.workStatus === 'client_visit';
    const isLeave = att?.workStatus === 'on_leave';
    const isOvertime = att?.workStatus === 'overtime';
    const isOffline = !att || !!att.checkOutTime || att.workStatus === 'offline';

    if (filter === 'working')      return isWorking;
    if (filter === 'break')        return isBreak;
    if (filter === 'client_visit') return isClient;
    if (filter === 'on_leave')     return isLeave;
    if (filter === 'overtime')     return isOvertime;
    if (filter === 'offline')      return isOffline;
    if (filter === 'present')      return isPresent;
    if (filter === 'late')         return isLate;
    return true;
  });

  const goToDetail = (emp) => { navigate('/employee-detail', { state: { employee: emp } }); };

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setRoleModalOpen(false);
    setRegModalOpen(true);
  };

  const handleRegisterSuccess = () => {
    setRegModalOpen(false);
    setLoading(true);
    loadData();
  };

  return (
    <div className="page" style={{ background: 'var(--primary)', position: 'relative' }}>
      {/* Header */}
      <div style={{ background: 'transparent', color: '#fff', padding: '16px 16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 13, opacity: 0.8, fontWeight: 600, letterSpacing: 0.5 }}>ADMINISTRATION</div>
          <div style={{ fontSize: 22, fontWeight: 800 }}>Team · {employees.length}</div>
        </div>
        <button
          onClick={() => setRoleModalOpen(true)}
          style={{ 
            background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: 12, 
            color: '#fff', fontSize: 13, fontWeight: 700, padding: '10px 16px', 
            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 
          }}>
          <span>+</span> Add Employee
        </button>
      </div>

      <div className="page-scroll" style={{ 
        background: '#fff', 
        borderTopLeftRadius: 40, 
        borderTopRightRadius: 40,
        boxShadow: '0 -10px 30px rgba(0,0,0,0.1)'
      }}>
        {/* Counts */}
        <div style={{ display: 'flex', gap: 8, padding: '20px 16px 0' }}>
          {[
            { label: 'Total', val: counts.total, col: 'var(--primary)' },
            { label: 'Active', val: counts.active, col: '#059669' },
            { label: 'Break', val: counts.onBreak, col: '#D97706' },
            { label: 'Offline', val: counts.offline, col: 'var(--text-muted)' },
          ].map((c) => (
            <div key={c.label} style={{ flex: 1, textAlign: 'center', padding: '10px 0', background: 'var(--bg)', borderRadius: 12 }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: c.col }}>{c.val}</div>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginTop: 2 }}>{c.label}</div>
            </div>
          ))}
        </div>

        {/* Search */}
        <div style={{ padding: '12px 16px 0' }}>
          <input
            className="input"
            placeholder="🔍  Search name, ID, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Department dropdown */}
        {departments.length > 1 && (
          <div style={{ padding: '10px 16px 0' }}>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              style={{
                width: '100%', padding: '10px 14px', borderRadius: 12,
                border: '1.5px solid var(--border)', background: 'var(--surface)',
                fontSize: 13, fontWeight: 600, color: 'var(--text)',
                cursor: 'pointer', appearance: 'auto',
              }}
            >
              {departments.map((d) => (
                <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>
              ))}
            </select>
          </div>
        )}

        {/* Status Filter */}
        <div style={{ display: 'flex', gap: 8, padding: '10px 16px', overflowX: 'auto', paddingBottom: 12 }}>
          {[
            { k: 'all',          l: 'All' },
            { k: 'working',      l: 'Working' },
            { k: 'break',        l: 'On Break' },
            { k: 'client_visit', l: 'Client Visit' },
            { k: 'on_leave',     l: 'On Leave' },
            { k: 'overtime',     l: 'Overtime' },
            { k: 'offline',      l: 'Offline' },
            { k: 'present',      l: 'Present Today' },
            { k: 'late',         l: 'Late Today' },
          ].map((f) => (
            <button key={f.k} onClick={() => setFilter(f.k)}
              style={{
                padding: '6px 14px', borderRadius: 18, border: 'none', whiteSpace: 'nowrap',
                background: filter === f.k ? 'var(--primary)' : 'var(--bg)',
                color: filter === f.k ? '#fff' : 'var(--text-secondary)',
                fontSize: 11, fontWeight: 700, cursor: 'pointer',
                boxShadow: filter === f.k ? '0 4px 10px rgba(0,74,173,0.2)' : 'none'
              }}>
              {f.l}
            </button>
          ))}
        </div>

        <div style={{ paddingTop: 12 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40 }}><span className="spinner spinner-dark" /></div>
          ) : filtered.length === 0 ? (
            <div className="empty-state" style={{ textAlign: 'center', padding: 40 }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>👥</div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>No employees found</div>
              <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
                {search || filter !== 'all' ? 'Try a different search or filter.' : 'No employees registered yet.'}
              </div>
            </div>
          ) : (
            <div style={{ padding: '0 16px' }}>
              {filtered.map((emp) => (
                <EmployeeRow key={emp.id} employee={emp} status={attendance[emp.id]} onClick={() => goToDetail(emp)} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Role Selection Modal ── */}
      {roleModalOpen && (
        <div className="modal-overlay modal-center" onClick={() => setRoleModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ padding: 24, maxWidth: 400 }}>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <div style={{ fontSize: 40, marginBottom: 8 }}>👤</div>
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Add New Account</h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                Select the role for the new account you want to create.
              </p>
            </div>

            {/* Employee option */}
            <div 
              style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: 14, 
                borderRadius: 12, border: '1.5px solid var(--border)', cursor: 'pointer',
                marginBottom: 12, transition: 'background-color 0.2s'
              }}
              onClick={() => handleRoleSelect(ROLES.EMPLOYEE)}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--primary-light)'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <div style={{ fontSize: 24, background: 'var(--primary-light)', padding: 8, borderRadius: 10 }}>🧑‍💼</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>Employee</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>Standard access — attendance, leaves, history</div>
              </div>
              <div style={{ fontSize: 18, color: 'var(--text-muted)' }}>›</div>
            </div>

            {/* Admin option */}
            <div 
              style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: 14, 
                borderRadius: 12, border: '1.5px solid var(--border)', cursor: 'pointer',
                marginBottom: 20, transition: 'background-color 0.2s'
              }}
              onClick={() => handleRoleSelect(ROLES.ADMIN)}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#F5F3FF'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <div style={{ fontSize: 24, background: '#F5F3FF', padding: 8, borderRadius: 10 }}>🛡️</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>Administrator</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>Full access — manage employees, approvals, reports</div>
              </div>
              <div style={{ fontSize: 18, color: 'var(--text-muted)' }}>›</div>
            </div>

            <button 
              className="btn btn-outline btn-full"
              onClick={() => setRoleModalOpen(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── Registration Form Modal ── */}
      {regModalOpen && (
        <RegistrationModal 
          role={selectedRole} 
          onClose={() => setRegModalOpen(false)} 
          onSuccess={handleRegisterSuccess}
          adminCreateUser={adminCreateUser}
        />
      )}
    </div>
  );
}

function RegistrationModal({ role, onClose, onSuccess, adminCreateUser }) {
  const [name, setName]           = useState('');
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [phone, setPhone]         = useState('');
  const [jobTitle, setJobTitle]   = useState('');
  const [department, setDept]     = useState('');
  const [hikvisionId, setHikvisionId] = useState('');
  
  const [showPw, setShowPw]       = useState(false);
  const [loading, setLoading]     = useState(false);

  // Custom schedule state (employees only)
  const [useCustomSched, setUseCustomSched] = useState(false);
  const [schStartHour, setSchStartHour]     = useState('9');
  const [schStartMin, setSchStartMin]       = useState('0');
  const [schEndHour, setSchEndHour]         = useState('18');
  const [schEndMin, setSchEndMin]           = useState('0');
  const [schGrace, setSchGrace]             = useState(15);
  const [schMinHours, setSchMinHours]       = useState(8);

  const isAdmin = role === ROLES.ADMIN;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password) {
      toast.error('Name, email and password are required.');
      return;
    }

    if (password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPw) {
      toast.error('Passwords do not match.');
      return;
    }

    let workSchedule = { useCustomSchedule: false };
    if (!isAdmin && useCustomSched) {
      const sh = parseInt(schStartHour, 10);
      const sm = parseInt(schStartMin,  10);
      const eh = parseInt(schEndHour,   10);
      const em = parseInt(schEndMin,    10);
      if (isNaN(sh) || sh < 0 || sh > 23 || isNaN(sm) || sm < 0 || sm > 59) {
        toast.error('Start time must be valid (00:00 - 23:59).');
        return;
      }
      if (isNaN(eh) || eh < 0 || eh > 23 || isNaN(em) || em < 0 || em > 59) {
        toast.error('End time must be valid (00:00 - 23:59).');
        return;
      }
      if (sh * 60 + sm >= eh * 60 + em) {
        toast.error('Start time must be before end time.');
        return;
      }
      workSchedule = {
        useCustomSchedule: true,
        startHour: sh,
        startMinute: sm,
        endHour: eh,
        endMinute: em,
        lateGraceMinutes: parseInt(schGrace, 10) || 0,
        minWorkHours: parseInt(schMinHours, 10) || 0,
      };
    }

    setLoading(true);
    try {
      if (hikvisionId.trim()) {
        const qCheck = query(
          collection(firestore, COLLECTIONS.USERS),
          where('hikvisionId', '==', hikvisionId.trim())
        );
        const snap = await getDocs(qCheck);
        if (!snap.empty) {
          toast.error(`Hikvision ID "${hikvisionId}" is already mapped to another employee.`);
          setLoading(false);
          return;
        }
      }

      await adminCreateUser({ 
        name, email, password, phone, jobTitle, department, role, workSchedule, hikvisionId 
      });
      toast.success(`${isAdmin ? 'Admin' : 'Employee'} created successfully!`);
      onSuccess();
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay modal-center" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ padding: 24, maxWidth: 440, maxHeight: '85vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: isAdmin ? '#F5F3FF' : 'var(--primary-light)', padding: '6px 12px', borderRadius: 99 }}>
            <span>{isAdmin ? '🛡️' : '🧑‍💼'}</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: isAdmin ? '#7C3AED' : 'var(--primary)' }}>New {isAdmin ? 'Admin' : 'Employee'}</span>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button>
        </div>

        <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Create {isAdmin ? 'Admin' : 'Employee'} Account</h3>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
          {isAdmin ? 'This account will have administrative access.' : 'This account will have standard employee access.'}
        </p>

        <form onSubmit={handleSubmit}>
          {/* Required fields */}
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: 0.5, marginBottom: 12 }}>REQUIRED</div>

          <div className="input-group">
            <label className="input-label">Full Name *</label>
            <input className="input" type="text" placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="input-group">
            <label className="input-label">Email Address *</label>
            <input className="input" type="email" placeholder="john@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="off" />
          </div>

          <div className="input-group">
            <label className="input-label">Password *</label>
            <div style={{ position: 'relative' }}>
              <input className="input" type={showPw ? 'text' : 'password'} placeholder="Min. 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ paddingRight: 48 }} />
              <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 18 }}>
                {showPw ? '👁️' : '🔒'}
              </button>
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Confirm Password *</label>
            <input className="input" type={showPw ? 'text' : 'password'} placeholder="Re-enter password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} required />
          </div>

          {/* Optional fields */}
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: 0.5, marginTop: 20, marginBottom: 12 }}>OPTIONAL</div>

          <div className="input-group">
            <label className="input-label">Job Title</label>
            <input className="input" type="text" placeholder="e.g. Software Engineer" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
          </div>

          <div className="input-group">
            <label className="input-label">Department</label>
            <input className="input" type="text" placeholder="e.g. Engineering" value={department} onChange={(e) => setDept(e.target.value)} />
          </div>

          <div className="input-group">
            <label className="input-label">Phone Number</label>
            <input className="input" type="tel" placeholder="+1 234 567 890" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>

          <div className="input-group">
            <label className="input-label">Hikvision Enrollment ID</label>
            <input className="input" type="text" placeholder="e.g. 104" value={hikvisionId} onChange={(e) => setHikvisionId(e.target.value)} />
          </div>

          {/* Custom schedule (employees only) */}
          {!isAdmin && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '20px 0 12px' }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Use Custom Work Schedule</span>
                <label style={{ cursor: 'pointer', display: 'inline-flex' }}>
                  <input type="checkbox" checked={useCustomSched} onChange={(e) => setUseCustomSched(e.target.checked)} style={{ display: 'none' }} />
                  <span style={{ width: 44, height: 24, borderRadius: 12, background: useCustomSched ? 'var(--primary)' : 'var(--border)', display: 'flex', alignItems: 'center', padding: 2, transition: 'background-color 0.2s' }}>
                    <span style={{ width: 20, height: 20, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.15)', transform: useCustomSched ? 'translateX(20px)' : 'none', transition: 'transform 0.2s' }} />
                  </span>
                </label>
              </div>

              {useCustomSched && (
                <div style={{ background: '#F8FAFC', borderRadius: 12, padding: 14, border: '1px solid var(--border)', marginBottom: 16 }}>
                  <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>Start Time</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                        <input className="input" type="number" min="0" max="23" placeholder="HH" value={schStartHour} onChange={(e) => setSchStartHour(e.target.value)} style={{ padding: 8, textAlign: 'center' }} />
                        <span>:</span>
                        <input className="input" type="number" min="0" max="59" placeholder="MM" value={schStartMin} onChange={(e) => setSchStartMin(e.target.value)} style={{ padding: 8, textAlign: 'center' }} />
                      </div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>End Time</label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                        <input className="input" type="number" min="0" max="23" placeholder="HH" value={schEndHour} onChange={(e) => setSchEndHour(e.target.value)} style={{ padding: 8, textAlign: 'center' }} />
                        <span>:</span>
                        <input className="input" type="number" min="0" max="59" placeholder="MM" value={schEndMin} onChange={(e) => setSchEndMin(e.target.value)} style={{ padding: 8, textAlign: 'center' }} />
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 12 }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>Grace Period (Mins)</label>
                      <input className="input" type="number" min="0" placeholder="15" value={schGrace} onChange={(e) => setSchGrace(e.target.value)} style={{ marginTop: 4, padding: 8 }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>Min Work Hours</label>
                      <input className="input" type="number" min="1" max="24" placeholder="8" value={schMinHours} onChange={(e) => setSchMinHours(e.target.value)} style={{ marginTop: 4, padding: 8 }} />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
            <button type="button" className="btn btn-outline" onClick={onClose} style={{ flex: 1 }} disabled={loading}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
              {loading ? <span className="spinner" /> : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EmployeeRow({ employee, status, onClick }) {
  const initials = (employee.name || '?').split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
  const bgColor  = avatarColor(employee.name || '');
  
  let statusText = 'Offline';
  let statusCol  = 'var(--text-muted)';
  if (status) {
    if (status.workStatus === 'on_break') { statusText = 'On Break'; statusCol = '#D97706'; }
    else if (status.workStatus === 'client_visit') { statusText = 'Client Visit'; statusCol = '#D9434F'; }
    else if (status.workStatus === 'on_leave') { statusText = 'On Leave'; statusCol = '#004AAD'; }
    else if (status.workStatus === 'overtime') { statusText = 'Overtime'; statusCol = '#7ED957'; }
    else if (!status.checkOutTime) { statusText = 'Working'; statusCol = '#059669'; }
    else { statusText = 'Checked Out'; statusCol = 'var(--text-muted)'; }
  }

  return (
    <div className="card"
      style={{ padding: '12px 14px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}
      onClick={onClick}>
      <div style={{ width: 44, height: 44, borderRadius: '50%', background: bgColor, color: '#fff', fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        {initials}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{employee.name}</div>
          <div style={{ fontSize: 10, fontWeight: 700, color: statusCol }}>{statusText}</div>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 1 }}>
          {[employee.jobTitle, employee.department].filter(Boolean).join(' · ') || employee.email || '—'}
        </div>
        {employee.employeeId && (
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>ID: {employee.employeeId}</div>
        )}
      </div>
      <span style={{ color: 'var(--text-muted)', fontSize: 18 }}>›</span>
    </div>
  );
}
