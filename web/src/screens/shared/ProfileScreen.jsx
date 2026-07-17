import React, { useState, useEffect } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { useAuth } from '../../context/AuthContext';
import { firestore, auth } from '../../config/firebase';
import { COLLECTIONS } from '../../config/constants';
import { toast } from '../../components/Toast';
import AttendanceService from '../../services/AttendanceService';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

const AVATAR_COLORS = [
  '#2563EB', '#7C3AED', '#059669', '#D97706',
  '#DC2626', '#0284C7', '#DB2777', '#65A30D',
];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

function pad2(n) { return String(n).padStart(2, '0'); }
function fmtH(h, m) {
  const period = h >= 12 ? 'PM' : 'AM';
  const h12    = h % 12 || 12;
  return `${h12}:${pad2(m)} ${period}`;
}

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

  // Office/work schedule
  const [officeSettings, setOfficeSettings] = useState(null);

  useEffect(() => {
    AttendanceService.getOfficeSettings().then(setOfficeSettings).catch(() => {});
  }, []);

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
      console.error(err);
      toast.error(getSafeErrorMessage(err));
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
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setPwLoading(false);
    }
  };

  const initials = (profile?.name || '?').split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
  const bgColor  = avatarColor(profile?.name || '');
  const isAdmin  = profile?.role === 'admin';

  return (
    <div className="page" style={{ background: 'var(--primary)' }}>
      {/* Header */}
      <div style={{ background: 'transparent', color: '#fff', padding: '16px 16px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 13, opacity: 0.8, fontWeight: 600, letterSpacing: 0.5 }}>MY ACCOUNT</div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>Profile</div>
          </div>
          {!editing && (
            <button
              onClick={() => { setForm({ name: profile?.name || '', phone: profile?.phone || '', department: profile?.department || '', jobTitle: profile?.jobTitle || '' }); setEditing(true); }}
              style={{ background: 'rgba(255,255,255,.2)', border: 'none', borderRadius: 12, color: '#fff', fontSize: 12, fontWeight: 700, padding: '8px 16px', cursor: 'pointer' }}>
              Edit Profile
            </button>
          )}
        </div>
      </div>

      <div className="page-scroll" style={{ 
        background: '#fff', 
        borderTopLeftRadius: 40, 
        borderTopRightRadius: 40,
        boxShadow: '0 -10px 30px rgba(0,0,0,0.1)',
        paddingTop: 10
      }}>
        {/* Avatar block */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '28px 0 20px' }}>
          <div style={{
            width: 84, height: 84, borderRadius: '50%',
            background: bgColor,
            border: '4px solid var(--border)',
            color: '#fff', fontSize: 30, fontWeight: 800,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            marginBottom: 12,
          }}>
            {initials}
          </div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{profile?.name}</div>
          <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>{profile?.email}</div>
          <span style={{
            marginTop: 8, fontSize: 12, fontWeight: 700,
            padding: '4px 14px', borderRadius: 99,
            background: isAdmin ? 'var(--primary-light)' : 'var(--success-light)',
            color: isAdmin ? 'var(--primary)' : 'var(--success)',
          }}>
            {isAdmin ? 'Administrator' : 'Employee'}
          </span>
        </div>

        <div style={{ padding: '0 16px' }}>
          {!editing ? (
            <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 16 }}>
              <InfoRow label="Employee ID" value={profile?.employeeId || profile?.id?.slice(0, 8).toUpperCase() || '—'} />
              <InfoRow label="Phone"       value={profile?.phone      || '—'} />
              <InfoRow label="Department"  value={profile?.department || '—'} />
              <InfoRow label="Job Title"   value={profile?.jobTitle   || '—'} />
            </div>
          ) : (
            <form className="card" style={{ padding: 20, marginBottom: 16 }} onSubmit={handleSave}>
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

          {/* Work Schedule (for employees) */}
          {!isAdmin && officeSettings && (
            <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 16 }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>🕘 Work Schedule</span>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: '#EFF6FF', color: '#2563EB' }}>
                  {profile?.customSchedule ? 'Custom' : 'Global'}
                </span>
              </div>
              <InfoRow label="Office Start"  value={fmtH(officeSettings.startHour, officeSettings.startMinute)} />
              <InfoRow label="Office End"    value={fmtH(officeSettings.endHour, officeSettings.endMinute)} />
              <InfoRow label="Grace Period"  value={`${officeSettings.lateGraceMinutes} min`} />
              <InfoRow label="Min Work Hours" value={`${officeSettings.minWorkHours}h`} />
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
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
        <div className="modal-overlay modal-center" onClick={() => setPwOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--primary-light)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, marginBottom: 8 }}>🔑</div>
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Change Password</h3>
            </div>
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
