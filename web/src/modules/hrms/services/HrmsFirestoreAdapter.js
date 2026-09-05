// web/src/modules/hrms/services/HrmsFirestoreAdapter.js
// Production Firestore adapter — identical interface to HrmsMockAdapter.
// P4 swap: change `import { db } from './HrmsMockAdapter'`
//       to `import { db } from './HrmsFirestoreAdapter'` in each hook.

import { firestore } from '../../../config/firebase';
import {
  collection, doc, getDocs, updateDoc, query, where, orderBy,
  serverTimestamp, setDoc, getDoc, addDoc
} from 'firebase/firestore';

const fs = firestore;

// ── Collection paths ───────────────────────────────────────────────────────
const C = {
  employees:  'hrms_employees',
  payroll:    'hrms_payroll',
  candidates: 'hrms_candidates',
  assets:     'hrms_assets',
  settings:   'hrms_settings',
};

// ── Employees ──────────────────────────────────────────────────────────────
async function getEmployees() {
  const snap = await getDocs(collection(fs, C.employees));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function addEmployee(employeeData) {
  const docRef = await addDoc(collection(fs, C.employees), {
    ...employeeData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { id: docRef.id, ...employeeData };
}

async function updateEmployee(id, patch) {
  await updateDoc(doc(fs, C.employees, id), { ...patch, updatedAt: serverTimestamp() });
}

// ── Payroll ────────────────────────────────────────────────────────────────
async function getPayrollRecords(cycle) {
  const q = cycle
    ? query(collection(fs, C.payroll), where('cycle', '==', cycle))
    : collection(fs, C.payroll);
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function addPayrollRecord(record) {
  const docRef = await addDoc(collection(fs, C.payroll), {
    ...record,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { id: docRef.id, ...record };
}

async function updatePayrollRecord(id, patch) {
  await updateDoc(doc(fs, C.payroll, id), { ...patch, updatedAt: serverTimestamp() });
}

// ── Candidates ────────────────────────────────────────────────────────────
async function getCandidates() {
  const snap = await getDocs(collection(fs, C.candidates));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function addCandidate(candidateData) {
  const docRef = await addDoc(collection(fs, C.candidates), {
    ...candidateData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { id: docRef.id, ...candidateData };
}

async function updateCandidateStage(id, stage) {
  await updateDoc(doc(fs, C.candidates, id), { status: stage, updatedAt: serverTimestamp() });
}

// ── Assets ────────────────────────────────────────────────────────────────
async function getAssets() {
  const snap = await getDocs(collection(fs, C.assets));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function addAsset(assetData) {
  const docRef = await addDoc(collection(fs, C.assets), {
    ...assetData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { id: docRef.id, ...assetData };
}

async function updateAsset(id, patch) {
  await updateDoc(doc(fs, C.assets, id), { ...patch, updatedAt: serverTimestamp() });
}

// ── Dynamic Rules / Settings ───────────────────────────────────────────────
async function getSettings() {
  const snap = await getDoc(doc(fs, C.settings, 'rules'));
  return snap.exists() ? snap.data() : null;
}

async function saveSettings(rules) {
  await setDoc(doc(fs, C.settings, 'rules'), { ...rules, updatedAt: serverTimestamp() }, { merge: true });
}

// ── Identical interface to HrmsMockAdapter.db ──────────────────────────────
export const db = {
  getEmployees,
  addEmployee,
  updateEmployee,
  getPayrollRecords,
  addPayrollRecord,
  updatePayrollRecord,
  getCandidates,
  addCandidate,
  updateCandidateStage,
  getAssets,
  addAsset,
  updateAsset,
  getSettings,
  saveSettings,
};
