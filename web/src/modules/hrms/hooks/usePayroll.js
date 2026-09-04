// web/src/modules/hrms/hooks/usePayroll.js
// Owns 7-step payroll pipeline + calculations.

import { useState, useEffect, useCallback, useMemo } from 'react';
import { db } from '../services/HrmsMockAdapter'; // P4: swap to HrmsFirestoreAdapter
import { useHrmsConfig } from './useHrmsConfig';

export function usePayroll() {
  const { config } = useHrmsConfig();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeStep, setActiveStep] = useState('dashboard'); // 7-step pipeline

  useEffect(() => {
    db.getPayrollRecords().then(data => {
      setRecords(data);
      setLoading(false);
    });
  }, []);

  /**
   * 26-Day Ambrits Calculation formula:
   * Net = Base + CustomBonus + 0-Leave Bonus + Incentives - LOP - Deductions
   */
  const calculateNetPay = useCallback((row) => {
    const divisor = Math.max(1, config.lopDivisor || 26);
    const computedLop = (row.baseSalary / divisor) * (row.absentDays ?? 0);
    const effectiveLop = row.lopDeduction ?? computedLop;

    const zeroBonusEligible =
      row.daysPresent === (config.workingDaysPerMonth || 26) && (!row.leavesTaken || row.leavesTaken === 0);
    const zeroBonus = zeroBonusEligible
      ? row.baseSalary / Math.max(1, config.zeroLeaveBonusDivisor || 26)
      : 0;

    const gross = row.baseSalary
      + zeroBonus
      + (row.customBonus ?? 0)
      + (row.customIncentive ?? 0);

    const deductions = effectiveLop + (row.otherDeduction ?? 0);

    return Math.max(0, Math.round(gross - deductions));
  }, [config]);

  // Aggregated department-wise totals for the Dashboard & Review steps
  const departmentSummary = useMemo(() => {
    const map = {};
    records.forEach(row => {
      const dept = row.department || 'General';
      if (!map[dept]) {
        map[dept] = { department: dept, count: 0, gross: 0, deductions: 0, net: 0 };
      }
      const net = calculateNetPay(row);
      const gross = row.baseSalary + (row.customBonus || 0) + (row.customIncentive || 0);
      const deduct = (row.lopDeduction || 0) + (row.otherDeduction || 0);

      map[dept].count += 1;
      map[dept].gross += gross;
      map[dept].deductions += deduct;
      map[dept].net += net;
    });
    return Object.values(map);
  }, [records, calculateNetPay]);

  // Total Institute Payroll KPI numbers
  const totals = useMemo(() => {
    let totalGross = 0;
    let totalDeductions = 0;
    let totalNet = 0;
    let paidCount = 0;
    let pendingCount = 0;

    records.forEach(row => {
      const net = calculateNetPay(row);
      const gross = row.baseSalary + (row.customBonus || 0) + (row.customIncentive || 0);
      const deduct = (row.lopDeduction || 0) + (row.otherDeduction || 0);

      totalGross += gross;
      totalDeductions += deduct;
      totalNet += net;

      if (row.status === 'Paid') paidCount++;
      else pendingCount++;
    });

    return { totalGross, totalDeductions, totalNet, paidCount, pendingCount };
  }, [records, calculateNetPay]);

  const updateField = useCallback((id, field, value) => {
    const n = parseFloat(value) || 0;
    setRecords(prev => prev.map(r => r.id === id ? { ...r, [field]: n } : r));
    db.updatePayrollRecord(id, { [field]: n });
  }, []);

  const markPaid = useCallback((id) => {
    setRecords(prev => prev.map(r => {
      if (r.id !== id) return r;
      const status = r.status === 'Paid' ? 'Approved' : 'Paid';
      const paidDate = status === 'Paid' ? new Date().toISOString().split('T')[0] : null;
      db.updatePayrollRecord(id, { status, paidDate });
      return { ...r, status, paidDate };
    }));
  }, []);

  const approveAll = useCallback(() => {
    setRecords(prev => prev.map(r => {
      const updated = { ...r, status: 'Approved' };
      db.updatePayrollRecord(r.id, { status: 'Approved' });
      return updated;
    }));
  }, []);

  return {
    records,
    loading,
    activeStep,
    setActiveStep,
    calculateNetPay,
    departmentSummary,
    totals,
    updateField,
    markPaid,
    approveAll
  };
}
