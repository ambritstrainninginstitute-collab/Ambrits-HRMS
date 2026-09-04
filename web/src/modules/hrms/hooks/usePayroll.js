// web/src/modules/hrms/hooks/usePayroll.js
// Owns all payroll state + business logic. No component touches these calculations.
// To go prod: swap HrmsMockAdapter → HrmsFirestoreAdapter on the import below.

import { useState, useEffect, useCallback } from 'react';
import { db } from '../services/HrmsMockAdapter'; // P4: swap to HrmsFirestoreAdapter
import { useHrmsConfig } from './useHrmsConfig';

export function usePayroll() {
  const { config } = useHrmsConfig();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    db.getPayrollRecords().then(data => {
      setRecords(data);
      setLoading(false);
    });
  }, []);

  /**
   * Net pay formula (config-driven — all divisors come from Firestore/defaults):
   * Net = Base + ZeroLeaveBonus + CustomBonus + Incentive - LOP - OtherDeductions
   * INR: always Math.round(), no decimals
   */
  const calculateNetPay = useCallback((row) => {
    const divisor = Math.max(1, config.lopDivisor); // guard: never divide by 0
    const computedLop = (row.baseSalary / divisor) * (row.absentDays ?? 0);
    const effectiveLop = row.lopDeduction ?? computedLop;

    const isZeroBonusEligible =
      row.daysPresent === config.workingDaysPerMonth && !row.leavesTaken;
    const zeroLeaveBonus = isZeroBonusEligible
      ? row.baseSalary / Math.max(1, config.zeroLeaveBonusDivisor)
      : 0;

    const gross = row.baseSalary
      + zeroLeaveBonus
      + (row.customBonus ?? 0)
      + (row.customIncentive ?? 0);

    const deductions = effectiveLop + (row.otherDeduction ?? 0);

    return Math.max(0, Math.round(gross - deductions));
  }, [config]);

  const updateField = useCallback((id, field, value) => {
    const n = parseFloat(value) || 0;
    setRecords(prev => prev.map(r => r.id === id ? { ...r, [field]: n } : r));
    db.updatePayrollRecord(id, { [field]: n });
  }, []);

  const markPaid = useCallback((id) => {
    setRecords(prev => prev.map(r => {
      if (r.id !== id) return r;
      const status = r.status === 'Paid' ? 'Approved' : 'Paid';
      const paidDate = status === 'Paid'
        ? new Date().toISOString().split('T')[0]
        : null;
      db.updatePayrollRecord(id, { status, paidDate });
      return { ...r, status, paidDate };
    }));
  }, []);

  return { records, loading, calculateNetPay, updateField, markPaid };
}
