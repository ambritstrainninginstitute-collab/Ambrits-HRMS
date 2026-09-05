import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { db } from '../services/HrmsDataAdapter';
import { useHrmsConfig } from './useHrmsConfig';
import { listenAimsIncentives, closeAllIncentivesForStaff, isAimsConfigured } from '../services/AimsAdapter';
import {
  fetchAimsSalaryExpenses,
  reconcilePayrollVsAimsExpenses,
  pushHrmsSalaryToAims,
  batchSyncApprovedSalariesToAims,
} from '../services/AimsExpensesPipeline';

export function usePayroll() {
  const { config } = useHrmsConfig();
  const [records, setRecords] = useState([]);
  const [aimsExpenses, setAimsExpenses] = useState([]);
  const [isSyncingAims, setIsSyncingAims] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeStep, setActiveStep] = useState('dashboard');

  // AIMS incentive map: { [employeeEmail]: { totalIncentive, items, unsubscribe } }
  const aimsListeners = useRef({});
  const [aimsIncentives, setAimsIncentives] = useState({});

  useEffect(() => {
    Promise.all([
      db.getPayrollRecords(),
      fetchAimsSalaryExpenses(config.currentCycle || 'August 2026'),
    ]).then(([payrollData, aimsData]) => {
      setAimsExpenses(aimsData || []);
      const reconciled = reconcilePayrollVsAimsExpenses(payrollData, aimsData || []);
      setRecords(reconciled);
      setLoading(false);
    }).catch(err => {
      console.warn('[usePayroll] Initial load error:', err);
      db.getPayrollRecords().then(data => {
        setRecords(data);
        setLoading(false);
      });
    });
  }, [config.currentCycle]);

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
  /**
   * Net Pay Formula (Ambrits 26-Day + 50% Asset Cap + Mid-Month Pro-rata):
   * Enforces Indian statutory / institute rule: Total deductions <= 50% Gross
   */
  const calculateNetPay = useCallback((row) => {
    const divisor = Math.max(1, config.leavePolicy?.lopDivisor || config.workingDaysPerMonth || 26);
    const workDays = config.calendarPolicy?.workingDaysPerMonth || 26;

    // 1. Mid-Month Joiner Pro-ration
    const payableDays = row.payableDays ?? (row.isMidMonthJoiner ? Math.max(0, row.daysPresent ?? 0) : null);
    const effectiveBase = payableDays !== null
      ? Math.round((row.baseSalary / divisor) * payableDays)
      : row.baseSalary;

    // 2. LOP Calculation
    const computedLop = Math.round((row.baseSalary / divisor) * (row.absentDays ?? 0));
    const effectiveLop = row.lopDeduction ?? computedLop;

    // 3. 0-Leave Attendance Bonus (must complete full 26 days with 0 leaves)
    const zeroBonusOn = config.leavePolicy?.zeroLeaveBonusActive !== false;
    const zeroBonusEligible = zeroBonusOn && !row.isMidMonthJoiner && row.daysPresent === workDays && !row.leavesTaken;
    const zeroBonus = zeroBonusEligible ? Math.round(row.baseSalary / divisor) : 0;

    // 4. Live AIMS incentives (overrides static customIncentive if AIMS is live)
    const uid = row.aimsUid || row.employeeId;
    const aimsTotal = aimsIncentives[uid]?.totalIncentive ?? (row.customIncentive ?? 0);

    const gross = effectiveBase + zeroBonus + (row.customBonus ?? 0) + aimsTotal;

    // 5. 50% Statutory Cap on Deductions (Payment of Wages Act Sec 7(3))
    const capPercent = config.salaryPolicy?.assetPenaltyCapPercent ?? 50;
    const maxAllowedDeduction = Math.round((gross * capPercent) / 100);

    const rawOtherDeduction = row.otherDeduction ?? 0;
    const allowedOtherDeduction = Math.min(rawOtherDeduction, Math.max(0, maxAllowedDeduction - effectiveLop));
    const totalDeductions = effectiveLop + allowedOtherDeduction;

    return Math.max(0, Math.round(gross - totalDeductions));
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

  const markPaid = useCallback(async (id, options = {}) => {
    const row = records.find(r => r.id === id);
    if (!row) return;

    // Safety check: if employee on Notice Period, confirm FnF clearance
    if (row.status !== 'Paid' && (row.employeeStatus === 'Notice Period' || row.employeeStatus === 'Relieved') && !options.confirmedFnF) {
      const ok = window.confirm(
        `Full & Final (FnF) Notice Warning:\n\n` +
        `${row.name} is on Notice Period.\n` +
        `Ensure all assigned institute assets (laptops, library books, keys) are returned before releasing final payout.\n\n` +
        `Proceed to mark as Paid?`
      );
      if (!ok) return;
    }

    const status = row.status === 'Paid' ? 'Approved' : 'Paid';
    const paidDate = status === 'Paid' ? new Date().toISOString().split('T')[0] : null;

    // Close AIMS incentives & circularly post/update salary expense in AIMS
    if (status === 'Paid') {
      const uid = row.aimsUid || row.employeeId;
      if (isAimsConfigured && uid) {
        const items = aimsIncentives[uid]?.items || [];
        await closeAllIncentivesForStaff(uid, items.map(i => i.id));
      }
      await pushHrmsSalaryToAims(row, calculateNetPay(row), config.currentCycle || 'August 2026');
    }

    setRecords(prev => prev.map(r => r.id === id ? { ...r, status, paidDate, aimsSyncStatus: 'Paid' } : r));
    db.updatePayrollRecord(id, { status, paidDate });
  }, [records, aimsIncentives, calculateNetPay, config]);

  const syncToAims = useCallback(async (recordId) => {
    setIsSyncingAims(true);
    const row = records.find(r => r.id === recordId);
    if (!row) return;
    const net = calculateNetPay(row);
    const res = await pushHrmsSalaryToAims(row, net, config.currentCycle || 'August 2026');
    if (res.success) {
      setRecords(prev => prev.map(r => r.id === recordId ? { ...r, aimsExpenseId: res.aimsExpenseId, aimsSyncStatus: 'Synced' } : r));
    }
    setIsSyncingAims(false);
    return res;
  }, [records, calculateNetPay, config.currentCycle]);

  const syncAllToAims = useCallback(async () => {
    setIsSyncingAims(true);
    const results = await batchSyncApprovedSalariesToAims(records, calculateNetPay, config.currentCycle || 'August 2026');
    setIsSyncingAims(false);
    return results;
  }, [records, calculateNetPay, config.currentCycle]);

  const approveAll = useCallback(() => {
    setRecords(prev => prev.map(r => {
      const updated = { ...r, status: 'Approved' };
      db.updatePayrollRecord(r.id, { status: 'Approved' });
      return updated;
    }));
  }, []);

  const addPayrollRecord = useCallback(async (newRec) => {
    const created = await db.addPayrollRecord(newRec);
    setRecords(prev => [created, ...prev]);
    return created;
  }, []);

  const recordLeaveDeduction = useCallback((employeeId, unpaidDays) => {
    setRecords(prev => prev.map(r => {
      if (r.employeeId === employeeId || r.id === employeeId) {
        const newAbsent = (r.absentDays || 0) + unpaidDays;
        db.updatePayrollRecord(r.id, { absentDays: newAbsent });
        return { ...r, absentDays: newAbsent };
      }
      return r;
    }));
  }, []);

  const recordAssetPenalty = useCallback((target, amount) => {
    setRecords(prev => prev.map(r => {
      const match = r.employeeId === target ||
                    r.id === target ||
                    (target && r.name && target.toLowerCase().includes(r.name.toLowerCase())) ||
                    (target && r.name && r.name.toLowerCase().includes(target.toLowerCase()));
      if (match) {
        const newOther = (r.otherDeduction || 0) + Number(amount);
        db.updatePayrollRecord(r.id, { otherDeduction: newOther });
        return { ...r, otherDeduction: newOther };
      }
      return r;
    }));
  }, []);

  /**
   * One-click Export: Bank NEFT / RTGS Salary Batch CSV
   * Standard Indian banking format (HDFC / ICICI / SBI)
   */
  const exportNeftBatch = useCallback((monthName = 'August_2026') => {
    const headers = ['Beneficiary Name', 'Employee ID', 'Department', 'Account Number', 'IFSC Code', 'Amount (INR)', 'Payment Mode', 'Narration'];
    const rows = records.map(r => [
      `"${r.name}"`,
      `"${r.employeeId}"`,
      `"${r.department}"`,
      `"${r.bankAccount || 'XXXX XXXX XXXX'}"`,
      `"${r.ifsc || 'HDFC0001234'}"`,
      calculateNetPay(r),
      'NEFT',
      `"Salary ${monthName.replace('_', ' ')}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Ambrits_NEFT_Salary_Batch_${monthName}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [records, calculateNetPay]);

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
    exportNeftBatch,
    addPayrollRecord,
    recordLeaveDeduction,
    recordAssetPenalty,
    syncToAims,
    syncAllToAims,
    aimsExpenses,
    isSyncingAims,
  };
}
