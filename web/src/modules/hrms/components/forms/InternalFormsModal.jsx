// web/src/modules/hrms/components/forms/InternalFormsModal.jsx
// FM-03: Native Digital Forms Modal for Faculty & Admin

import React, { useState } from 'react';

export default function InternalFormsModal({ isOpen, onClose, onSubmit, employee }) {
  const [formType, setFormType] = useState('Leave Dispute');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Normal');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    onSubmit({
      employeeId: employee?.employeeId || 'AMB-001',
      employeeName: employee?.name || 'Faculty Member',
      type: formType,
      title: title.trim(),
      description: description.trim(),
      priority,
    });

    setTitle('');
    setDescription('');
    onClose();
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(3px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    }}>
      <div style={{
        background: '#fff', borderRadius: '12px', width: '480px', maxWidth: '90%',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)', border: '1px solid #e5e7eb',
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '16px 20px', background: 'linear-gradient(135deg, #0a4ca3 0%, #083a7d 100%)', color: '#fff',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>📝 Submit Internal HR Form</h3>
            <small style={{ color: 'rgba(255, 255, 255, 0.75)' }}>Zero Google Forms • Official Institute Operations</small>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: 'rgba(255, 255, 255, 0.75)', fontSize: '20px', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '20px' }}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
              FORM TYPE
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {['Leave Dispute', 'Asset Request', 'Grievance'].map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFormType(t)}
                  style={{
                    flex: 1, padding: '8px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 600,
                    border: formType === t ? '1.5px solid #0a4ca3' : '1px solid #e5e7eb',
                    background: formType === t ? '#eaf1fa' : '#f9fafb',
                    color: formType === t ? '#0a4ca3' : '#4b5563',
                    cursor: 'pointer',
                  }}
                >
                  {t === 'Leave Dispute' ? '⚖️ Dispute' : t === 'Asset Request' ? '📦 Asset' : '💬 Grievance'}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
              REQUEST SUBJECT / TITLE
            </label>
            <input
              type="text"
              required
              placeholder={formType === 'Leave Dispute' ? 'e.g., Missed Punch on Aug 15 morning shift' : formType === 'Asset Request' ? 'e.g., Request for IELTS Headset replacement' : 'e.g., Classroom air conditioning issue'}
              value={title}
              onChange={e => setTitle(e.target.value)}
              style={{
                width: '100%', padding: '9px 12px', border: '1px solid #d1d5db',
                borderRadius: '6px', fontSize: '13px', outline: 'none', boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
              DETAILED DESCRIPTION
            </label>
            <textarea
              required
              rows={4}
              placeholder="Provide exact dates, asset codes, or details for HR administration..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              style={{
                width: '100%', padding: '9px 12px', border: '1px solid #d1d5db',
                borderRadius: '6px', fontSize: '13px', outline: 'none', boxSizing: 'border-box',
                resize: 'vertical',
              }}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
              PRIORITY LEVEL
            </label>
            <select
              value={priority}
              onChange={e => setPriority(e.target.value)}
              style={{
                width: '100%', padding: '8px 12px', border: '1px solid #d1d5db',
                borderRadius: '6px', fontSize: '13px', background: '#fff',
              }}
            >
              <option value="Normal">Normal (Standard 48h SLA)</option>
              <option value="High">High (Immediate Faculty Impact)</option>
              <option value="Urgent">Urgent (Classroom / Exam Disruption)</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '9px 16px', background: '#f3f4f6', border: 'none',
                borderRadius: '6px', fontSize: '13px', fontWeight: 600, color: '#4b5563', cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                padding: '9px 20px', background: '#0a4ca3', border: 'none',
                borderRadius: '6px', fontSize: '13px', fontWeight: 700, color: '#fff', cursor: 'pointer',
                display: 'inline-flex', alignItems: 'center', gap: 6
              }}
            >
              Submit Ticket
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
