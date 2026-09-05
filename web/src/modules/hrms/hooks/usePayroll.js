// web/src/modules/hrms/hooks/usePayroll.js
// Owns 7-step payroll pipeline + AIMS live incentive sync + calculations.

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { db } from '../services/HrmsMockAdapter'; // P4: swap to HrmsFirestoreAdapter
import { useHrmsConfig } from './useHrmsConfig';
import { listenAimsIncentives, closeAllIncentivesForStaff, isAimsConfigured } from '../services/AimsAdapter';

export function usePayroll() {
  const { config } = useHrmsConfig();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeStep, setActiveStep] = useState('dashboard');

  // AIMS incentive map: { [employeeEmail]: { totalIncentive, items, unsubscribe } }
  const aimsListeners = useRef({});
  const [aimsIncentives, setAimsIncentives] = useState({});

  useEffect(() => {
    db.getPayrollRecords().then(data => {
      setRecords(data);
      setLoading(false);
    });
  }, []);

  // Live AIMS incentive listeners — one per employee
  useEffect(() => {
    if (!isAimsConfigured) return;

    records.forEach(row => {
      const uid = row.aimsUid || row.employeeId;
      if (!uid || aimsListeners.current[uid]) return;

      const unsub = listenAimsIncentives(uid, ({ totalIncentive, items }) => {
        setAimsIncentives(prev => ({ ...prev, [uid]: { totalIncentive, items } }));
      });

      aimsListeners.current[uid] = unsub;
    });

    return () => {
      Object.values(aimsListeners.current).forEach(unsub => unsub());
      aimsListeners.current = {};
    };
  }, [records]);

  /**
   * Net Pay Formula (Ambrits 26-Day):
   * Net = Base + ZeroLeaveBonus + AIMSIncentives + CustomBonus - LOP - Deductions
   * Floor: Math.max(0, ...)
   */
  const calculateNetPay = useCallback((row) => {
    const divisor = Math.max(1, config.leavePolicy?.lopDivisor || config.workingDaysPerMonth || 26);

    // LOP
    const effectiveLop = row.lopDeduction ?? (row.baseSalary / divisor) * (row.absentDays ?? 0);

    // 0-Leave Bonus
    const workDays = config.calendarPolicy?.workingDaysPerMonth || 26;
    const zeroBonusOn = config.leavePolicy?.zeroLeaveBonusActive !== false;
    const zeroBonusEligible = zeroBonusOn && row.daysPresent === workDays && !row.leavesTaken;
    const zeroBonus = zeroBonusEligible ? row.baseSalary / divisor : 0;

    // Live AIMS incentives (overrides static customIncentive if AIMS is live)
    const uid = row.aimsUid || row.employeeId;
    const aimsTotal = aimsIncentives[uid]?.totalIncentive ?? (row.customIncentive ?? 0);

    const gross = row.baseSalary + zeroBonus + (row.customBonus ?? 0) + aimsTotal;
    const deductions = effectiveLop + (row.otherDeduction ?? 0);

    return Math.max(0, Math.round(gross - deductions));
  }, [config, aimsIncentives]);

  // Department aggregations for Dashboard + Review steps
  const departmentSummary = useMemo(() => {
    const map = {};
    records.forEach(row => {
      const dept = row.department || 'General';
      if (!map[dept]) map[dept] = { department: dept, count: 0, gross: 0, deductions: 0, net: 0 };
      const uid = row.aimsUid || row.employeeId;
      const aimsTotal = aimsIncentives[uid]?.totalIncentive ?? (row.customIncentive ?? 0);

      map[dept].count++;
      map[dept].gross += row.baseSalary + (row.customBonus || 0) + aimsTotal;
      map[dept].deductions += (row.lopDeduction || 0) + (row.otherDeduction || 0);
      map[dept].net += calculateNetPay(row);
    });
    return Object.values(map);
  }, [records, calculateNetPay, aimsIncentives]);

  const totals = useMemo(() => {
    let totalGross = 0, totalDeductions = 0, totalNet = 0, paidCount = 0, pendingCount = 0;
    records.forEach(row => {
      const uid = row.aimsUid || row.employeeId;
      const aimsTotal = aimsIncentives[uid]?.totalIncentive ?? (row.customIncentive ?? 0);
      totalGross += row.baseSalary + (row.customBonus || 0) + aimsTotal;
      totalDeductions += (row.lopDeduction || 0) + (row.otherDeduction || 0);
      totalNet += calculateNetPay(row);
      row.status === 'Paid' ? paidCount++ : pendingCount++;
    });
    return { totalGross, totalDeductions, totalNet, paidCount, pendingCount };
  }, [records, calculateNetPay, aimsIncentives]);

  const updateField = useCallback((id, field, value) => {
    const n = parseFloat(value) || 0;
    setRecords(prev => prev.map(r => r.id === id ? { ...r, [field]: n } : r));
    db.updatePayrollRecord(id, { [field]: n });
  }, []);

  const markPaid = useCallback(async (id) => {
    const row = records.find(r => r.id === id);
    if (!row) return;

    const status = row.status === 'Paid' ? 'Approved' : 'Paid';
    const paidDate = status === 'Paid' ? new Date().toISOString().split('T')[0] : null;

    // Close AIMS incentives for this employee when marking Paid
    if (status === 'Paid' && isAimsConfigured) {
      const uid = row.aimsUid || row.employeeId;
      const items = aimsIncentives[uid]?.items || [];
      await closeAllIncentivesForStaff(uid, items.map(i => i.id));
    }

    setRecords(prev => prev.map(r => r.id === id ? { ...r, status, paidDate } : r));
    db.updatePayrollRecord(id, { status, paidDate });
  }, [records, aimsIncentives]);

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
    aimsIncentives,
    updateField,
    markPaid,
    approveAll,
  };
}
