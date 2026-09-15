import React, { useState, useEffect, useMemo } from 'react';
import { z } from 'zod';
import HrmsIcon from '../common/HrmsIcon';
import DataTable from '../common/DataTable';
import { db } from '../../services/HrmsDataAdapter';
import { toast } from '../../../../components/Toast';

const goalSchema = z.object({
  title: z.string().trim().min(3, 'Goal title must be at least 3 characters'),
  category: z.enum(['Academic Excellence', 'Student Success', 'Punctuality & Presence', 'Operations', 'Admissions']),
  targetMetric: z.string().trim().min(2, 'Target metric is required'),
  weightage: z.number().min(1).max(100, 'Weightage must be between 1% and 100%'),
  dueDate: z.string().min(1, 'Target date is required'),
});

const appraisalSchema = z.object({
  rating: z.number().min(1).max(5, 'Rating must be between 1 and 5'),
  feedback: z.string().trim().min(5, 'Review feedback must be at least 5 characters'),
  recommendation: z.enum(['Increment', 'Promotion', 'Confirmation', 'Training Required', 'Retain Current']),
});

const INITIAL_DEMO_GOALS = [
  {
    id: 'GOAL-01',
    employeeId: 'AMB-002',
    employeeName: 'AL Hannan',
    title: 'Achieve 85% Student IELTS Band 7.5+ Qualifier Rate',
    category: 'Academic Excellence',
    targetMetric: '85% Band 7.5+',
    currentProgress: 88,
    weightage: 40,
    status: 'Ahead',
    dueDate: '2026-12-31',
  },
  {
    id: 'GOAL-02',
    employeeId: 'AMB-001',
    employeeName: 'Habiba',
    title: 'Admissions Inquiry-to-Enrollment Conversion Rate',
    category: 'Admissions',
    targetMetric: '70% Conversion',
    currentProgress: 74,
    weightage: 35,
    status: 'Ahead',
    dueDate: '2026-09-30',
  },
  {
    id: 'GOAL-03',
    employeeId: 'AMB-004',
    employeeName: 'SYID',
    title: 'Canada / UK University Visa Filing Documentation SOP',
    category: 'Operations',
    targetMetric: '100% Visa Filing Audit Clean',
    currentProgress: 60,
    weightage: 25,
    status: 'On Track',
    dueDate: '2026-10-15',
  },
  {
    id: 'GOAL-04',
    employeeId: 'AMB-005',
    employeeName: 'Sabita',
    title: 'Campus Facility Cleanliness & Sanitization Readiness',
    category: 'Operations',
    targetMetric: 'Daily 9:00 AM Audit Pass',
    currentProgress: 95,
    weightage: 50,
    status: 'Completed',
    dueDate: '2026-12-31',
  },
];

const INITIAL_DEMO_APPRAISALS = [
  {
    id: 'APP-01',
    cycle: 'Annual Appraisal 2026',
    employeeId: 'AMB-002',
    employeeName: 'AL Hannan',
    designation: 'Student Counselor & Admissions Lead',
    selfRating: 4.5,
    managerRating: 4.8,
    finalScore: 94,
    status: 'Finalized',
    recommendation: 'Increment',
    feedback: 'Exceptional counseling conversions and high student trust score throughout the year.',
    reviewedAt: '2026-08-15',
  },
  {
    id: 'APP-02',
    cycle: 'Annual Appraisal 2026',
    employeeId: 'AMB-QRGM',
    employeeName: 'Habiba',
    designation: 'Senior Counselor',
    selfRating: 4.0,
    managerRating: 4.5,
    finalScore: 90,
    status: 'Manager_Review',
    recommendation: 'Promotion',
    feedback: 'Consistent dedication, excellent IELTS batch pass rates and dependable shift adherence.',
    reviewedAt: '2026-08-20',
  },
];

