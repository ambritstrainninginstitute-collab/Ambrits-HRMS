import { safeHttpUrl } from '../../../../utils/safeUrl';
import React, { useState, useEffect, useMemo } from 'react';
import { z } from 'zod';
import HrmsIcon from '../common/HrmsIcon';
import ModalHero from '../common/ModalHero';
import DataTable from '../common/DataTable';
import { db } from '../../services/HrmsDataAdapter';
import { ownIds } from '../../services/hrmsAccountUtils';
import { toast } from '../../../../components/Toast';
import {
  transitionApproval,
  canUserActOnRecord,
  getApprovalBadgeProps,
} from '../../services/ApprovalWorkflowEngine';

const formatINR = (amt) => `₹${(Number(amt) || 0).toLocaleString('en-IN')}`;

const expenseClaimSchema = z.object({
  title: z.string().trim().min(3, 'Expense title must be at least 3 characters'),
  category: z.enum([
    'Travel & Fuel',
    'Food & Refreshments',
    'Training Supplies',
    'Office & Stationery',
    'Software & Subscriptions',
    'Miscellaneous',
  ]),
  amount: z.number({ error: 'Amount is required' }).positive('Amount must be greater than ₹0'),
  incurredDate: z.string().min(1, 'Incurred date is required'),
  merchant: z.string().trim().min(2, 'Merchant / vendor name is required'),
  description: z.string().trim().max(300, 'Description cannot exceed 300 characters').optional(),
});

const EXPENSE_CATEGORIES = [
  'Travel & Fuel',
  'Food & Refreshments',
  'Training Supplies',
  'Office & Stationery',
  'Software & Subscriptions',
  'Miscellaneous',
];

