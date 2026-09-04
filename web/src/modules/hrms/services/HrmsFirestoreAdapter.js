// web/src/modules/hrms/services/HrmsFirestoreAdapter.js
// Production adapter — reads/writes Firestore hrms_* collections.
// DO NOT wire this until P4. Keep using HrmsMockAdapter for dev/demo.

import { collection, getDocs, doc, updateDoc, setDoc, addDoc } from 'firebase/firestore';
import { firestore } from '../../../config/firebase';

const snap = (querySnapshot) =>
  querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));

export const db = {
  // ── Employees ──────────────────────────────────────────────────────
  getEmployees: () =>
    getDocs(collection(firestore, 'hrms_employees')).then(snap),

  updateEmployee: (id, patch) =>
    updateDoc(doc(firestore, 'hrms_employees', id), patch),

  // ── Payroll ────────────────────────────────────────────────────────
  getPayrollRecords: () =>
    getDocs(collection(firestore, 'hrms_payroll')).then(snap),

  updatePayrollRecord: (id, patch) =>
    updateDoc(doc(firestore, 'hrms_payroll', id), patch),

  // ── ATS Candidates ─────────────────────────────────────────────────
  getCandidates: () =>
    getDocs(collection(firestore, 'hrms_candidates')).then(snap),

  updateCandidateStage: (id, stage) =>
    updateDoc(doc(firestore, 'hrms_candidates', id), { status: stage }),

  // ── Assets ─────────────────────────────────────────────────────────
  getAssets: () =>
    getDocs(collection(firestore, 'hrms_assets')).then(snap),

  updateAsset: (id, patch) =>
    updateDoc(doc(firestore, 'hrms_assets', id), patch),
};
