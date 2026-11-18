import React, { useState, useEffect, useMemo } from 'react';
import { z } from 'zod';
import HrmsIcon from '../common/HrmsIcon';
import ModalHero from '../common/ModalHero';
import DataTable from '../common/DataTable';
import { db } from '../../services/HrmsDataAdapter';
import { ownIds, isInactiveEmployee } from '../../services/hrmsAccountUtils';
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

// ponytail: monthly admissions target is a flat constant; move to hrms_settings
// if the client ever wants to change it without a deploy.
const ENROLLMENT_TARGET = 40;

// One KPI bar. value === null means the source has no data yet — we show "—"
// rather than inventing a number.
function KpiBar({ label, value, target, unit = '%', color = '#0a4ca3', note }) {
  const hasValue = value !== null && value !== undefined;
  const pct = hasValue ? Math.max(0, Math.min(100, unit === '%' ? value : (target ? (value / target) * 100 : 0))) : 0;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
        <span>{label}</span>
        <strong>
          {hasValue
            ? (unit === '%' ? `${value}%` : `${value}${unit}`) + (target ? ` of ${target}${unit === '%' ? '%' : unit} target` : '')
            : '—'}
        </strong>
      </div>
      <div style={{ height: 6, background: '#e5e7eb', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: hasValue ? color : '#d1d5db' }} />
      </div>
      {!hasValue && note && <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 2 }}>{note}</div>}
    </div>
  );
}

