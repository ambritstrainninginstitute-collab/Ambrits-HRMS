import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, updateDoc, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { firestore } from '../../config/firebase';
import { COLLECTIONS } from '../../config/constants';
import { toast } from '../../components/Toast';
import SettingsService from '../../services/SettingsService';
import { sanitizeInput } from '../../utils/errorHelpers';
import './ProfileScreen.css';

const AVATAR_COLORS = ['#2563EB', '#7C3AED', '#059669', '#D97706', '#DC2626', '#0284C7', '#DB2777', '#65A30D'];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

export default function ProfileScreen() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [liveProfile, setLiveProfile] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!profile?.id) return;
    const unsub = onSnapshot(
      doc(firestore, COLLECTIONS.USERS, profile.id),
      (snap) => {
        if (snap.exists()) {
          const data = { id: snap.id, ...snap.data() };
          setLiveProfile(data);
          if (!isEditing) {
            setName(data.name ?? '');
            setEmail(data.email ?? '');
            setPhone(data.phone ?? '');
          }
        }
      },
      (err) => console.error('ProfileScreen listener:', err)
    );
    return unsub;
  }, [profile?.id]);

  useEffect(() => {
    if (!liveProfile && profile) {
      setName(profile.name ?? '');
      setEmail(profile.email ?? '');
      setPhone(profile.phone ?? '');
    }
  }, [profile]);

  const p = liveProfile || profile;

  const handleChange = (setter) => (e) => { setter(e.target.value); setDirty(true); };

  const handleSave = async () => {
    const isUserAdmin = profile?.role === 'admin';
    const sName = sanitizeInput(name);
    if (isUserAdmin && !sName) { toast.error('Name cannot be empty.'); return; }
    setSaving(true);
    try {
      const updateData = {
        phone: sanitizeInput(phone) || null,
      };
      if (isUserAdmin) {
        updateData.name = sName;
      }
      await updateDoc(doc(firestore, COLLECTIONS.USERS, profile.id), updateData);
      setDirty(false);
      setIsEditing(false);
      toast.success('Profile updated.');
    } catch { toast.error('Could not save.'); }
    finally { setSaving(false); }
  };

  const toggleEdit = () => {
    if (isEditing && dirty) handleSave();
    else setIsEditing(!isEditing);
  };

  const initials = (p?.name ?? '?').split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const bg = avatarColor(p?.name || '');
  const isAdmin = p?.role === 'admin';
  const sched = p ? SettingsService.getSettingsForUser(p) : null;
  const pad = (n) => String(n ?? 0).padStart(2, '0');

  return (
    <div className="android-profile-screen" data-testid="profile-screen">
      {/* Header: Back + Title + Edit */}
      <div className="profile-header-bar">
        <button className="profile-back-btn" data-testid="profile-back-btn" onClick={() => navigate(-1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        </button>
        <h1 className="profile-header-title" data-testid="profile-header-title">My Profile</h1>
        <button className={`profile-edit-btn ${isEditing ? 'editing' : ''}`} data-testid="profile-edit-btn" onClick={toggleEdit} disabled={saving}>
          {saving ? 'Saving...' : (isEditing ? 'Save' : 'Edit')}
        </button>
      </div>

      <div className="profile-scroll-content">
        {/* Avatar Hero */}
        <div className="profile-avatar-hero">
          <div className="avatar-ring" style={{ borderColor: bg + '40' }}>
            <div className="avatar-circle" data-testid="profile-avatar-circle" style={{ background: bg + '15', color: bg }}>{initials}</div>
          </div>
          <h2 className="hero-name" data-testid="profile-name">{p?.name || '—'}</h2>
          <span className="hero-role-badge" data-testid="profile-role-badge">{isAdmin ? 'ADMINISTRATOR' : 'EMPLOYEE'}</span>
        </div>

        {/* Account Information */}
        <div className="profile-card">
          <h3 className="profile-section-title">ACCOUNT INFORMATION</h3>
          <div className="profile-grid-2">
            <div className="profile-grid-item">
              <span className="profile-grid-lbl">EMPLOYEE ID</span>
              <span className="profile-grid-val" data-testid="profile-employee-id">{p?.employeeId || '—'}</span>
            </div>
            <div className="profile-grid-item">
              <span className="profile-grid-lbl">ROLE</span>
              <span className="profile-grid-val" data-testid="profile-account-role">{isAdmin ? 'Admin' : 'Employee'}</span>
            </div>
          </div>
        </div>

        {/* Personal Details */}
        <div className="profile-card">
          <h3 className="profile-section-title">PERSONAL DETAILS</h3>
          {isEditing ? (
            <div className="profile-edit-fields">
              <div className="profile-input-group">
                <label>Full Name {isAdmin ? '' : '(Managed by Institute)'}</label>
                <input type="text" data-testid="profile-input-name" value={name} onChange={handleChange(setName)} disabled={!isAdmin} style={!isAdmin ? { background: '#f1f5f9', cursor: 'not-allowed' } : {}} />
              </div>
              <div className="profile-input-group">
                <label>Email (Verified Account ID)</label>
                <input type="email" data-testid="profile-input-email" value={email} disabled style={{ background: '#f1f5f9', cursor: 'not-allowed' }} />
              </div>
              <div className="profile-input-group">
                <label>Phone Number</label>
                <input type="tel" data-testid="profile-input-phone" value={phone} onChange={handleChange(setPhone)} />
              </div>
            </div>
          ) : (
            <div className="profile-info-list">
              <div className="profile-info-row">
                <span className="profile-info-lbl">Full Name</span>
                <span className="profile-info-val" data-testid="profile-display-name">{p?.name || '—'}</span>
              </div>
              <div className="profile-info-row">
                <span className="profile-info-lbl">Email</span>
                <span className="profile-info-val" data-testid="profile-display-email">{p?.email || '—'}</span>
              </div>
              <div className="profile-info-row">
                <span className="profile-info-lbl">Phone</span>
                <span className="profile-info-val" data-testid="profile-display-phone">{p?.phone || '—'}</span>
              </div>
            </div>
          )}
        </div>

        {/* Work Details */}
        <div className="profile-card">
          <h3 className="profile-section-title">WORK DETAILS</h3>
          <div className="profile-info-list">
            <div className="profile-info-row">
              <span className="profile-info-lbl">JOB TITLE</span>
              <span className="profile-info-val" data-testid="profile-job-title">{p?.jobTitle || '—'}</span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-lbl">DEPARTMENT</span>
              <span className="profile-info-val" data-testid="profile-department">{p?.department || '—'}</span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-lbl">Hikvision ID</span>
              <span className="profile-info-val" data-testid="profile-hikvision-id">{p?.hikvisionId || '—'}</span>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-lbl">Work From Home</span>
              <span className="profile-info-val" data-testid="profile-wfh">{p?.workFromHome ? 'Enabled' : 'Disabled'}</span>
            </div>
          </div>
        </div>

        {/* Work Schedule */}
        {!isAdmin && sched && (
          <div className="profile-card">
            <h3 className="profile-section-title">WORK SCHEDULE</h3>
            <div className="profile-grid-2">
              <div className="profile-grid-item">
                <span className="profile-grid-lbl">SHIFT START</span>
                <span className="profile-grid-val" data-testid="profile-shift-start">
                  {(() => {
                    const h = sched.startHour ?? 9;
                    const m = sched.startMinute ?? 0;
                    const h12 = h % 12 === 0 ? 12 : h % 12;
                    const ampm = h >= 12 ? 'PM' : 'AM';
                    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
                  })()}
                </span>
              </div>
              <div className="profile-grid-item">
                <span className="profile-grid-lbl">SHIFT END</span>
                <span className="profile-grid-val" data-testid="profile-shift-end">
                  {(() => {
                    const h = sched.endHour ?? 18;
                    const m = sched.endMinute ?? 0;
                    const h12 = h % 12 === 0 ? 12 : h % 12;
                    const ampm = h >= 12 ? 'PM' : 'AM';
                    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
                  })()}
                </span>
              </div>
            </div>
          </div>
        )}

        <button className="btn-sign-out mobile-only-logout" data-testid="sign-out-btn" onClick={() => { if(window.confirm("Sign out?")) logout(); }}>
          Sign Out
        </button>

      </div>
    </div>
  );
}
