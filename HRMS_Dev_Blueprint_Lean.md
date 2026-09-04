# HRMS — Personal Dev Blueprint
**For:** Mohammed Shaz (Solo Senior Lead)  
**Date:** Sep 2026 · Deadline: Sep 11 (Demo)

---

## The One Rule

You own everything except `components/*/`.
Intern owns only `components/*/`.
Those two sets never share a file → zero merge conflicts by construction.

---

## Final File Structure

```
web/src/modules/hrms/
│
├── HrmsPortal.jsx              ← YOUR orchestrator (refactor existing monolith)
├── HrmsPortal.css              ← existing, keep
├── mockData.js                 ← existing, keep unchanged
│
├── config/
│   └── hrmsDefaults.js         ← ALL numbers live here. Nothing else.
│
├── hooks/                      ← YOUR state. Zero intern access.
│   ├── useHrmsConfig.js
│   ├── useEmployees.js
│   ├── usePayroll.js
│   ├── useCandidates.js
│   ├── useAssets.js
│   └── useLifecycle.js
│
├── services/
│   ├── HrmsMockAdapter.js      ← dev/demo (wraps mockData.js)
│   └── HrmsFirestoreAdapter.js ← prod (wire in P4 only)
│
└── components/                 ← INTERN territory. You import, never edit.
    ├── directory/
    │   ├── DirectoryPage.jsx
    │   ├── EmployeeCard.jsx
    │   └── DirectoryFilters.jsx
    ├── payroll/
    │   ├── PayrollTable.jsx
    │   └── PayslipPrint.jsx
    ├── recruitment/
    │   ├── KanbanBoard.jsx
    │   └── CandidateCard.jsx
    └── lifecycle/
        ├── KycChecklist.jsx
        └── ExitChecklist.jsx
```

Total new files you create: **9** (`hrmsDefaults.js` + 6 hooks + 2 adapters)

---

## Dynamic Config — `config/hrmsDefaults.js`

Every number the client might want to change lives here. **One file. Nothing else.**

```js
// web/src/modules/hrms/config/hrmsDefaults.js

export const HRMS_DEFAULTS = {
  workingDaysPerMonth:  26,
  gracePeriodMinutes:   15,
  noticePeriodDays:     60,
  probationDays:        14,
  lopDivisor:           26,    // LOP = baseSalary / 26 * absentDays
  zeroLeaveBonusDivisor: 26,   // bonus = baseSalary / 26
  maxLeaveAccrualDays:  22,
  monthlyLeaveAccrual:  1,
  assetPenaltyCap:      0.50,  // 50% of net salary max
  assetDepreciationRate: 0.15, // 15% annual
  minimumSalaryINR:     32000,
  currency:             'INR',
  currencySymbol:       '₹',
};

// Single formatter — import this everywhere, never write ₹ formatting inline
export const formatINR = (n) =>
  `₹${Math.round(n).toLocaleString('en-IN')}`;
```

**How client changes numbers:** Admin Settings screen (P4) → writes to Firestore `hrms_settings/config` → `useHrmsConfig` merges override on top of defaults at runtime. No redeploy.

```js
// web/src/modules/hrms/hooks/useHrmsConfig.js
import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { firestore } from '../../../config/firebase';
import { HRMS_DEFAULTS } from '../config/hrmsDefaults';

export function useHrmsConfig() {
  const [config, setConfig] = useState(HRMS_DEFAULTS);

  useEffect(() => {
    getDoc(doc(firestore, 'hrms_settings', 'config'))
      .then(s => { if (s.exists()) setConfig({ ...HRMS_DEFAULTS, ...s.data() }); })
      .catch(() => {}); // offline → silently use defaults
  }, []);

  const save = async (patch) => {
    const next = { ...config, ...patch };
    setConfig(next);
    await setDoc(doc(firestore, 'hrms_settings', 'config'), next, { merge: true });
  };

  return { config, save };
}
```

---

## Service Adapters

**Switch dev ↔ prod:** one const in each hook.

```js
// web/src/modules/hrms/services/HrmsMockAdapter.js
import { initialEmployees, initialPayrollRecords, initialCandidates, initialAssets } from '../mockData';

let _e = [...initialEmployees], _p = [...initialPayrollRecords],
    _c = [...initialCandidates], _a = [...initialAssets];

export const db = {
  getEmployees:         ()          => Promise.resolve(_e),
  updateEmployee:       (id, patch) => { _e = _e.map(r => r.id===id ? {...r,...patch} : r); return Promise.resolve(); },
  getPayrollRecords:    ()          => Promise.resolve(_p),
  updatePayrollRecord:  (id, patch) => { _p = _p.map(r => r.id===id ? {...r,...patch} : r); return Promise.resolve(); },
  getCandidates:        ()          => Promise.resolve(_c),
  updateCandidateStage: (id, stage) => { _c = _c.map(r => r.id===id ? {...r,status:stage} : r); return Promise.resolve(); },
  getAssets:            ()          => Promise.resolve(_a),
};
```