export default function PerformanceModule({ employees = [], currentEmployee = null, userRole = 'admin', attendanceRegister = [] }) {
  const [activeTab, setActiveTab] = useState('goals'); // 'goals' | 'kpis' | 'appraisals' | 'attendance'
  const [goals, setGoals] = useState([]);
  const [appraisals, setAppraisals] = useState([]);
  const [loading, setLoading] = useState(false);

  // Goal Modal State
  const [showGoalModal, setShowGoalModal] = useState(false);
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

  // Live-subscribe to goals; one-time fetch for reviews. Reviews share
  // hrms_appraisals with salary hikes, so an employee may read only their own
  // and must scope the query (an unscoped one is refused outright).
  const scopeIds = userRole === 'employee' ? ownIds(currentEmployee) : null;
  const scopeKey = scopeIds ? scopeIds.join(',') : 'all';
  useEffect(() => {
    if (scopeIds && scopeIds.length === 0) return; // profile not loaded yet
    let active = true;
    setLoading(true);
    const unsubscribe = db.subscribeToPerformanceGoals
      ? db.subscribeToPerformanceGoals((data) => {
          setGoals(data || []);
          setLoading(false);
        })
      : (() => { setLoading(false); return () => {}; })();

    if (db.getPerformanceReviews) {
      db.getPerformanceReviews(scopeIds ? { employeeIds: scopeIds } : undefined).then((remoteReviews) => {
        if (active) setAppraisals(Array.isArray(remoteReviews) ? remoteReviews : []);
      }).catch(err => console.warn('[PerformanceModule] Reviews load notice:', err));
    }

    return () => { active = false; unsubscribe && unsubscribe(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey]);

  // Departmental KPIs: real numbers, loaded lazily the first time the tab is
  // opened (AIMS + assets reads cost nothing for users who never look at it).
  const [kpiData, setKpiData] = useState(null);
  useEffect(() => {
    if (activeTab !== 'kpis' || kpiData) return;
    let active = true;
    Promise.all([
      db.getAssets ? db.getAssets().catch(() => []) : Promise.resolve([]),
      db.getAimsMonthlyEnrollmentCount ? db.getAimsMonthlyEnrollmentCount().catch(() => null) : Promise.resolve(null),
    ]).then(([assets, enrollments]) => {
      if (!active) return;
      const list = Array.isArray(assets) ? assets : [];
      const working = list.filter((a) => a.condition === 'Good').length;
      setKpiData({
        assetTotal: list.length,
        assetWorking: working,
        assetUptime: list.length ? Math.round((working / list.length) * 100) : null,
        enrollments,
      });
    });
    return () => { active = false; };
  }, [activeTab, kpiData]);

  // Punctuality = share of this month's check-ins that were not flagged late.
  // Uses the raw record status (not computeAttendanceState, which reports
  // *current* state and reads a checked-out person as 'left', not 'late').
  const punctuality = useMemo(() => {
    const ym = new Date().toISOString().slice(0, 7);
    const rows = (attendanceRegister || []).filter(
      (r) => String(r.date || '').startsWith(ym) && (r.checkInTime || r.checkInTimeMs || r.status)
    );
    if (!rows.length) return null;
    const late = rows.filter((r) => String(r.status || '').toLowerCase() === 'late').length;
    return Math.round(((rows.length - late) / rows.length) * 100);
  }, [attendanceRegister]);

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
      designation: emp?.designation || emp?.role || '',
      selfRating: null, // no self-review flow yet; never invent one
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
          <strong style={{ color: '#1f2937', display: 'block', fontSize: 13 }}>{g.title || g.goalTitle || g.name || 'Untitled goal'}</strong>
          <span style={{ fontSize: 11, color: '#6b7280' }}>
            {[g.targetMetric && <span key="t">Target: <strong>{g.targetMetric}</strong></span>, g.category && <span key="c">Category: {g.category}</span>]
              .filter(Boolean).reduce((acc, x, i) => (i ? [...acc, ' • ', x] : [x]), [])}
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
          <span style={{ fontWeight: 600, color: '#1f2937', fontSize: 12 }}>{g.employeeName || g.assignee || '—'}</span>
          <div style={{ fontSize: 10, color: '#9ca3af' }}>{g.employeeId}</div>
        </div>
      ),
    },
    {
      key: 'currentProgress',
      header: 'Progress',
      sortable: true,
      render: (raw, g) => { const val = Number(raw) || 0; return (
        <div style={{ minWidth: 120 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, marginBottom: 3 }}>
            <span>{val}%</span>
            {g.weightage ? <span style={{ color: '#6b7280', fontWeight: 500 }}>Weight: {g.weightage}%</span> : null}
          </div>
          <div style={{ background: '#e5e7eb', borderRadius: 4, height: 6, overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.min(100, val)}%`,
                height: '100%',
                background: val >= 100 ? '#16a34a' : val >= 70 ? '#0a4ca3' : val >= 40 ? '#f59e0b' : '#dc2626',
              }}
            />
          </div>
        </div>
      ); },
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (s) => {
        const bg = s === 'Completed' ? '#dcfce7' : s === 'Ahead' ? '#dbe7f5' : s === 'On Track' ? '#fef3c7' : '#fee2e2';
        const fg = s === 'Completed' ? '#16a34a' : s === 'Ahead' ? '#0a4ca3' : s === 'On Track' ? '#d97706' : '#dc2626';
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
        <span style={{ fontSize: 11, color: '#6b7280' }}>
          {d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (_, g) => userRole === 'employee' ? null : (
        <button
          type="button"
          onClick={() => {
            setProgressTarget(g);
            setNewProgress(g.currentProgress);
          }}
          className="hrms-btn-sm btn-print"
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
          <strong style={{ color: '#1f2937', display: 'block', fontSize: 13 }}>{a.employeeName}</strong>
          <span style={{ fontSize: 11, color: '#6b7280' }}>{a.designation} • {a.employeeId}</span>
        </div>
      ),
    },
    {
      key: 'cycle',
      header: 'Review Cycle',
      sortable: true,
      render: (c) => <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>{c}</span>,
    },
    {
      key: 'finalScore',
      header: 'Performance Score',
      sortable: true,
      render: (score, a) => (
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: score >= 90 ? '#16a34a' : score >= 75 ? '#0a4ca3' : '#d97706' }}>
            {score} / 100
          </div>
          <div style={{ fontSize: 10, color: '#6b7280' }}>
            Self: {a.selfRating != null ? `${a.selfRating}★` : '—'} • Mgr: {a.managerRating}★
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
        <span style={{ fontSize: 11, color: '#4b5563', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {fb}
        </span>
      ),
    },
  ];

  return (
    <div className="hrms-mod-stack">
      {/* Tab Switcher & Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className={`hrms-filter-btn ${activeTab === 'goals' ? 'active' : ''}`} onClick={() => setActiveTab('goals')}>
            Roles &amp; Responsibilities ({visibleGoals.length})
          </button>
          <button type="button" className={`hrms-filter-btn ${activeTab === 'kpis' ? 'active' : ''}`} onClick={() => setActiveTab('kpis')}>
            Departmental KPIs
          </button>
          <button type="button" className={`hrms-filter-btn ${activeTab === 'appraisals' ? 'active' : ''}`} onClick={() => setActiveTab('appraisals')}>
            Appraisal Cycles ({visibleAppraisals.length})
          </button>
          <button type="button" className={`hrms-filter-btn ${activeTab === 'attendance' ? 'active' : ''}`} onClick={() => setActiveTab('attendance')}>
            Attendance
          </button>
        </div>

        <div>
          {/* Rules let only HR/managers write goals — an employee button always failed. */}
          {activeTab === 'goals' && userRole !== 'employee' && (
            <button
              type="button"
              className="hrms-btn-sm btn-primary"
              onClick={() => setShowGoalModal(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '7px 14px' }}
            >
              <HrmsIcon name="plus" size={14} /> Add Role / Responsibility
            </button>
          )}
          {activeTab === 'appraisals' && userRole !== 'employee' && (
            <button
              type="button"
              className="hrms-btn-sm btn-primary"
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
          searchPlaceholder="Search roles, responsibilities, or staff..."
          pageSize={8}
          isLoading={loading}
          emptyMessage="No roles or responsibilities defined yet."
        />
      )}

      {/* Tab Content: Departmental KPIs — live data only, no hardcoded numbers */}
      {activeTab === 'kpis' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 16 }}>
          <div className="hrms-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 6, background: '#dbe7f5', color: '#0a4ca3', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <HrmsIcon name="bookOpen" size={16} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Academic Faculty</h4>
                <span style={{ fontSize: 11, color: '#6b7280' }}>Punctuality this month</span>
              </div>
            </div>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
              <KpiBar
                label="On-time check-in rate"
                value={punctuality}
                target={95}
                color={punctuality !== null && punctuality >= 95 ? '#16a34a' : '#0a4ca3'}
                note="No attendance recorded this month yet"
              />
            </div>
          </div>

          <div className="hrms-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 6, background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <HrmsIcon name="users" size={16} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Admissions &amp; Counseling</h4>
                <span style={{ fontSize: 11, color: '#6b7280' }}>Enrollments this month (live from AIMS)</span>
              </div>
            </div>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
              <KpiBar
                label="Students enrolled"
                value={kpiData?.enrollments ?? null}
                target={ENROLLMENT_TARGET}
                unit=" students"
                color="#16a34a"
                note={kpiData ? 'AIMS unavailable' : 'Loading…'}
              />
            </div>
          </div>

          <div className="hrms-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 6, background: '#ede9fe', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <HrmsIcon name="building" size={16} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Campus Operations</h4>
                <span style={{ fontSize: 11, color: '#6b7280' }}>
                  {kpiData ? `${kpiData.assetWorking} of ${kpiData.assetTotal} assets in working order` : 'Asset condition'}
                </span>
              </div>
            </div>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
              <KpiBar
                label="Assets in working condition"
                value={kpiData?.assetUptime ?? null}
                target={95}
                color={kpiData?.assetUptime >= 95 ? '#16a34a' : '#f59e0b'}
                note={kpiData ? 'No assets registered yet' : 'Loading…'}
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Appraisals */}
      {activeTab === 'appraisals' && (
        <DataTable
          data={visibleAppraisals}
          columns={appraisalColumns}
          searchPlaceholder="Search appraisal records, employees, recommendations..."
          pageSize={8}
          isLoading={loading}
          emptyMessage="No appraisal reviews conducted yet."
        />
      )}

      {/* Attendance Performance Summary */}
      {activeTab === 'attendance' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 16 }}>
          {employees.filter(e => !isInactiveEmployee(e)).map((emp) => {
            const empRecs = attendanceRegister.filter(r => (r.employeeId || r.uid) === (emp.employeeId || emp.id));
            const total = empRecs.length;
            const present = empRecs.filter(r => r.status?.toLowerCase() === 'present').length;
            const late = empRecs.filter(r => r.status?.toLowerCase() === 'late').length;
            const pct = total > 0 ? Math.round((present / total) * 100) : 0;
            return (
              <div key={emp.id} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: '#1f2937', marginBottom: 8 }}>{emp.name}</div>
                <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 12 }}>{emp.designation || emp.role || '—'} · {emp.department || '—'}</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 8, fontSize: 11, textAlign: 'center' }}>
                  <div><div style={{ fontWeight: 800, fontSize: 18, color: '#1f2937' }}>{total}</div>Days</div>
                  <div><div style={{ fontWeight: 800, fontSize: 18, color: '#16a34a' }}>{present}</div>Present</div>
                  <div><div style={{ fontWeight: 800, fontSize: 18, color: '#ea580c' }}>{late}</div>Late</div>
                  <div><div style={{ fontWeight: 800, fontSize: 18, color: pct >= 90 ? '#16a34a' : pct >= 75 ? '#ea580c' : '#dc2626' }}>{pct}%</div>Punctuality</div>
                </div>
              </div>
            );
          })}
          {employees.filter(e => !isInactiveEmployee(e)).length === 0 && (
            <div style={{ textAlign: 'center', padding: 40, color: '#9ca3af', fontSize: 13 }}>No active employees found.</div>
          )}
        </div>
      )}

      {/* Establish Goal Modal */}
      {showGoalModal && (
        <div className="hrms-modal-overlay" onClick={() => !isSubmittingGoal && setShowGoalModal(false)}>
          <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480, padding: 24, borderRadius: 10 }}>
            <ModalHero inset={24} icon="trendUp" title="Establish New Performance Goal" subtitle="Set a measurable goal with a target metric and weightage." onClose={() => setShowGoalModal(false)} closeDisabled={isSubmittingGoal} />
            <form onSubmit={handleSaveGoal}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Assignee</label>
                {userRole === 'employee' ? (
                  <div style={{ padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db', background: '#f9fafb', fontWeight: 600, color: '#1f2937' }}>
                    {currentEmployee?.name || 'Self'} ({currentEmployee?.employeeId || goalForm.employeeId}) {currentEmployee?.department ? `— ${currentEmployee.department}` : ''}
                  </div>
                ) : (
                  <select
                    value={goalForm.employeeId}
                    onChange={(e) => setGoalForm({ ...goalForm, employeeId: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db' }}
                    disabled={isSubmittingGoal}
                  >
                    {employees.filter((emp) => !isInactiveEmployee(emp)).map((emp) => (
                      <option key={emp.employeeId || emp.id} value={emp.employeeId || emp.id}>
                        {emp.name} ({emp.employeeId}) — {emp.department}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Goal Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Deliver 90% student pass rate in IELTS Speaking"
                  value={goalForm.title}
                  onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: goalErrors.title ? '1.5px solid #dc2626' : '1px solid #d1d5db' }}
                  disabled={isSubmittingGoal}
                />
                {goalErrors.title && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>{goalErrors.title}</div>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Category</label>
                  <select
                    value={goalForm.category}
                    onChange={(e) => setGoalForm({ ...goalForm, category: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db' }}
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
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Target Metric *</label>
                  <input
                    type="text"
                    placeholder="e.g. 90% Pass Rate"
                    value={goalForm.targetMetric}
                    onChange={(e) => setGoalForm({ ...goalForm, targetMetric: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: goalErrors.targetMetric ? '1.5px solid #dc2626' : '1px solid #d1d5db' }}
                    disabled={isSubmittingGoal}
                  />
                  {goalErrors.targetMetric && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>{goalErrors.targetMetric}</div>}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Weightage (%)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={goalForm.weightage}
                    onChange={(e) => setGoalForm({ ...goalForm, weightage: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db' }}
                    disabled={isSubmittingGoal}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Target Due Date</label>
                  <input
                    type="date"
                    value={goalForm.dueDate}
                    onChange={(e) => setGoalForm({ ...goalForm, dueDate: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db' }}
                    disabled={isSubmittingGoal}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setShowGoalModal(false)} disabled={isSubmittingGoal} className="hrms-btn-sm btn-print" style={{ padding: '8px 14px', fontSize: 12 }}>Cancel</button>
                <button type="submit" disabled={isSubmittingGoal} className="hrms-btn-sm btn-primary" style={{ padding: '8px 16px', fontSize: 12 }}>{isSubmittingGoal ? 'Saving...' : 'Establish Goal'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Progress Modal */}
      {progressTarget && (
        <div className="hrms-modal-overlay" onClick={() => setProgressTarget(null)}>
          <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 380, padding: 20, borderRadius: 10 }}>
            <ModalHero inset={20} icon="trendUp" title="Update Goal Progress" subtitle={`${progressTarget.title} (${progressTarget.employeeName})`} onClose={() => setProgressTarget(null)} />
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 700, marginBottom: 6 }}>
                <span>Progress:</span>
                <span style={{ color: '#0a4ca3' }}>{newProgress}%</span>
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
              <button type="button" onClick={() => setProgressTarget(null)} className="hrms-btn-sm btn-print" style={{ padding: '6px 12px', fontSize: 12 }}>Cancel</button>
              <button type="button" onClick={handleUpdateProgress} className="hrms-btn-sm btn-primary" style={{ padding: '6px 14px', fontSize: 12 }}>Save Progress</button>
            </div>
          </div>
        </div>
      )}

      {/* Conduct Appraisal Modal */}
      {showAppraisalModal && (
        <div className="hrms-modal-overlay" onClick={() => !isSubmittingAppraisal && setShowAppraisalModal(false)}>
          <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500, padding: 24, borderRadius: 10 }}>
            <ModalHero inset={24} icon="shieldCheck" title="Conduct Performance Appraisal Review" subtitle="Cycle review — rating, outcome recommendation and manager notes." onClose={() => setShowAppraisalModal(false)} closeDisabled={isSubmittingAppraisal} />
            <form onSubmit={handleSubmitAppraisal}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Employee under Review</label>
                <select
                  value={appraisalForm.employeeId}
                  onChange={(e) => setAppraisalForm({ ...appraisalForm, employeeId: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db' }}
                  disabled={isSubmittingAppraisal}
                >
                  {employees.filter((emp) => !isInactiveEmployee(emp)).map((emp) => (
                    <option key={emp.employeeId || emp.id} value={emp.employeeId || emp.id}>
                      {emp.name} ({emp.employeeId}) — {emp.designation || emp.role}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Appraisal Cycle</label>
                  <select
                    value={appraisalForm.cycle}
                    onChange={(e) => setAppraisalForm({ ...appraisalForm, cycle: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db' }}
                    disabled={isSubmittingAppraisal}
                  >
                    <option value="Annual Appraisal 2026">Annual Appraisal 2026</option>
                    <option value="Mid-Year Review Q2 2026">Mid-Year Review Q2 2026</option>
                    <option value="Probation Confirmation Review">Probation Confirmation Review</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Manager Rating (1-5★)</label>
                  <select
                    value={appraisalForm.rating}
                    onChange={(e) => setAppraisalForm({ ...appraisalForm, rating: Number(e.target.value) })}
                    style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db' }}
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
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Outcome Recommendation</label>
                <select
                  value={appraisalForm.recommendation}
                  onChange={(e) => setAppraisalForm({ ...appraisalForm, recommendation: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #d1d5db' }}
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
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Review Feedback & Strengths *</label>
                <textarea
                  rows={3}
                  placeholder="Detailed appraisal notes on contributions, teaching excellence, and goals for next cycle..."
                  value={appraisalForm.feedback}
                  onChange={(e) => setAppraisalForm({ ...appraisalForm, feedback: e.target.value })}
                  style={{ width: '100%', padding: '8px 10px', fontSize: 12, borderRadius: 6, border: appraisalErrors.feedback ? '1.5px solid #dc2626' : '1px solid #d1d5db', resize: 'vertical' }}
                  disabled={isSubmittingAppraisal}
                />
                {appraisalErrors.feedback && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>{appraisalErrors.feedback}</div>}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setShowAppraisalModal(false)} disabled={isSubmittingAppraisal} className="hrms-btn-sm btn-print" style={{ padding: '8px 14px', fontSize: 12 }}>Cancel</button>
                <button type="submit" disabled={isSubmittingAppraisal} className="hrms-btn-sm btn-primary" style={{ padding: '8px 16px', fontSize: 12 }}>{isSubmittingAppraisal ? 'Finalizing...' : 'Finalize Appraisal'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
