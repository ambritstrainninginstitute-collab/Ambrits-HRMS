// web/src/modules/hrms/hooks/useInternalForms.js
// FM-03: Native Digital Forms Engine for Internal Staff Operations
// Replaces Google Forms for: Leave Disputes, Asset Requests, Grievance / Tickets

import { useState, useCallback } from 'react';

const INITIAL_REQUESTS = [
  {
    id: 'req-01',
    employeeId: 'AMB-01',
    employeeName: 'Habiba Sultana',
    type: 'Asset Request',
    title: 'Replacement Cambridge IELTS 19 Book Set',
    description: 'Current test booklet is worn out from mock test evaluations. Need new volume for classroom batch.',
    status: 'Pending',
    submittedAt: '2026-09-02T10:30:00.000Z',
    priority: 'Normal',
  },
  {
    id: 'req-02',
    employeeId: 'AMB-03',
    employeeName: 'Mohammed Irfan',
    type: 'Leave Dispute',
    title: 'Biometric Missed Punch Correction for Aug 14',
    description: 'Attended full morning shift (09:00 - 17:30) but evening biometric scanner was offline during thunderstorm.',
    status: 'Approved',
    submittedAt: '2026-08-16T14:15:00.000Z',
    priority: 'High',
  },
  {
    id: 'req-03',
    employeeId: 'AMB-02',
    employeeName: 'Zainab Fatima',
    type: 'Grievance',
    title: 'PTE Audio Lab Headset Static Noise',
    description: 'Lab Booth 3 headset has intermittent microphone disconnect during mock speaking recordings.',
    status: 'Pending',
    submittedAt: '2026-09-03T11:00:00.000Z',
    priority: 'Normal',
  },
];

export function useInternalForms() {
  const [requests, setRequests] = useState(INITIAL_REQUESTS);

  const submitRequest = useCallback((formData) => {
    const newReq = {
      id: `req-${Date.now()}`,
      submittedAt: new Date().toISOString(),
      status: 'Pending',
      priority: formData.priority || 'Normal',
      ...formData,
    };
    setRequests(prev => [newReq, ...prev]);
    return newReq;
  }, []);

  const updateRequestStatus = useCallback((id, status) => {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
  }, []);

  return { requests, submitRequest, updateRequestStatus };
}