```js
// web/src/modules/hrms/services/HrmsFirestoreAdapter.js
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { firestore } from '../../../config/firebase';

const col = (name) => collection(firestore, name);
const snap = (s) => s.docs.map(d => ({ id: d.id, ...d.data() }));

export const db = {
  getEmployees:         ()          => getDocs(col('hrms_employees')).then(snap),
  updateEmployee:       (id, patch) => updateDoc(doc(firestore, 'hrms_employees', id), patch),
  getPayrollRecords:    ()          => getDocs(col('hrms_payroll')).then(snap),
  updatePayrollRecord:  (id, patch) => updateDoc(doc(firestore, 'hrms_payroll', id), patch),
  getCandidates:        ()          => getDocs(col('hrms_candidates')).then(snap),
  updateCandidateStage: (id, stage) => updateDoc(doc(firestore, 'hrms_candidates', id), { status: stage }),
  getAssets:            ()          => getDocs(col('hrms_assets')).then(snap),
};
```

---

## Hooks (Business Logic Lives Here)

### `usePayroll.js` — canonical pattern, others follow same shape

```js
// web/src/modules/hrms/hooks/usePayroll.js
import { useState, useEffect, useCallback } from 'react';
import { db } from '../services/HrmsMockAdapter'; // swap to HrmsFirestoreAdapter in P4
import { useHrmsConfig } from './useHrmsConfig';

export function usePayroll() {
  const { config } = useHrmsConfig();
  const [records, setRecords] = useState([]);

  useEffect(() => { db.getPayrollRecords().then(setRecords); }, []);

  const calculateNetPay = useCallback((row) => {
    const lop = (row.baseSalary / config.lopDivisor) * (row.absentDays ?? 0);
    const bonus = row.daysPresent === config.workingDaysPerMonth && !row.leavesTaken
      ? row.baseSalary / config.zeroLeaveBonusDivisor : 0;
    const gross = row.baseSalary + (row.customBonus ?? 0) + (row.customIncentive ?? 0) + bonus;
    const deduct = (row.lopDeduction ?? lop) + (row.otherDeduction ?? 0);
    return Math.max(0, Math.round(gross - deduct));
  }, [config]);

  const updateField = (id, field, value) => {
    const n = parseFloat(value) || 0;
    setRecords(prev => prev.map(r => r.id === id ? { ...r, [field]: n } : r));
    db.updatePayrollRecord(id, { [field]: n });
  };

  const markPaid = (id) => {
    setRecords(prev => prev.map(r => {
      if (r.id !== id) return r;
      const status = r.status === 'Paid' ? 'Approved' : 'Paid';
      db.updatePayrollRecord(id, { status, paidDate: status === 'Paid' ? new Date().toISOString().split('T')[0] : null });
      return { ...r, status };
    }));
  };

  return { records, calculateNetPay, updateField, markPaid };
}
```

### Remaining Hooks (same pattern — just swap collection + handlers)

| Hook | `db` method | Returns |
|------|-------------|---------|
| `useEmployees.js` | `getEmployees`, `updateEmployee` | `{ employees, updateEmployee }` |
| `useCandidates.js` | `getCandidates`, `updateCandidateStage` | `{ candidates, updateStage }` |
| `useAssets.js` | `getAssets` | `{ assets }` |
| `useLifecycle.js` | local `useState` only (no DB yet) | `{ kycItems, exitItems, toggleKyc, toggleExit }` |

---

## Refactored `HrmsPortal.jsx` (Target Shape)

Current: 520 lines, monolith. Target: ~100 lines, pure orchestrator.

```jsx
import React, { useState } from 'react';
import { useHrmsConfig } from './hooks/useHrmsConfig';
import { useEmployees }   from './hooks/useEmployees';
import { usePayroll }     from './hooks/usePayroll';
import { useCandidates }  from './hooks/useCandidates';
import { useAssets }      from './hooks/useAssets';
import { useLifecycle }   from './hooks/useLifecycle';

import { DirectoryPage }  from './components/directory/DirectoryPage';
import { PayrollTable }   from './components/payroll/PayrollTable';
import { PayslipPrint }   from './components/payroll/PayslipPrint';
import { KanbanBoard }    from './components/recruitment/KanbanBoard';
import { KycChecklist }   from './components/lifecycle/KycChecklist';
import { ExitChecklist }  from './components/lifecycle/ExitChecklist';
import './HrmsPortal.css';

export default function HrmsPortal() {
  const [activeTab, setActiveTab]       = useState('dashboard');
  const [selectedPayslip, setPayslip]   = useState(null);
  const { config }                      = useHrmsConfig();
  const { employees }                   = useEmployees();
  const { records, calculateNetPay, updateField, markPaid } = usePayroll();
  const { candidates, updateStage }     = useCandidates();
  const { assets }                      = useAssets();
  const { kycItems, exitItems, toggleKyc, toggleExit } = useLifecycle();

  return (
    <div className="hrms-container">
      {/* Sidebar nav — setActiveTab on each button */}
      {/* Header */}

      {activeTab === 'directory'    && <DirectoryPage employees={employees} />}

      {activeTab === 'payroll'      && <>
        <PayrollTable
          payrollData={records}
          calculateNetPay={calculateNetPay}
          onFieldChange={updateField}
          onMarkPaid={markPaid}
          onViewPayslip={setPayslip}
        />
        {selectedPayslip && <PayslipPrint payslipData={selectedPayslip} onClose={() => setPayslip(null)} />}
      </>}

      {activeTab === 'recruitment'  && <KanbanBoard candidates={candidates} onStageChange={updateStage} />}

      {activeTab === 'lifecycle'    && <>
        <KycChecklist  items={kycItems}  onToggle={toggleKyc} />
        <ExitChecklist items={exitItems} onToggle={toggleExit} employee={employees.find(e => e.status === 'On Notice')} />
      </>}
    </div>
  );
}
```

