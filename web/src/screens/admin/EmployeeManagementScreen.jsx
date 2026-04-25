import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { firestore } from '../../config/firebase';
import { COLLECTIONS, ROLES } from '../../config/constants';

const AVATAR_COLORS = [
  '#2563EB', '#7C3AED', '#059669', '#D97706',
  '#DC2626', '#0284C7', '#DB2777', '#65A30D',
];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

export default function EmployeeManagementScreen() {
  const [employees, setEmployees] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(firestore, COLLECTIONS.USERS), where('role', '==', ROLES.EMPLOYEE));
    getDocs(q).then((snap) => {
      setEmployees(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, []);

  const filtered = employees.filter((e) => {
    const s = search.toLowerCase();
    return (
      !s ||
      e.name?.toLowerCase().includes(s) ||
      e.employeeId?.toLowerCase().includes(s) ||
      e.department?.toLowerCase().includes(s) ||
      e.jobTitle?.toLowerCase().includes(s)
    );
  });

  const goToDetail = (emp) => {
    navigate('/employee-detail', { state: { employee: emp } });
  };

  return (
    <div className="page">
      {/* Header */}
      <div style={{ background: 'var(--primary)', color: '#fff', padding: '20px 16px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <div style={{ fontSize: 14, opacity: 0.85 }}>Admin</div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>Team · {employees.length}</div>
        </div>
        <button
          onClick={() => navigate('/settings')}
          style={{ background: 'rgba(255,255,255,.15)', border: 'none', borderRadius: 10, color: '#fff', fontSize: 20, width: 38, height: 38, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          title="System Settings">
          ⚙️
        </button>
      </div>

      {/* Search */}
      <div style={{ padding: '12px 16px 0' }}>
        <input
          className="input"
          placeholder="🔍  Search by name, ID, department…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="page-scroll" style={{ paddingTop: 12 }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}><span className="spinner spinner-dark" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="icon">👥</div>
            <div className="title">No employees found</div>
            <div className="sub">{search ? 'Try a different search.' : 'No employees registered yet.'}</div>
          </div>
        ) : (
          <div style={{ padding: '0 16px' }}>
            {filtered.map((emp) => (
              <EmployeeRow key={emp.id} employee={emp} onClick={() => goToDetail(emp)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EmployeeRow({ employee, onClick }) {
  const initials = (employee.name || '?').split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
  const bgColor  = avatarColor(employee.name || '');

  return (
    <div className="card"
      style={{ padding: '12px 14px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}
      onClick={onClick}>
      <div style={{ width: 44, height: 44, borderRadius: '50%', background: bgColor, color: '#fff', fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        {initials}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>{employee.name}</div>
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