export default function ExpenseModule({ employees = [], currentEmployee = null, userRole = 'admin' }) {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'pending' | 'reimbursed'
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  // Form State
  const [formData, setFormData] = useState({
    employeeId: currentEmployee?.employeeId || employees[0]?.employeeId || 'AMB-001',
    title: '',
    category: 'Travel & Fuel',
    amount: '',
    incurredDate: new Date().toISOString().split('T')[0],
    merchant: '',
    description: '',
  });
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptError, setReceiptError] = useState('');

  // Action review modal
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewAction, setReviewAction] = useState('approve'); // 'approve' | 'reject' | 'reimburse'
  const [reviewComments, setReviewComments] = useState('');
  const [actionProcessing, setActionProcessing] = useState(false);

  // Live-subscribe to expenses. An employee may read only their own claims,
  // and security rules are not filters — listening to the whole collection
  // is refused outright — so the employee view scopes the query itself.
  const scopeIds = userRole === 'employee' ? ownIds(currentEmployee) : null;
  const scopeKey = scopeIds ? scopeIds.join(',') : 'all';
  useEffect(() => {
    if (scopeIds && scopeIds.length === 0) return; // profile not loaded yet
    setLoading(true);
    const unsubscribe = db.subscribeToExpenses((data) => {
      setExpenses(data || []);
      setLoading(false);
    }, scopeIds ? { employeeIds: scopeIds } : undefined);
    return () => unsubscribe && unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey]);

  // Role-based visibility scoping:
  // - 'employee': strictly sees own expenses
  // - 'manager': sees team subordinates' expenses + own expenses
  // - 'admin': sees all expenses across the institute
  const visibleExpenses = useMemo(() => {
    if (!Array.isArray(expenses)) return [];
    if (userRole === 'employee') {
      const myId = String(currentEmployee?.employeeId || currentEmployee?.id || '').trim().toLowerCase();
      const myName = String(currentEmployee?.name || '').trim().toLowerCase();
      return expenses.filter((e) => {
        const empId = String(e.employeeId || e.uid || '').trim().toLowerCase();
        const empName = String(e.employeeName || '').trim().toLowerCase();
        return (myId && empId === myId) || (myName && empName === myName);
      });
    }
    if (userRole === 'manager') {
      const myName = String(currentEmployee?.name || '').trim().toLowerCase();
      const myId = String(currentEmployee?.employeeId || currentEmployee?.id || '').trim().toLowerCase();
      const teamEmpIds = new Set(
        employees
          .filter((emp) => {
            const mgr = String(emp.manager || emp.manager?.name || '').trim().toLowerCase();
            return mgr && (mgr === myName || mgr.includes(myName));
          })
          .map((emp) => String(emp.employeeId || emp.id || '').trim().toLowerCase())
      );
      if (myId) teamEmpIds.add(myId);
      return expenses.filter((e) => {
        const claimantId = String(e.employeeId || e.uid || '').trim().toLowerCase();
        const claimantName = String(e.employeeName || '').trim().toLowerCase();
        return teamEmpIds.has(claimantId) || (myName && claimantName === myName);
      });
    }
    return expenses;
  }, [expenses, userRole, currentEmployee, employees]);

  // Filtered dataset based on tab
  const filteredExpenses = useMemo(() => {
    if (activeTab === 'pending') {
      return visibleExpenses.filter((e) =>
        e.status === 'Pending_Manager' ||
        e.status === 'Pending_Finance' ||
        e.status === 'Pending_Admin' ||
        e.status === 'Draft'
      );
    }
    if (activeTab === 'reimbursed') {
      return visibleExpenses.filter((e) => e.status === 'Reimbursed');
    }
    return visibleExpenses;
  }, [visibleExpenses, activeTab]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const totalClaimed = visibleExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const pendingAmount = visibleExpenses
      .filter((e) => e.status.startsWith('Pending'))
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const reimbursedTotal = visibleExpenses
      .filter((e) => e.status === 'Reimbursed')
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const pendingCount = visibleExpenses.filter((e) => e.status.startsWith('Pending')).length;

    return { totalClaimed, pendingAmount, reimbursedTotal, pendingCount };
  }, [visibleExpenses]);

  // Handle Form Submit with Zod validation
  const handleSubmitClaim = async (e) => {
    e.preventDefault();
    setFormErrors({});

    const parsedAmount = Number(formData.amount);
    const validationResult = expenseClaimSchema.safeParse({
      ...formData,
      amount: parsedAmount,
    });

    if (!validationResult.success) {
      const errMap = {};
      validationResult.error.issues.forEach((issue) => {
        const field = issue.path[0];
        errMap[field] = issue.message;
      });
      setFormErrors(errMap);
      return;
    }

    // The form state is set at mount, which can be before the profile loads (embedded in AIMS).
    const claimantId = (userRole === 'employee' && currentEmployee?.employeeId) || formData.employeeId;
    const emp = employees.find((x) => x.employeeId === claimantId) || currentEmployee;
    let receipt = null;
    if (receiptFile) {
      try {
        receipt = await db.uploadExpenseReceipt(receiptFile, { employeeId: claimantId, fileName: receiptFile.name });
      } catch (err) {
        console.warn('[ExpenseModule] Receipt upload failed:', err);
        toast.error('Receipt Upload Failed', 'Claim not submitted — could not upload receipt. Try again.');
        return;
      }
    }

    const newClaim = {
      employeeId: claimantId,
      employeeName: emp?.name || 'Faculty Member',
      department: emp?.department || 'Academic Faculty',
      title: formData.title.trim(),
      category: formData.category,
      amount: parsedAmount,
      incurredDate: formData.incurredDate,
      merchant: formData.merchant.trim(),
      description: formData.description.trim(),
      receiptUrl: receipt?.downloadUrl || null,
      receiptStoragePath: receipt?.storagePath || null,
      status: 'Pending_Manager', // Enters multi-level approval pipeline
      approvalHistory: [
        {
          action: 'submit',
          actorName: emp?.name || 'Employee',
          actorRole: 'Employee',
          fromStatus: 'None',
          timestamp: new Date().toISOString(),
          comments: 'Submitted new expense claim',
        },
      ],
    };

    setSubmitting(true);
    const prevList = [...expenses];
    const optimisticId = `exp-temp-${Date.now()}`;
    setExpenses([{ id: optimisticId, ...newClaim }, ...prevList]);

    try {
      const saved = await db.addExpense(newClaim);
      setExpenses((curr) => curr.map((c) => (c.id === optimisticId ? saved : c)));
      toast.success('Claim Submitted', `Expense claim for ${formatINR(parsedAmount)} sent to Manager for approval.`);
      setShowSubmitModal(false);
      setFormData({
        employeeId: currentEmployee?.employeeId || employees[0]?.employeeId || 'AMB-001',
        title: '',
        category: 'Travel & Fuel',
        amount: '',
        incurredDate: new Date().toISOString().split('T')[0],
        merchant: '',
        description: '',
      });
      setReceiptFile(null);
      setReceiptError('');
    } catch (err) {
      console.warn('[ExpenseModule] Submit failed:', err);
      setExpenses(prevList);
      toast.error('Submission Failed', err?.message || 'Could not save expense claim to database');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Workflow Action (Approve / Reject / Reimburse)
  const handleExecuteAction = async () => {
    if (!reviewTarget) return;

    setActionProcessing(true);
    const prevList = [...expenses];
    const updated = transitionApproval({
      record: reviewTarget,
      action: reviewAction,
      actorName: currentEmployee?.name || 'Ambrits Administration',
      actorRole: userRole === 'admin' ? 'Director / Admin' : 'Manager',
      comments: reviewComments,
      module: 'expense',
    });

    setExpenses((curr) => curr.map((c) => (c.id === updated.id ? updated : c)));

    try {
      await db.updateExpense(updated.id, updated);
      const actionLabel =
        reviewAction === 'reimburse'
          ? 'Reimbursed & settled'
          : reviewAction === 'approve'
          ? 'Approved'
          : 'Rejected';
      toast.success('Workflow Updated', `Expense ${reviewTarget.title} marked as ${actionLabel}`);
      setReviewTarget(null);
      setReviewComments('');
    } catch (err) {
      console.warn('[ExpenseModule] Action failed:', err);
      setExpenses(prevList);
      toast.error('Action Failed', err?.message || 'Could not update expense in database');
    } finally {
      setActionProcessing(false);
    }
  };

  const handleDraftSubmit = async (record) => {
    setActionProcessing(true);
    const prevList = [...expenses];
    const updated = transitionApproval({
      record,
      action: 'submit',
      actorName: currentEmployee?.name || 'Employee',
      actorRole: 'Employee',
      comments: 'Submitted draft claim',
      module: 'expense',
    });
    setExpenses((curr) => curr.map((c) => (c.id === updated.id ? updated : c)));
    try {
      await db.updateExpense(updated.id, updated);
      toast.success('Claim Submitted', `Draft claim ${record.title} submitted to manager`);
    } catch (err) {
      setExpenses(prevList);
      toast.error('Submission Failed', err?.message || 'Could not submit draft');
    } finally {
      setActionProcessing(false);
    }
  };

  // DataTable Column Definitions
  const columns = [
    {
      key: 'title',
      header: 'Expense & Merchant',
      sortable: true,
      render: (_, r) => (
        <div>
          <strong style={{ color: '#1f2937', display: 'block', fontSize: 13 }}>
            {r.title}{' '}
            {r.receiptUrl && (
              <a href={safeHttpUrl(r.receiptUrl)} target="_blank" rel="noopener noreferrer" title="View Receipt" onClick={(e) => e.stopPropagation()} style={{ color: '#0a4ca3' }}>
                <HrmsIcon name="fileText" size={12} />
              </a>
            )}
          </strong>
          <span style={{ fontSize: 11, color: '#6b7280' }}>
            {r.merchant} • {r.category}
          </span>
        </div>
      ),
    },
    {
      key: 'employeeName',
      header: 'Claimant',
      sortable: true,
      render: (_, r) => (
        <div>
          <span style={{ fontWeight: 600, color: '#1f2937', fontSize: 12 }}>{r.employeeName}</span>
          <div style={{ fontSize: 10, color: '#9ca3af' }}>{r.employeeId} • {r.department}</div>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      sortable: true,
      align: 'right',
      render: (amt) => (
        <span style={{ fontWeight: 700, color: '#1f2937', fontSize: 13 }}>
          {formatINR(amt)}
        </span>
      ),
    },
    {
      key: 'incurredDate',
      header: 'Date Incurred',
      sortable: true,
      render: (d) => (
        <span style={{ fontSize: 12, color: '#4b5563' }}>
          {d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Approval Stage',
      sortable: true,
      render: (status) => {
        const badge = getApprovalBadgeProps(status);
        return (
          <span
            className="hrms-badge"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: badge.bg, color: badge.color, textTransform: 'none' }}
          >
            <HrmsIcon name={badge.icon} size={12} />
            {badge.label}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (_, r) => {
        const isOwner = currentEmployee?.employeeId === r.employeeId;
        const isDraft = r.status === 'Draft';
        const canAct = canUserActOnRecord({
          userRole,
          isDirectManager: userRole === 'manager' || userRole === 'lead',
          currentStatus: r.status,
          module: 'expense',
          record: r,
          currentEmployeeId: currentEmployee?.employeeId,
        });

        // Draft submission for claimant or admin
        if (isDraft) {
          if (isOwner || userRole === 'admin') {
            return (
              <button
                type="button"
                onClick={() => handleDraftSubmit(r)}
                className="hrms-btn-sm btn-primary"
                style={{ padding: '4px 8px', fontSize: 11, background: '#0a4ca3', color: '#fff' }}
                disabled={actionProcessing}
                title="Submit Draft Claim for Approval"
              >
                Submit Claim
              </button>
            );
          }
          return <span style={{ fontSize: 11, color: '#9ca3af' }}>Draft</span>;
        }

        // If user cannot act on this record, display role/status reason
        if (!canAct) {
          return (
            <span style={{ fontSize: 11, color: '#9ca3af', fontStyle: 'italic' }}>
              {isOwner ? 'Your Claim (In Review)' : 'Read-only'}
            </span>
          );
        }

        const isManagerReview = r.status === 'Pending_Manager';
        const isFinanceReview = r.status === 'Pending_Finance' || r.status === 'Pending_Admin' || r.status === 'Pending_HR';
        const isApprovedForPayout = r.status === 'Approved';

        return (
          <div style={{ display: 'inline-flex', gap: 6 }}>
            {isManagerReview && (
              <button
                type="button"
                onClick={() => {
                  setReviewTarget(r);
                  setReviewAction('approve');
                  setReviewComments('');
                }}
                className="hrms-btn-sm btn-pay"
                style={{ padding: '4px 8px', fontSize: 11 }}
                title="Approve as Manager (Advance to Tier 2)"
              >
                Approve
              </button>
            )}

            {isFinanceReview && (
              <button
                type="button"
                onClick={() => {
                  setReviewTarget(r);
                  setReviewAction('approve');
                  setReviewComments('');
                }}
                className="hrms-btn-sm btn-pay"
                style={{ padding: '4px 8px', fontSize: 11, background: '#16a34a', color: '#fff' }}
                title="Final Approval (Finance/Admin)"
              >
                Approve (Final)
              </button>
            )}

            {isApprovedForPayout && (
              <button
                type="button"
                onClick={() => {
                  setReviewTarget(r);
                  setReviewAction('reimburse');
                  setReviewComments(`TXN-EXP-${Date.now().toString().slice(-6)}`);
                }}
                style={{
                  padding: '4px 8px',
                  fontSize: 11,
                  background: '#047857',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 4,
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
                title="Settle & Mark as Reimbursed"
              >
                Reimburse
              </button>
            )}

            {(isManagerReview || isFinanceReview) && (
              <button
                type="button"
                onClick={() => {
                  setReviewTarget(r);
                  setReviewAction('reject');
                  setReviewComments('');
                }}
                className="hrms-btn-sm btn-undo"
                style={{ padding: '4px 8px', fontSize: 11 }}
              >
                Reject
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="hrms-mod-stack">
      {/* Metrics Row — reuses the portal's standard KPI card system */}
      <div className="hrms-grid-4">
        <div className="hrms-kpi-card">
          <div className="hrms-hrdash-kpi-ic" style={{ background: '#eaf1fa', color: '#0a4ca3' }}>
            <HrmsIcon name="banknote" size={18} />
          </div>
          <span className="hrms-kpi-label">Total Expense Claims</span>
          <span className="hrms-kpi-val">{formatINR(metrics.totalClaimed)}</span>
          <span className="hrms-kpi-sub">{expenses.length} claims submitted</span>
        </div>
        <div className="hrms-kpi-card">
          <div className="hrms-hrdash-kpi-ic" style={{ background: '#fef3c7', color: '#d97706' }}>
            <HrmsIcon name="clock" size={18} />
          </div>
          <span className="hrms-kpi-label">Pending Approval (Tier 1 &amp; 2)</span>
          <span className="hrms-kpi-val" style={{ color: '#d97706' }}>{formatINR(metrics.pendingAmount)}</span>
          <span className="hrms-kpi-sub">{metrics.pendingCount} awaiting signoff</span>
        </div>
        <div className="hrms-kpi-card">
          <div className="hrms-hrdash-kpi-ic" style={{ background: '#dcfce7', color: '#16a34a' }}>
            <HrmsIcon name="shieldCheck" size={18} />
          </div>
          <span className="hrms-kpi-label">Total Reimbursed</span>
          <span className="hrms-kpi-val" style={{ color: '#16a34a' }}>{formatINR(metrics.reimbursedTotal)}</span>
          <span className="hrms-kpi-sub">Settled payouts</span>
        </div>
      </div>

      {/* Main Expense Table with Toolbar */}
      <DataTable
        data={filteredExpenses}
        columns={columns}
        searchKeys={['merchant', 'employeeId', 'department']}
        searchPlaceholder="Search title, merchant, claimant..."
        pageSize={8}
        isLoading={loading}
        emptyMessage="No expense claims found matching this view."
        actionSlot={
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" className={`hrms-filter-btn ${activeTab === 'all' ? 'active' : ''}`} onClick={() => setActiveTab('all')}>
              All Claims ({expenses.length})
            </button>
            <button type="button" className={`hrms-filter-btn ${activeTab === 'pending' ? 'active' : ''}`} onClick={() => setActiveTab('pending')}>
              Pending ({metrics.pendingCount})
            </button>
            <button type="button" className={`hrms-filter-btn ${activeTab === 'reimbursed' ? 'active' : ''}`} onClick={() => setActiveTab('reimbursed')}>
              Reimbursed
            </button>

            <button
              type="button"
              className="hrms-btn-sm btn-primary"
              onClick={() => setShowSubmitModal(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, padding: '7px 14px' }}
            >
              <HrmsIcon name="plus" size={13} /> Submit Expense Claim
            </button>
          </div>
        }
      />

      {/* Submit Claim Modal */}
      {showSubmitModal && (
        <div className="hrms-modal-overlay" onClick={() => !submitting && setShowSubmitModal(false)}>
          <div
            className="hrms-modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 560, borderRadius: 12, padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
          >
            <ModalHero
              icon="banknote"
              title="Submit New Expense Claim"
              subtitle="Two-tier approval — manager review, then finance/admin reimbursement."
              onClose={() => setShowSubmitModal(false)}
              closeDisabled={submitting}
            />
            <form onSubmit={handleSubmitClaim} className="hrms-modal-body" style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto' }}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                  Employee Claimant
                </label>
                {userRole === 'employee' ? (
                  <div style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #e5e7eb', background: '#f9fafb', color: '#1f2937', fontWeight: 600 }}>
                    {currentEmployee?.name || 'My Account'} ({currentEmployee?.employeeId || formData.employeeId})
                  </div>
                ) : (
                  <select
                    value={formData.employeeId}
                    onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db' }}
                    disabled={submitting}
                  >
                    {employees.map((emp) => (
                      <option key={emp.employeeId || emp.id} value={emp.employeeId || emp.id}>
                        {emp.name} ({emp.employeeId}) — {emp.department}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                  Expense Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Travel reimbursement for student counseling drive"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    fontSize: 12,
                    borderRadius: 6,
                    border: formErrors.title ? '1.5px solid #dc2626' : '1px solid #d1d5db',
                  }}
                  disabled={submitting}
                />
                {formErrors.title && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>{formErrors.title}</div>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db' }}
                    disabled={submitting}
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      fontSize: 12,
                      borderRadius: 6,
                      border: formErrors.amount ? '1.5px solid #dc2626' : '1px solid #d1d5db',
                    }}
                    disabled={submitting}
                  />
                  {formErrors.amount && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>{formErrors.amount}</div>}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                    Date Incurred *
                  </label>
                  <input
                    type="date"
                    value={formData.incurredDate}
                    onChange={(e) => setFormData({ ...formData, incurredDate: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db' }}
                    disabled={submitting}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                    Merchant / Vendor *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Uber / Fuel Station / Amazon"
                    value={formData.merchant}
                    onChange={(e) => setFormData({ ...formData, merchant: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      fontSize: 12,
                      borderRadius: 6,
                      border: formErrors.merchant ? '1.5px solid #dc2626' : '1px solid #d1d5db',
                    }}
                    disabled={submitting}
                  />
                  {formErrors.merchant && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>{formErrors.merchant}</div>}
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                  Description / Justification
                </label>
                <textarea
                  rows={2}
                  placeholder="Additional context or purpose for this institute expense..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db', resize: 'vertical' }}
                  disabled={submitting}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                  Receipt / Bill (image or PDF, max 5MB)
                </label>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  disabled={submitting}
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setReceiptError('');
                    if (!file) { setReceiptFile(null); return; }
                    if (file.size > 5 * 1024 * 1024) {
                      setReceiptError('File too large — max 5MB.');
                      e.target.value = '';
                      setReceiptFile(null);
                      return;
                    }
                    if (!/^image\/|^application\/pdf$/.test(file.type)) {
                      setReceiptError('Only images or PDF files are allowed.');
                      e.target.value = '';
                      setReceiptFile(null);
                      return;
                    }
                    setReceiptFile(file);
                  }}
                  style={{ width: '100%', fontSize: 12 }}
                />
                {receiptError && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>{receiptError}</div>}
                {receiptFile && !receiptError && (
                  <div style={{ fontSize: 11, color: '#16a34a', marginTop: 2 }}>{receiptFile.name} selected</div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  disabled={submitting}
                  className="hrms-btn-sm btn-print"
                  style={{ padding: '8px 14px', fontSize: 12 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="hrms-btn-primary"
                  style={{ padding: '8px 16px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  {submitting ? 'Submitting...' : 'Submit Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review & Approval Modal */}
      {reviewTarget && (
        <div className="hrms-modal-overlay" onClick={() => !actionProcessing && setReviewTarget(null)}>
          <div
            className="hrms-modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 460, borderRadius: 10, padding: 24 }}
          >
            <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700, color: '#1f2937' }}>
              {reviewAction === 'reimburse'
                ? 'Settle & Reimburse Expense'
                : reviewAction === 'approve'
                ? 'Approve Expense Claim'
                : 'Reject Expense Claim'}
            </h3>

            <div style={{ background: '#f9fafb', padding: '12px 14px', borderRadius: 6, marginBottom: 14, fontSize: 12 }}>
              <div style={{ fontWeight: 600, color: '#1f2937' }}>{reviewTarget.title}</div>
              <div style={{ color: '#6b7280', marginTop: 2 }}>
                Claimant: {reviewTarget.employeeName} ({reviewTarget.employeeId}) • {formatINR(reviewTarget.amount)}
              </div>
              <div style={{ color: '#6b7280', marginTop: 2 }}>
                Current Stage: <span style={{ fontWeight: 600 }}>{reviewTarget.status}</span>
              </div>
              <div style={{ marginTop: 6 }}>
                {reviewTarget.receiptUrl ? (
                  <a href={safeHttpUrl(reviewTarget.receiptUrl)} target="_blank" rel="noopener noreferrer" style={{ color: '#0a4ca3', fontWeight: 600, fontSize: 11 }}>
                    View Receipt →
                  </a>
                ) : (
                  <span style={{ color: '#dc2626', fontSize: 11, fontWeight: 600 }}>No receipt attached</span>
                )}
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                {reviewAction === 'reimburse' ? 'Payment Reference / Transaction ID' : 'Reviewer Remarks'}
              </label>
              <input
                type="text"
                placeholder={reviewAction === 'reimburse' ? 'e.g. TXN-UPI-9848123' : 'Optional notes for audit log'}
                value={reviewComments}
                onChange={(e) => setReviewComments(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db' }}
                disabled={actionProcessing}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                disabled={actionProcessing}
                className="hrms-btn-sm btn-print"
                style={{ padding: '8px 14px', fontSize: 12 }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteAction}
                disabled={actionProcessing}
                className={reviewAction === 'reject' ? 'hrms-btn-sm btn-undo' : 'hrms-btn-sm btn-pay'}
                style={{ padding: '8px 16px', fontSize: 12, fontWeight: 600 }}
              >
                {actionProcessing
                  ? 'Processing...'
                  : reviewAction === 'reimburse'
                  ? 'Confirm Reimbursement'
                  : reviewAction === 'approve'
                  ? 'Confirm Approval'
                  : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
