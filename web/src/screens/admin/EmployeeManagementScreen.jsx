import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, where } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { firestore } from '../../config/firebase';
import { COLLECTIONS, ROLES } from '../../config/constants';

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
      e.department?.toLowerCase().includes(s)
    );
  });

  return (
    <div className="page">
      <div className="page-header">
        <h1>Team</h1>
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{employees.length} employees</span>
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
          </div>
        ) : (
          <div style={{ padding: '0 16px' }}>
            {filtered.map((emp) => (
              <EmployeeRow
                key={emp.id}
                employee={emp}
                onClick={() => navigate(`/employee/${emp.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EmployeeRow({ employee, onClick }) {
  const initials = (employee.name || '?').split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
  return (
    <div className="list-row" style={{ borderRadius: 12, marginBottom: 8, border: '1px solid var(--border)' }} onClick={onClick}>
      <div className="avatar">{initials}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>{employee.name}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1 }}>
          {employee.employeeId} · {employee.department || 'No dept'}
        </div>
      </div>
      <span style={{ color: 'var(--text-muted)', fontSize: 18 }}>›</span>
    </div>
  );
}
