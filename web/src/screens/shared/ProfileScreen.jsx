import React, { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { useAuth } from '../../context/AuthContext';
import { firestore, auth } from '../../config/firebase';
import { COLLECTIONS } from '../../config/constants';
import { toast } from '../../components/Toast';

export default function ProfileScreen() {
  const { profile, logout } = useAuth();
  const [editing,  setEditing]  = useState(false);
  const [form,     setForm]     = useState({
    name:       profile?.name       || '',
    phone:      profile?.phone      || '',
    department: profile?.department || '',
    jobTitle:   profile?.jobTitle   || '',
  });
  const [saving,   setSaving]   = useState(false);

  // Password change
  const [pwOpen,    setPwOpen]    = useState(false);
  const [curPw,     setCurPw]     = useState('');
  const [newPw,     setNewPw]     = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Name is required.'); return; }
    setSaving(true);
    try {
      await updateDoc(doc(firestore, COLLECTIONS.USERS, profile.id), {
        name:       form.name.trim(),
        phone:      form.phone.trim(),
        department: form.department.trim(),
        jobTitle:   form.jobTitle.trim(),
      });
      toast.success('Profile updated.');
      setEditing(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!curPw || !newPw) { toast.error('Fill in both fields.'); return; }
    if (newPw.length < 6)  { toast.error('New password must be at least 6 characters.'); return; }
    setPwLoading(true);
    try {
      const cred = EmailAuthProvider.credential(auth.currentUser.email, curPw);
      await reauthenticateWithCredential(auth.currentUser, cred);
      await updatePassword(auth.currentUser, newPw);
      toast.success('Password changed successfully.');
      setPwOpen(false); setCurPw(''); setNewPw('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPwLoading(false);
    }
  };

  const initials = (profile?.name || '?').split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="page">
      <div className="page-header">
        <h1>Profile</h1>
        {!editing && (
          <button className="btn btn-outline" onClick={() => { setForm({ name: profile?.name || '', phone: profile?.phone || '', department: profile?.department || '', jobTitle: profile?.jobTitle || '' }); setEditing(true); }} style={{ padding: '7px 14px', fontSize: 13 }}>
            Edit
          </button>
        )}
      </div>

      <div className="page-scroll">
        {/* Avatar block */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '28px 0 20px' }}>
          <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--primary)', color: '#fff', fontSize: 28, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            {initials}
          </div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{profile?.name}</div>
          <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>{profile?.email}</div>
          <span className={`badge ${profile?.role === 'admin' ? 'badge-primary' : 'badge-success'}`} style={{ marginTop: 8 }}>
            {profile?.role}
          </span>
        </div>

        <div style={{ padding: '0 16px' }}>
          {!editing ? (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <InfoRow label="Employee ID" value={profile?.employeeId || '—'} />
              <InfoRow label="Phone"       value={profile?.phone      || '—'} />
              <InfoRow label="Department"  value={profile?.department || '—'} />
              <InfoRow label="Job Title"   value={profile?.jobTitle   || '—'} />
            </div>
          ) : (
            <form className="card" style={{ padding: 20 }} onSubmit={handleSave}>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Edit Profile</h3>
              <div className="input-group">
                <label className="input-label">Full Name *</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="input-group">
                <label className="input-label">Phone</label>
                <input className="input" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="input-group">
                <label className="input-label">Department</label>
                <input className="input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
              </div>
              <div className="input-group">
                <label className="input-label">Job Title</label>
                <input className="input" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-outline btn-full" onClick={() => setEditing(false)}>Cancel</button>
                <button type="submit"  className="btn btn-primary btn-full" disabled={saving}>
                  {saving ? <span className="spinner" /> : 'Save Changes'}
                </button>
              </div>
            </form>
          )}

          {/* Actions */}
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button className="btn btn-outline btn-full" onClick={() => setPwOpen(true)}>
              🔑 Change Password
            </button>
            <button className="btn btn-error btn-full" onClick={logout}>
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Change password modal */}
      {pwOpen && (
        <div className="modal-overlay" onClick={() => setPwOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 20 }}>Change Password</h3>
            <form onSubmit={handleChangePassword}>
              <div className="input-group">
                <label className="input-label">Current Password</label>
                <input className="input" type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">New Password</label>
                <input className="input" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} required minLength={6} />
              </div>
              <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={pwLoading}>
                {pwLoading ? <span className="spinner" /> : 'Update Password'}
              </button>
              <button type="button" className="btn btn-ghost btn-full" style={{ marginTop: 10 }} onClick={() => setPwOpen(false)}>
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
      <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{label}</span>
      <span style={{ fontSize: 14, fontWeight: 600 }}>{value}</span>
    </div>
  );
}