---

## Prop Contracts (What You Hand Intern — Enforce via PR)

```
Rule: components/* imports NOTHING from ../hooks, ../services, ../config, firebase.
Rule: components/* uses useState only for local UI (search text, hover, modal open).
Rule: All money display uses formatINR() imported from ../config/hrmsDefaults.
```

| Component | Props in | Callback out |
|-----------|----------|--------------|
| `DirectoryPage` | `employees[]` | — |
| `EmployeeCard` | `employee` | — |
| `DirectoryFilters` | `departments[], activeFilter` | `onFilterChange(dept)` |
| `PayrollTable` | `payrollData[], calculateNetPay, onFieldChange, onMarkPaid, onViewPayslip` | all via props |
| `PayslipPrint` | `payslipData, onClose` | `onClose()` |
| `KanbanBoard` | `candidates[], onStageChange` | `onStageChange(id, stage)` |
| `CandidateCard` | `candidate, onStageChange` | `onStageChange(id, stage)` |
| `KycChecklist` | `items[], onToggle` | `onToggle(index)` |
| `ExitChecklist` | `employee, items[], onToggle` | `onToggle(index)` |

---

## Execution Phases

### P0 — Config + Adapters (Today, ~3h)
```
[ ] config/hrmsDefaults.js      — extract all numbers from current HrmsPortal.jsx
[ ] services/HrmsMockAdapter.js — in-memory wrapper around mockData.js
[ ] services/HrmsFirestoreAdapter.js — Firestore skeleton (write, don't wire yet)
```

### P1 — Hooks (Tomorrow, ~4h)
```
[ ] hooks/useHrmsConfig.js
[ ] hooks/usePayroll.js         ← calculateNetPay uses config.lopDivisor, not hardcoded 26
[ ] hooks/useEmployees.js
[ ] hooks/useCandidates.js
[ ] hooks/useAssets.js
[ ] hooks/useLifecycle.js
```

### P2 — Refactor Portal (Day 3, ~2h)
```
[ ] HrmsPortal.jsx → lean orchestrator (~100 lines)
[ ] Import intern stubs (show placeholder text until they fill in)
[ ] npm run build — must pass ✅
[ ] git push hrms feature/hrms-core:main
```

### P3 — Review Intern PRs (Day 5–9)
```
For each intern PR:
[ ] Files only inside components/
[ ] No banned imports (firebase, hooks, services, config)
[ ] formatINR used for all money display
[ ] Props match contract table above
[ ] npm run build passes
[ ] Merge feature/hrms-ui-intern → main
```

### P4 — Production (Day 10–11)
```
[ ] Swap import: HrmsMockAdapter → HrmsFirestoreAdapter (one line per hook)
[ ] Seed Firestore from mockData.js (one-time migration script)
[ ] Add Settings tab: admin edits hrms_settings/config via useHrmsConfig().save()
[ ] Firestore rules: hrms_* collections → ambritstrainninginstitute@gmail.com only
[ ] Final build + firebase deploy
```

---

## Future Module Addition (Zero Core Mutation)

When client adds new requirement (e.g., Student AIMS batch linkage):

```
1. mkdir web/src/modules/hrms/components/aims/
2. Create AimsPage.jsx (intern)
3. Create hooks/useAims.js (you)
4. Add one tab button in HrmsPortal.jsx sidebar
5. Add one activeTab === 'aims' block in HrmsPortal.jsx render
```

Five touches. No existing file refactored. No version conflict. ✅

---

## Branch Protocol

```
main
├── feature/hrms-core        ← YOU (hooks, services, config, portal)
└── feature/hrms-ui-intern   ← INTERN (components/* only)
```

- Merge `hrms-core → main` first.
- Then `hrms-ui-intern → main`. Conflicts: none (disjoint files).
- Never let intern push to `main` or `hrms-core`.

---

## Gotchas

| Issue | Fix |
|-------|-----|
| `lopDivisor = 0` (client sets workingDays to 0) | `Math.max(1, config.lopDivisor)` in `calculateNetPay` |
| INR rounding drift across payslips | `Math.round()` at final return only, never mid-calc |
| Intern imports firebase directly | Caught in PR review + CI build fails (firebase env not set in test) |
| Firestore offline on first load | `getDoc` → catch → silently use `HRMS_DEFAULTS` |