export default function PerformanceModule({ employees = [], currentEmployee = null, userRole = 'admin' }) {
  const [activeTab, setActiveTab] = useState('goals'); // 'goals' | 'kpis' | 'appraisals'
  const [goals, setGoals] = useState(INITIAL_DEMO_GOALS);
  const [appraisals, setAppraisals] = useState(INITIAL_DEMO_APPRAISALS);
  const [loading, setLoading] = useState(false);

  // Goal Modal State
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [goalForm, setGoalForm] = useState({
    employeeId: currentEmployee?.employeeId || employees[0]?.employeeId || 'AMB-001',
    title: '',
    category: 'Academic Excellence',
    targetMetric: '',
    weightage: 30,
    dueDate: new Date().toISOString().split('T')[0],
  });
  const [goalErrors, setGoalErrors] = useState({});
  const [isSubmittingGoal, setIsSubmittingGoal] = useState(false);

  // Progress Update Modal
  const [progressTarget, setProgressTarget] = useState(null);
  const [newProgress, setNewProgress] = useState(0);

  // Appraisal Review Modal
  const [showAppraisalModal, setShowAppraisalModal] = useState(false);
  const [appraisalForm, setAppraisalForm] = useState({
    employeeId: employees[0]?.employeeId || 'AMB-001',
    cycle: 'Annual Appraisal 2026',
    rating: 5,
    feedback: '',
    recommendation: 'Increment',
  });
  const [appraisalErrors, setAppraisalErrors] = useState({});
  const [isSubmittingAppraisal, setIsSubmittingAppraisal] = useState(false);

  // Live-subscribe to goals; one-time fetch for reviews
  useEffect(() => {
    let active = true;
    setLoading(true);
    const unsubscribe = db.subscribeToPerformanceGoals
      ? db.subscribeToPerformanceGoals((data) => {
          setGoals(data || []);
          setLoading(false);
        })
      : (() => { setLoading(false); return () => {}; })();

    if (db.getPerformanceReviews) {
      db.getPerformanceReviews().then((remoteReviews) => {
        if (active && Array.isArray(remoteReviews) && remoteReviews.length > 0) {
          setAppraisals(remoteReviews);
        }
      }).catch(err => console.warn('[PerformanceModule] Reviews load notice:', err));
    }

    return () => { active = false; unsubscribe && unsubscribe(); };
  }, []);

  // Role-based visibility scoping:
  // - 'employee': sees only their own goals and reviews
  // - 'manager': sees team subordinates' goals & reviews + their own
  // - 'admin': sees all goals & reviews
  const visibleGoals = useMemo(() => {
    if (!Array.isArray(goals)) return [];
    if (userRole === 'employee') {
      const myId = String(currentEmployee?.employeeId || currentEmployee?.id || '').trim().toLowerCase();
      const myName = String(currentEmployee?.name || '').trim().toLowerCase();
      return goals.filter(g => {
        const empId = String(g.employeeId || '').trim().toLowerCase();
        const empName = String(g.employeeName || '').trim().toLowerCase();
        return (myId && empId === myId) || (myName && empName === myName);
      });
    }
    if (userRole === 'manager') {
      const myName = String(currentEmployee?.name || '').trim().toLowerCase();
      const myId = String(currentEmployee?.employeeId || currentEmployee?.id || '').trim().toLowerCase();
      const teamEmpIds = new Set(
        employees
          .filter(emp => {
            const mgr = String(emp.manager || emp.manager?.name || '').trim().toLowerCase();
            return mgr && (mgr === myName || mgr.includes(myName));
          })
          .map(emp => String(emp.employeeId || emp.id || '').trim().toLowerCase())
      );
      if (myId) teamEmpIds.add(myId);
      return goals.filter(g => {
        const targetId = String(g.employeeId || '').trim().toLowerCase();
        const targetName = String(g.employeeName || '').trim().toLowerCase();
        return teamEmpIds.has(targetId) || (myName && targetName === myName);
      });
    }
    return goals;
  }, [goals, userRole, currentEmployee, employees]);

  const visibleAppraisals = useMemo(() => {
    if (!Array.isArray(appraisals)) return [];
    if (userRole === 'employee') {
      const myId = String(currentEmployee?.employeeId || currentEmployee?.id || '').trim().toLowerCase();
      const myName = String(currentEmployee?.name || '').trim().toLowerCase();
      return appraisals.filter(a => {
        const empId = String(a.employeeId || '').trim().toLowerCase();
        const empName = String(a.employeeName || '').trim().toLowerCase();
        return (myId && empId === myId) || (myName && empName === myName);
      });
    }
    if (userRole === 'manager') {
      const myName = String(currentEmployee?.name || '').trim().toLowerCase();
      const myId = String(currentEmployee?.employeeId || currentEmployee?.id || '').trim().toLowerCase();
      const teamEmpIds = new Set(
        employees
          .filter(emp => {
            const mgr = String(emp.manager || emp.manager?.name || '').trim().toLowerCase();
            return mgr && (mgr === myName || mgr.includes(myName));
          })
          .map(emp => String(emp.employeeId || emp.id || '').trim().toLowerCase())
      );
      if (myId) teamEmpIds.add(myId);
      return appraisals.filter(a => {
        const targetId = String(a.employeeId || '').trim().toLowerCase();
        const targetName = String(a.employeeName || '').trim().toLowerCase();
        return teamEmpIds.has(targetId) || (myName && targetName === myName);
      });
    }
    return appraisals;
  }, [appraisals, userRole, currentEmployee, employees]);

  // Save Goal
  const handleSaveGoal = async (e) => {
    e.preventDefault();
    setGoalErrors({});

    const validation = goalSchema.safeParse({
      ...goalForm,
      weightage: Number(goalForm.weightage),
    });

    if (!validation.success) {
      const errs = {};
      validation.error.issues.forEach((i) => {
        errs[i.path[0]] = i.message;
      });
      setGoalErrors(errs);
      return;
    }

    const targetEmpId = userRole === 'employee' && (currentEmployee?.employeeId || currentEmployee?.id)
      ? (currentEmployee?.employeeId || currentEmployee?.id)
      : goalForm.employeeId;
    const emp = employees.find((x) => (x.employeeId || x.id) === targetEmpId) || currentEmployee;
    const goalPayload = {
      employeeId: targetEmpId,
      employeeName: emp?.name || 'Staff Member',
      title: goalForm.title.trim(),
      category: goalForm.category,
      targetMetric: goalForm.targetMetric.trim(),
      weightage: Number(goalForm.weightage),
      currentProgress: 0,
      status: 'On Track',
      dueDate: goalForm.dueDate,
    };

    setIsSubmittingGoal(true);
    const prevGoals = [...goals];
    const tempId = `GOAL-${Date.now()}`;
    setGoals([{ id: tempId, ...goalPayload }, ...prevGoals]);

    try {
      if (db.addPerformanceGoal) {
        const saved = await db.addPerformanceGoal(goalPayload);
        setGoals((curr) => curr.map((g) => (g.id === tempId ? saved : g)));
      }
      toast.success('Goal Added', `Performance goal "${goalPayload.title}" established for ${goalPayload.employeeName}`);
      setShowGoalModal(false);
      setGoalForm({
        employeeId: currentEmployee?.employeeId || employees[0]?.employeeId || 'AMB-001',
        title: '',
        category: 'Academic Excellence',
        targetMetric: '',
        weightage: 30,
        dueDate: new Date().toISOString().split('T')[0],
      });
    } catch (err) {
      setGoals(prevGoals);
      toast.error('Save Failed', err?.message || 'Could not save performance goal');
    } finally {
      setIsSubmittingGoal(false);
    }
  };

  // Update Goal Progress
  const handleUpdateProgress = async () => {
    if (!progressTarget) return;
    const prevGoals = [...goals];
    const updatedStatus =
      newProgress >= 100 ? 'Completed' : newProgress >= 70 ? 'Ahead' : newProgress >= 40 ? 'On Track' : 'Behind';

    setGoals((curr) =>
      curr.map((g) =>
        g.id === progressTarget.id ? { ...g, currentProgress: newProgress, status: updatedStatus } : g
      )
    );

    try {
      if (db.updatePerformanceGoal) {
        await db.updatePerformanceGoal(progressTarget.id, { currentProgress: newProgress, status: updatedStatus });
      }
      toast.success('Progress Updated', `Updated progress for ${progressTarget.title} to ${newProgress}%`);
      setProgressTarget(null);
    } catch (err) {
      setGoals(prevGoals);
      toast.error('Update Failed', err?.message || 'Could not update goal progress');
    }
  };

  // Submit Appraisal Review
  const handleSubmitAppraisal = async (e) => {
    e.preventDefault();
    setAppraisalErrors({});

    const validation = appraisalSchema.safeParse({
      rating: Number(appraisalForm.rating),
      feedback: appraisalForm.feedback,
      recommendation: appraisalForm.recommendation,
    });

    if (!validation.success) {
      const errs = {};
      validation.error.issues.forEach((i) => {
        errs[i.path[0]] = i.message;
      });
      setAppraisalErrors(errs);
      return;
    }

    const emp = employees.find((x) => x.employeeId === appraisalForm.employeeId) || currentEmployee;
    const finalScore = Math.round(Number(appraisalForm.rating) * 20); // Scale to 100
    const reviewPayload = {
      cycle: appraisalForm.cycle,
      employeeId: appraisalForm.employeeId,
      employeeName: emp?.name || 'Staff Member',
      designation: emp?.designation || emp?.role || 'Academic Staff',
      selfRating: 4.0,
      managerRating: Number(appraisalForm.rating),
      finalScore,
      status: 'Finalized',
      recommendation: appraisalForm.recommendation,
      feedback: appraisalForm.feedback.trim(),
      reviewedAt: new Date().toISOString().split('T')[0],
      reviewer: currentEmployee?.name || 'Academic Director',
    };

    setIsSubmittingAppraisal(true);
    const prevList = [...appraisals];
    const tempId = `APP-${Date.now()}`;
    setAppraisals([{ id: tempId, ...reviewPayload }, ...prevList]);

    try {
      if (db.submitAppraisalReview) {
        const saved = await db.submitAppraisalReview(reviewPayload);
        setAppraisals((curr) => curr.map((a) => (a.id === tempId ? saved : a)));
      }
      toast.success('Appraisal Finalized', `Completed performance review for ${reviewPayload.employeeName} (Score: ${finalScore}/100)`);
      setShowAppraisalModal(false);
      setAppraisalForm({
        employeeId: employees[0]?.employeeId || 'AMB-001',
        cycle: 'Annual Appraisal 2026',
        rating: 5,
        feedback: '',
        recommendation: 'Increment',
      });
    } catch (err) {
      setAppraisals(prevList);
      toast.error('Appraisal Failed', err?.message || 'Could not save appraisal review');
    } finally {
      setIsSubmittingAppraisal(false);
    }
  };

  // DataTable Goal Columns
  const goalColumns = [
    {
      key: 'title',
      header: 'Goal & Target Metric',
      sortable: true,
      render: (_, g) => (
        <div>
          <strong style={{ color: '#0f172a', display: 'block', fontSize: 13 }}>{g.title}</strong>
          <span style={{ fontSize: 11, color: '#64748b' }}>
            Target: <strong>{g.targetMetric}</strong> • Category: {g.category}
          </span>
        </div>
      ),
    },
    {
      key: 'employeeName',
      header: 'Assignee',
      sortable: true,
      render: (_, g) => (
        <div>
          <span style={{ fontWeight: 600, color: '#1e293b', fontSize: 12 }}>{g.employeeName}</span>
          <div style={{ fontSize: 10, color: '#94a3b8' }}>{g.employeeId}</div>
        </div>
      ),
    },
    {
      key: 'currentProgress',
      header: 'Progress',
      sortable: true,
      render: (val, g) => (
        <div style={{ minWidth: 120 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, marginBottom: 3 }}>
            <span>{val}%</span>
            <span style={{ color: '#64748b', fontWeight: 500 }}>Weight: {g.weightage}%</span>
          </div>
          <div style={{ background: '#e2e8f0', borderRadius: 4, height: 6, overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.min(100, val)}%`,
                height: '100%',
                background: val >= 100 ? '#16a34a' : val >= 70 ? '#2563eb' : val >= 40 ? '#f59e0b' : '#dc2626',
              }}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (s) => {
        const bg = s === 'Completed' ? '#dcfce7' : s === 'Ahead' ? '#dbeafe' : s === 'On Track' ? '#fef3c7' : '#fee2e2';
        const fg = s === 'Completed' ? '#16a34a' : s === 'Ahead' ? '#2563eb' : s === 'On Track' ? '#d97706' : '#dc2626';
        return (
          <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: bg, color: fg }}>
            {s}
          </span>
        );
      },
    },
    {
      key: 'dueDate',
      header: 'Target Date',
      sortable: true,
      render: (d) => (
        <span style={{ fontSize: 11, color: '#64748b' }}>
          {d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (_, g) => (
        <button
          type="button"
          onClick={() => {
            setProgressTarget(g);
            setNewProgress(g.currentProgress);
          }}
          className="hrms-btn-secondary"
          style={{ padding: '4px 8px', fontSize: 11 }}
        >
          Update %
        </button>
      ),
    },
  ];

  // Appraisal Columns
  const appraisalColumns = [
    {
      key: 'employeeName',
      header: 'Employee & Role',
      sortable: true,
      render: (_, a) => (
        <div>
          <strong style={{ color: '#0f172a', display: 'block', fontSize: 13 }}>{a.employeeName}</strong>
          <span style={{ fontSize: 11, color: '#64748b' }}>{a.designation} • {a.employeeId}</span>
        </div>
      ),
    },
    {
      key: 'cycle',
      header: 'Review Cycle',
      sortable: true,
      render: (c) => <span style={{ fontSize: 12, fontWeight: 600, color: '#334155' }}>{c}</span>,
    },
    {
      key: 'finalScore',
      header: 'Performance Score',
      sortable: true,
      render: (score, a) => (
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: score >= 90 ? '#16a34a' : score >= 75 ? '#2563eb' : '#d97706' }}>
            {score} / 100
          </div>
          <div style={{ fontSize: 10, color: '#64748b' }}>
            Self: {a.selfRating}★ • Mgr: {a.managerRating}★
          </div>
        </div>
      ),
    },
    {
      key: 'recommendation',
      header: 'Recommendation',
      sortable: true,
      render: (rec) => (
        <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: '#ede9fe', color: '#7c3aed' }}>
          {rec}
        </span>
      ),
    },
    {
      key: 'feedback',
      header: 'Reviewer Feedback',
      render: (fb) => (
        <span style={{ fontSize: 11, color: '#475569', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {fb}
        </span>
      ),
    },
  ];

  return (
    <div className="hrms-section">
      {/* Tab Switcher & Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'inline-flex', background: '#f1f5f9', borderRadius: 6, padding: 3 }}>
          <button
            type="button"
            onClick={() => setActiveTab('goals')}
            style={{
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 600,
              border: 'none',
              borderRadius: 5,
              background: activeTab === 'goals' ? '#fff' : 'transparent',
              color: activeTab === 'goals' ? '#0f172a' : '#64748b',
              cursor: 'pointer',
              boxShadow: activeTab === 'goals' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
            }}
          >
            Goals & OKRs ({visibleGoals.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('kpis')}
            style={{
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 600,
              border: 'none',
              borderRadius: 5,
              background: activeTab === 'kpis' ? '#fff' : 'transparent',
              color: activeTab === 'kpis' ? '#0f172a' : '#64748b',
              cursor: 'pointer',
              boxShadow: activeTab === 'kpis' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
            }}
          >
            Departmental KPIs
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('appraisals')}
            style={{
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 600,
              border: 'none',
              borderRadius: 5,
              background: activeTab === 'appraisals' ? '#fff' : 'transparent',
              color: activeTab === 'appraisals' ? '#0f172a' : '#64748b',
              cursor: 'pointer',
              boxShadow: activeTab === 'appraisals' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
            }}
          >
            Appraisal Cycles ({visibleAppraisals.length})
          </button>
        </div>

        <div>
          {activeTab === 'goals' && (
            <button
              type="button"
              className="hrms-btn-primary"
              onClick={() => setShowGoalModal(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '7px 14px' }}
            >
              <HrmsIcon name="plus" size={14} /> Establish New Goal
            </button>
          )}
          {activeTab === 'appraisals' && userRole !== 'employee' && (
            <button
              type="button"
              className="hrms-btn-primary"
              onClick={() => setShowAppraisalModal(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '7px 14px' }}
            >
              <HrmsIcon name="star" size={14} /> Conduct Appraisal Review
            </button>
          )}
        </div>
      </div>

      {/* Tab Content: Goals */}
      {activeTab === 'goals' && (
        <DataTable
          data={visibleGoals}
          columns={goalColumns}
          searchable
          searchPlaceholder="Search performance goals or staff..."
          pageSize={8}
          loading={loading}
          emptyMessage="No active performance goals found."
        />
      )}

      {/* Tab Content: Departmental KPIs */}
      {activeTab === 'kpis' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          <div className="hrms-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 6, background: '#dbeafe', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <HrmsIcon name="bookOpen" size={16} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Academic Faculty KPIs</h4>
                <span style={{ fontSize: 11, color: '#64748b' }}>Teaching & IELTS Score Delivery</span>
              </div>
            </div>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span>IELTS Band 7.5+ Qualifier Rate</span>
                  <strong>85% Target (88% Actual)</strong>
                </div>
                <div style={{ height: 6, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: '88%', height: '100%', background: '#16a34a' }} />
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span>Punctuality & Shift Attendance</span>
                  <strong>95% Target (94% Actual)</strong>
                </div>
                <div style={{ height: 6, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: '94%', height: '100%', background: '#2563eb' }} />
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span>Student Feedback Rating</span>
                  <strong>4.5★ Target (4.7★ Actual)</strong>
                </div>
                <div style={{ height: 6, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: '94%', height: '100%', background: '#7c3aed' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="hrms-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 6, background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <HrmsIcon name="users" size={16} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Admissions & Counseling</h4>
                <span style={{ fontSize: 11, color: '#64748b' }}>Walk-in Conversion & Enrollments</span>
              </div>
            </div>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span>Walk-in Conversion Rate</span>
                  <strong>70% Target (74% Actual)</strong>
                </div>
                <div style={{ height: 6, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: '74%', height: '100%', background: '#16a34a' }} />
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span>Monthly Enrollment Quota</span>
                  <strong>40 Students (42 Actual)</strong>
                </div>
                <div style={{ height: 6, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: '100%', height: '100%', background: '#16a34a' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="hrms-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 6, background: '#ede9fe', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <HrmsIcon name="building" size={16} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Campus Operations</h4>
                <span style={{ fontSize: 11, color: '#64748b' }}>Uptime, Asset Care & Facilities</span>
              </div>
            </div>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span>Classroom Hardware & Wi-Fi Uptime</span>
                  <strong>99% Target (99.5% Actual)</strong>
                </div>
                <div style={{ height: 6, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: '99%', height: '100%', background: '#16a34a' }} />
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span>Asset Maintenance Audit</span>
                  <strong>100% Pass</strong>
                </div>
                <div style={{ height: 6, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: '100%', height: '100%', background: '#16a34a' }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Appraisals */}
      {activeTab === 'appraisals' && (
        <DataTable
          data={visibleAppraisals}
          columns={appraisalColumns}
          searchable
          searchPlaceholder="Search appraisal records, employees, recommendations..."
          pageSize={8}
          loading={loading}
          emptyMessage="No appraisal reviews conducted yet."
        />
      )}

      {/* Establish Goal Modal */}
      {showGoalModal && (
        <div className="hrms-modal-overlay" onClick={() => !isSubmittingGoal && setShowGoalModal(false)}>
          <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480, padding: 24, borderRadius: 10 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Establish New Performance Goal</h3>
            <form onSubmit={handleSaveGoal}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Assignee</label>
                {userRole === 'employee' ? (
                  <div style={{ padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 600, color: '#0f172a' }}>
                    {currentEmployee?.name || 'Self'} ({currentEmployee?.employeeId || goalForm.employeeId}) {currentEmployee?.department ? `— ${currentEmployee.department}` : ''}
                  </div>
                ) : (
                  <select
                    value={goalForm.employeeId}
                    onChange={(e) => setGoalForm({ ...goalForm, employeeId: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #cbd5e1' }}
                    disabled={isSubmittingGoal}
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
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Goal Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Deliver 90% student pass rate in IELTS Speaking"
                  value={goalForm.title}
                  onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: goalErrors.title ? '1.5px solid #dc2626' : '1px solid #cbd5e1' }}
                  disabled={isSubmittingGoal}
                />
                {goalErrors.title && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>{goalErrors.title}</div>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Category</label>
                  <select
                    value={goalForm.category}
                    onChange={(e) => setGoalForm({ ...goalForm, category: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #cbd5e1' }}
                    disabled={isSubmittingGoal}
                  >
                    <option value="Academic Excellence">Academic Excellence</option>
                    <option value="Student Success">Student Success</option>
                    <option value="Punctuality & Presence">Punctuality & Presence</option>
                    <option value="Operations">Operations</option>
                    <option value="Admissions">Admissions</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Target Metric *</label>
                  <input
                    type="text"
                    placeholder="e.g. 90% Pass Rate"
                    value={goalForm.targetMetric}
                    onChange={(e) => setGoalForm({ ...goalForm, targetMetric: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: goalErrors.targetMetric ? '1.5px solid #dc2626' : '1px solid #cbd5e1' }}
                    disabled={isSubmittingGoal}
                  />
                  {goalErrors.targetMetric && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>{goalErrors.targetMetric}</div>}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Weightage (%)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={goalForm.weightage}
                    onChange={(e) => setGoalForm({ ...goalForm, weightage: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #cbd5e1' }}
                    disabled={isSubmittingGoal}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Target Due Date</label>
                  <input
                    type="date"
                    value={goalForm.dueDate}
                    onChange={(e) => setGoalForm({ ...goalForm, dueDate: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #cbd5e1' }}
                    disabled={isSubmittingGoal}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setShowGoalModal(false)} disabled={isSubmittingGoal} className="hrms-btn-secondary" style={{ padding: '8px 14px', fontSize: 12 }}>Cancel</button>
                <button type="submit" disabled={isSubmittingGoal} className="hrms-btn-primary" style={{ padding: '8px 16px', fontSize: 12 }}>{isSubmittingGoal ? 'Saving...' : 'Establish Goal'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Progress Modal */}
      {progressTarget && (
        <div className="hrms-modal-overlay" onClick={() => setProgressTarget(null)}>
          <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 380, padding: 20, borderRadius: 10 }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 700 }}>Update Goal Progress</h4>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 14 }}>{progressTarget.title} ({progressTarget.employeeName})</div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 700, marginBottom: 6 }}>
                <span>Progress:</span>
                <span style={{ color: '#2563eb' }}>{newProgress}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={newProgress}
                onChange={(e) => setNewProgress(Number(e.target.value))}
                style={{ width: '100%', cursor: 'pointer' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={() => setProgressTarget(null)} className="hrms-btn-secondary" style={{ padding: '6px 12px', fontSize: 12 }}>Cancel</button>
              <button type="button" onClick={handleUpdateProgress} className="hrms-btn-primary" style={{ padding: '6px 14px', fontSize: 12 }}>Save Progress</button>
            </div>
          </div>
        </div>
      )}

      {/* Conduct Appraisal Modal */}
      {showAppraisalModal && (
        <div className="hrms-modal-overlay" onClick={() => !isSubmittingAppraisal && setShowAppraisalModal(false)}>
          <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500, padding: 24, borderRadius: 10 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>Conduct Performance Appraisal Review</h3>
            <form onSubmit={handleSubmitAppraisal}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Employee under Review</label>
                <select
                  value={appraisalForm.employeeId}
                  onChange={(e) => setAppraisalForm({ ...appraisalForm, employeeId: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #cbd5e1' }}
                  disabled={isSubmittingAppraisal}
                >
                  {employees.map((emp) => (
                    <option key={emp.employeeId || emp.id} value={emp.employeeId || emp.id}>
                      {emp.name} ({emp.employeeId}) — {emp.designation || emp.role}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Appraisal Cycle</label>
                  <select
                    value={appraisalForm.cycle}
                    onChange={(e) => setAppraisalForm({ ...appraisalForm, cycle: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #cbd5e1' }}
                    disabled={isSubmittingAppraisal}
                  >
                    <option value="Annual Appraisal 2026">Annual Appraisal 2026</option>
                    <option value="Mid-Year Review Q2 2026">Mid-Year Review Q2 2026</option>
                    <option value="Probation Confirmation Review">Probation Confirmation Review</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Manager Rating (1-5★)</label>
                  <select
                    value={appraisalForm.rating}
                    onChange={(e) => setAppraisalForm({ ...appraisalForm, rating: Number(e.target.value) })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #cbd5e1' }}
                    disabled={isSubmittingAppraisal}
                  >
                    <option value={5}>5★ — Outstanding / Exceeds Expectations</option>
                    <option value={4}>4★ — Consistently Meets & Exceeds</option>
                    <option value={3}>3★ — Meets Job Expectations</option>
                    <option value={2}>2★ — Needs Improvement</option>
                    <option value={1}>1★ — Unsatisfactory</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Outcome Recommendation</label>
                <select
                  value={appraisalForm.recommendation}
                  onChange={(e) => setAppraisalForm({ ...appraisalForm, recommendation: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #cbd5e1' }}
                  disabled={isSubmittingAppraisal}
                >
                  <option value="Increment">Salary Increment & Merit Bonus</option>
                  <option value="Promotion">Designation Promotion & Increment</option>
                  <option value="Confirmation">Probation Confirmation</option>
                  <option value="Retain Current">Retain Current Compensation</option>
                  <option value="Training Required">Performance Improvement Plan (PIP)</option>
                </select>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#334155', marginBottom: 4 }}>Review Feedback & Strengths *</label>
                <textarea
                  rows={3}
                  placeholder="Detailed appraisal notes on contributions, teaching excellence, and goals for next cycle..."
                  value={appraisalForm.feedback}
                  onChange={(e) => setAppraisalForm({ ...appraisalForm, feedback: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: appraisalErrors.feedback ? '1.5px solid #dc2626' : '1px solid #cbd5e1', resize: 'vertical' }}
                  disabled={isSubmittingAppraisal}
                />
                {appraisalErrors.feedback && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>{appraisalErrors.feedback}</div>}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setShowAppraisalModal(false)} disabled={isSubmittingAppraisal} className="hrms-btn-secondary" style={{ padding: '8px 14px', fontSize: 12 }}>Cancel</button>
                <button type="submit" disabled={isSubmittingAppraisal} className="hrms-btn-primary" style={{ padding: '8px 16px', fontSize: 12 }}>{isSubmittingAppraisal ? 'Finalizing...' : 'Finalize Appraisal'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
