import React, { useState, useEffect, useMemo } from 'react';
import { format, subDays } from 'date-fns';
import { collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AttendanceService from '../../services/AttendanceService';
import LeaveService from '../../services/LeaveService';
import { firestore } from '../../config/firebase';
import { COLLECTIONS } from '../../config/constants';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

// ── Design tokens ──────────────────────────────────────────────────────
const C = {
  bg: '#F0F4FA', bgAlt: '#E2E8F0', card: '#FFFFFF',
  ink: '#0E0E10',  primary:   '#004AAD',  primarySoft: '#E6EDF7',
  secondary: '#7ED957',  secondarySoft: '#F2FBEF',
  green:     '#7ED957',  greenSoft:     '#F2FBEF',
  yellow:    '#FFDE59',  yellowSoft:    '#FFFCEB',
  blue:      '#004AAD',  blueSoft:      '#E6EDF7',
  red:   '#D9434F',  redSoft:   '#FADCDF',
  gray:  '#9CA0A6',  graySoft:  '#EDEDEE',
};

const FILTERS = [
  { key: 'all',          label: 'All' },
  { key: 'working',      label: 'Working' },
  { key: 'on_break',     label: 'On Break' },
  { key: 'client_visit', label: 'Client Visit' },
  { key: 'on_leave',     label: 'On Leave' },
  { key: 'overtime',     label: 'Overtime' },
  { key: 'offline',      label: 'Left' },
];

const num = { fontVariantNumeric: 'tabular-nums' };
const mono = { fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace' };

export default function AdminDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [records,      setRecords]      = useState([]);
  const [employees,    setEmployees]    = useState({});
  const [totalEmp,     setTotalEmp]     = useState(0);
  const [filter,       setFilter]       = useState('all');
  const [now,          setNow]          = useState(new Date());
  const [requestBadge, setRequestBadge] = useState(0);
  const [weeklyTrend,  setWeeklyTrend]  = useState([]);
  const [beaconOn,     setBeaconOn]     = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let pending = 0, unread = 0;
    const update = () => setRequestBadge(pending + unread);
    const u1 = LeaveService.subscribePendingCount((n) => { pending = n; update(); });
    const u2 = LeaveService.subscribeUnreadAlertsCount((n) => { unread  = n; update(); });
    return () => { u1(); u2(); };
  }, []);

  useEffect(() => {
    const q = collection(firestore, COLLECTIONS.USERS);
    getDocs(q).then((snap) => {
      const map = {};
      snap.forEach((d) => { map[d.id] = d.data(); });
      setEmployees(map);
    });
    const unsub = onSnapshot(
      query(collection(firestore, COLLECTIONS.USERS), where('role', '==', 'employee')),
      (snap) => setTotalEmp(snap.size),
    );
    return unsub;
  }, []);

  const handleResolveMismatch = async (record) => {
    const confirm = window.confirm(`Authorize device ${record.checkInDeviceId?.slice(0, 8)} for ${record.employeeName || record.userName}?`);
    if (!confirm) return;
    try {
      await AttendanceService.resolveDeviceMismatch(record, record.date || format(new Date(), 'yyyy-MM-dd'));
      alert('Device mismatch resolved successfully!');
    } catch (err) {
      console.error(err);
      alert(`Error: ${getSafeErrorMessage(err)}`);
    }
  };

  useEffect(() => {
    const unsub = AttendanceService.subscribeToTodayAll((recs) => setRecords(recs));
    return unsub;
  }, []);

  // 7-day trend
  useEffect(() => {
    (async () => {
      const trend = [];
      for (let i = 6; i >= 0; i--) {
        const d = subDays(new Date(), i);
        const dateKey = format(d, 'yyyy-MM-dd');
        const recs = await AttendanceService.getDateRecords(dateKey);
        const present = recs.filter((r) => r.status === 'present').length;
        const late    = recs.filter((r) => r.status === 'late').length;
        trend.push({
          label: format(d, 'EEE'),
          dateKey,
          present,
          late,
          total: present + late,
          isToday: i === 0,
        });
      }
      setWeeklyTrend(trend);
    })();
  }, []);

  // ── Derived stats ────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const present  = records.filter((r) => r.status === 'present').length;
    const late     = records.filter((r) => r.status === 'late').length;
    const checkIn  = records.length;
    const working  = records.filter((r) => r.workStatus === 'working').length;
    const field    = records.filter((r) => r.workStatus === 'client_visit').length;
    const breakN   = records.filter((r) => r.workStatus === 'on_break').length;
    const onLeave  = records.filter((r) => r.workStatus === 'on_leave').length;
    const absent   = Math.max(0, totalEmp - checkIn - onLeave);
    const pending  = Math.max(0, totalEmp - checkIn);
    const teamPct  = totalEmp > 0 ? Math.round((checkIn / totalEmp) * 100) : 0;
    return { present, late, checkIn, working, field, breakN, onLeave, absent, pending, teamPct };
  }, [records, totalEmp]);

  const filtered = filter === 'all'
    ? records
    : filter === 'offline'
      ? records.filter((r) => !!r.checkOutTimeMs)
      : records.filter((r) => r.workStatus === filter);

  // ── Header ───────────────────────────────────────────────────────────
  const firstName = profile?.name?.split(' ')[0] ?? 'Admin';
  const initials  = (profile?.name ?? 'A').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="page" style={{ background: C.primary, position: 'relative', overflow: 'hidden' }}>
      <style>{KEYFRAMES}</style>

      {/* Header (Floating on Blue) */}
      <div style={{ ...S.header, background: 'transparent', boxShadow: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
          <img 
            src="/logo.jpeg" 
            alt="Ambrits Logo" 
            style={S.logo}
            onError={(e) => e.target.style.display = 'none'} 
          />
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#FFFFFF', letterSpacing: -0.5 }}>Ambrits</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#FFFFFF', letterSpacing: -0.5 }}>Attendance</div>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ position: 'relative' }} onClick={() => navigate('/requests')}>
            <button style={{ ...S.bell, position: 'relative', fontSize: 22, background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
              🔔
              {requestBadge > 0 && (
                <span style={{
                  position: 'absolute', top: -4, right: -6,
                  background: '#FF3B30', color: '#fff',
                  borderRadius: 10, minWidth: 16, height: 16,
                  fontSize: 10, fontWeight: 800,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  padding: '0 4px', border: '1.5px solid #004AAD'
                }}>
                  {requestBadge > 9 ? '9+' : requestBadge}
                </span>
              )}
            </button>
          </div>
          <div onClick={() => navigate('/profile')} style={S.avatar}>
            {initials}
          </div>
        </div>
      </div>

      <div className="page-scroll" style={{ 
        padding: '0 16px 100px', 
        position: 'relative', 
        zIndex: 1, 
        background: `linear-gradient(135deg, ${C.bg} 0%, #FFFFFF 100%)`,
        borderTopLeftRadius: 40,
        borderTopRightRadius: 40,
        boxShadow: '0 -10px 30px rgba(0,0,0,0.1)'
      }}>
        
        {/* Welcome Greeting Area */}
        <div style={{ padding: '32px 8px 12px' }}>
          <div style={{ fontSize: 24, fontWeight: 800, color: C.ink, marginBottom: 4 }}>
            Welcome back, {firstName}!
          </div>
          <div style={{ fontSize: 14, color: C.ink2, fontWeight: 600 }}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long' })}
            <span style={{ margin: '0 8px', color: C.primary, opacity: 0.8 }}>•</span>
            {new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
        </div>

        {/* Section 1 — Beacon hero ─────────────────────────────────────── */}
        <BeaconHero
          checkIn={stats.checkIn}
          total={totalEmp}
          present={stats.present}
          late={stats.late}
          pending={stats.pending}
          teamPct={stats.teamPct}
          on={beaconOn}
          onToggle={() => setBeaconOn((v) => !v)}
        />

        {/* Section 2 — Today's status ──────────────────────────────────── */}
        <StatusSpectrum
          checkIn={stats.checkIn}
          total={totalEmp}
          teamPct={stats.teamPct}
          working={stats.working}
          field={stats.field}
          breakN={stats.breakN}
          late={stats.late}
          onLeave={stats.onLeave}
          absent={stats.absent}
        />

        {/* Section 3 — 7-day pulse ─────────────────────────────────────── */}
        <WeeklyPulse trend={weeklyTrend} />

        {/* Section 4 — Filters ────────────────────────────────────────── */}
        <div style={S.filterRow}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                style={{
                  ...S.chip,
                  background: active ? C.blue : C.card,
                  color:      active ? '#fff' : C.ink2,
                  border:     active ? `1px solid ${C.blue}` : `1px solid ${C.line}`,
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* List header */}
        <div style={S.listHeader}>
          <div style={{ fontSize: 16, fontWeight: 700, color: C.ink }}>Today's Attendance</div>
          <div style={{ fontSize: 12, color: C.ink3 }}>
            {filtered.length} record{filtered.length !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Records */}
        {filtered.length === 0 ? (
          <div style={S.empty}>
            <div style={{ fontSize: 13, color: C.ink3 }}>
              {filter === 'all' ? 'No check-ins yet today.' : 'No records for this filter.'}
            </div>
          </div>
        ) : (
          filtered.map((rec) => {
            // Try mapping by UID (userId or employeeId)
            const empData = employees[rec.userId] || employees[rec.employeeId] || {};
            return (
              <AttendanceCard
                key={rec.id}
                record={rec}
                empData={empData}
                onClick={() => navigate('/employee-detail', {
                  state: {
                    employee: {
                      id:         rec.userId || rec.employeeId,
                      name:       rec.userName || rec.employeeName || empData.name || '—',
                      email:      empData.email      || '',
                      phone:      empData.phone      || '',
                      jobTitle:   empData.jobTitle   || '',
                      department: empData.department || '',
                      role:       empData.role       || 'employee',
                    },
                  },
                })}
                onResolve={() => handleResolveMismatch(rec)}
              />
            );
          })
        )}
      </div>
    </div>
  );
}

// ── Section 1: Beacon hero ──────────────────────────────────────────────
function BeaconHero({ checkIn, total, present, late, pending, teamPct, on, onToggle }) {
  const presentW = total > 0 ? (present / total) * 100 : 0;
  const lateW    = total > 0 ? (late    / total) * 100 : 0;

  return (
    <div style={{ ...S.card, padding: 18, position: 'relative', overflow: 'hidden' }}>
      {/* Concentric SVG backdrop */}
      <svg
        width="100%" height="100%" viewBox="0 0 380 280" preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, opacity: 0.5, pointerEvents: 'none' }}
      >
        <defs>
          <radialGradient id="beaconGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor={C.green} stopOpacity="0.18" />
            <stop offset="100%" stopColor={C.green} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="320" cy="120" r="180" fill="none" stroke={C.line} />
        <circle cx="320" cy="120" r="130" fill="none" stroke={C.line} />
        <circle cx="320" cy="120" r="80"  fill="none" stroke={C.line} />
        <circle cx="320" cy="120" r="180" fill="url(#beaconGrad)" />
      </svg>

      <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div style={S.kicker}>ATTENDANCE BEACON</div>
          <div style={{ ...S.heroNum, ...num }}>
            {checkIn}<span style={{ color: C.ink3 }}>/{total || 0}</span>
          </div>
          <div style={{ fontSize: 13, color: C.ink2, marginTop: 6 }}>
            checked in · <span style={{ color: C.green, fontWeight: 600 }}>{teamPct}%</span> of team active
          </div>
        </div>

        {/* Beacon button */}
        <div style={{ position: 'relative', width: 64, height: 64, flexShrink: 0 }}>
          {on && (
            <>
              <span style={{ ...S.ripple, background: C.green, animationDelay: '0s' }} />
              <span style={{ ...S.ripple, background: C.green, animationDelay: '0.7s' }} />
            </>
          )}
          <button
            onClick={onToggle}
            style={{
              ...S.beaconBtn,
              background: on ? C.green : C.bgAlt,
              color:      on ? '#fff'  : C.ink3,
            }}
            aria-label={on ? 'Stop beacon' : 'Start beacon'}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.71 7.71L12 2v7.59L7.71 5.29 6.29 6.71l5.3 5.29-5.3 5.29 1.42 1.42L12 14.41V22l5.71-5.71-4.3-4.29 4.3-4.29zM13 5.83l1.88 1.88L13 9.59V5.83zm1.88 10.46L13 18.17v-3.76l1.88 1.88z"/>
            </svg>
          </button>
          {on && (
            <div style={{ position: 'absolute', top: -6, right: -8, background: C.green, color: '#fff', fontSize: 8, fontWeight: 900, padding: '2px 6px', borderRadius: 8, letterSpacing: 0.5, boxShadow: '0 2px 6px rgba(126,217,87,0.4)' }}>BLE ON</div>
          )}
        </div>
      </div>

      {/* Segmented progress */}
      <div style={{ position: 'relative', marginTop: 18 }}>
        <div style={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', background: C.bgAlt }}>
          <div style={{ width: `${presentW}%`, background: C.green }} />
          <div style={{ width: `${lateW}%`,    background: C.yellow }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11, color: C.ink2, fontWeight: 500 }}>
          <Legend dot={C.green}  text={`Present ${present}`} />
          <Legend dot={C.yellow} text={`Late ${late}`} />
          <Legend dot={C.ink3}   text={`Pending ${pending}`} />
        </div>
      </div>
    </div>
  );
}

// ── Section 2: Status ring + spectrum ───────────────────────────────────
function StatusSpectrum({ checkIn, total, teamPct, working, field, breakN, late, onLeave, absent }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const dash = circ * (teamPct / 100);

  const segs = [
    { key: 'working', n: working, color: C.green,  label: 'Working' },
    { key: 'field',   n: field,   color: C.blue,  label: 'Field' },
    { key: 'break',   n: breakN,  color: C.blue,   label: 'Break' },
    { key: 'late',    n: late,    color: C.yellow, label: 'Late' },
    { key: 'leave',   n: onLeave, color: C.gray,   label: 'Leave' },
    { key: 'absent',  n: absent,  color: C.red,    label: 'Absent' },
  ];
  const totalN = segs.reduce((s, x) => s + x.n, 0) || 1;

  return (
    <div style={{ ...S.card, padding: 18, marginTop: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        {/* Ring */}
        <div style={{ width: 84, height: 84, position: 'relative', flexShrink: 0 }}>
          <svg width="84" height="84" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="42" cy="42" r={r} fill="none" stroke={C.bgAlt} strokeWidth="8" />
            <circle
              cx="42" cy="42" r={r} fill="none"
              stroke={C.green} strokeWidth="8" strokeLinecap="round"
              strokeDasharray={`${dash} ${circ}`}
              style={{ transition: 'stroke-dasharray .8s cubic-bezier(.2,.8,.2,1)' }}
            />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: C.ink, ...num }}>{teamPct}%</div>
            <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 0.6, color: C.ink3 }}>ACTIVE</div>
          </div>
        </div>

        {/* Right side */}
        <div style={{ flex: 1 }}>
          <div style={S.kicker}>TODAY'S STATUS</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
            <div style={{ fontSize: 24, fontWeight: 800, color: C.ink, ...num }}>
              {checkIn}<span style={{ color: C.ink3, fontWeight: 600 }}>/{total || 0}</span>
            </div>
            <div style={{ fontSize: 12, color: C.green, fontWeight: 700, ...num }}>↑12%</div>
          </div>
          <div style={{ fontSize: 11, color: C.ink3, marginTop: 2 }}>vs. yesterday at this hour</div>
        </div>
      </div>

      {/* Spectrum bar */}
      <div style={{ display: 'flex', gap: 2, height: 8, marginTop: 14, borderRadius: 4, overflow: 'hidden' }}>
        {segs.filter((s) => s.n > 0).map((s) => (
          <div key={s.key} style={{ flex: s.n, background: s.color }} />
        ))}
        {totalN === 1 && segs.every((s) => s.n === 0) && (
          <div style={{ flex: 1, background: C.bgAlt }} />
        )}
      </div>

      {/* Legend chips */}
      <div style={S.legendWrap}>
        {segs.map((s) => (
          <div key={s.key} style={S.legendChip}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color, display: 'inline-block' }} />
            <span style={{ fontSize: 11, color: C.ink2, fontWeight: 500 }}>{s.label} {s.n}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Section 3: 7-day pulse bars ─────────────────────────────────────────
function WeeklyPulse({ trend }) {
  const max = Math.max(1, ...trend.map((d) => d.total));
  const avgPct = trend.length > 0
    ? Math.round(trend.reduce((s, d) => s + d.total, 0) / trend.length)
    : 0;

  return (
    <div style={{ ...S.card, padding: 18, marginTop: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.ink }}>7-day pulse</div>
          <div style={{ fontSize: 11, color: C.ink3, marginTop: 2 }}>Avg. attendance {avgPct}</div>
        </div>
        <div style={{ display: 'flex', gap: 10, fontSize: 10, color: C.ink2 }}>
          <Legend dot={C.green}  text="present" />
          <Legend dot={C.yellow} text="late" />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', height: 90, gap: 8, marginTop: 14 }}>
        {trend.map((d, i) => {
          const h = (d.total / max) * 100;
          const lateRatio = d.total > 0 ? d.late / d.total : 0;
          return (
            <div key={d.dateKey} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div style={S.barTrack}>
                <div
                  style={{
                    ...S.barFill,
                    height: `${h}%`,
                    background: C.greenSoft,
                    border: d.isToday ? `1.5px solid ${C.green}` : 'none',
                    animation: `barRise .55s cubic-bezier(.2,.8,.2,1) ${i * 0.05}s both`,
                  }}
                >
                  <div style={{ position: 'absolute', inset: 0, background: C.green, opacity: 0.85, borderRadius: 'inherit' }} />
                  {lateRatio > 0 && (
                    <div style={{
                      position: 'absolute', top: 0, left: 0, right: 0,
                      height: `${Math.max(8, lateRatio * 100)}%`,
                      background: C.yellow, borderRadius: 'inherit',
                    }} />
                  )}
                </div>
              </div>
              <div style={{ fontSize: 10, color: d.isToday ? C.ink : C.ink3, fontWeight: d.isToday ? 700 : 500 }}>
                {d.label}
              </div>
            </div>
          );
        })}
        {trend.length === 0 && Array.from({ length: 7 }).map((_, i) => (
          <div key={i} style={{ flex: 1, height: '100%', background: C.bgAlt, borderRadius: 6 }} />
        ))}
      </div>
    </div>
  );
}

// ── Attendance card ─────────────────────────────────────────────────────
function AttendanceCard({ record, empData, onClick, onResolve }) {
  const isLate     = record.status === 'late';
  const checkedOut = !!record.checkOutTimeMs;
  const wStatus    = record.workStatus;

  // Tone color for left bar
  const tone =
    wStatus === 'client_visit' ? C.blue   :
    wStatus === 'on_break'     ? C.blue   :
    wStatus === 'on_leave'     ? C.gray   :
    wStatus === 'overtime'     ? C.blue   :
    checkedOut                 ? C.gray   :
    isLate                     ? C.yellow :
                                 C.green;

  const dot =
    wStatus === 'client_visit' ? C.blue   :
    wStatus === 'on_break'     ? C.blue   :
    wStatus === 'on_leave'     ? C.gray   :
    checkedOut                 ? C.gray   :
                                 C.green;

  const checkIn  = record.checkInTimeMs  ? format(new Date(record.checkInTimeMs),  'h:mm a') : '—';
  const checkOut = record.checkOutTimeMs ? format(new Date(record.checkOutTimeMs), 'h:mm a') : 'Still in';
  const dur      = AttendanceService.getDuration(record.checkInTimeMs, record.checkOutTimeMs);
  const name     = record.userName || record.employeeName || empData?.name || '—';
  const empId    = empData?.employeeId || (record.employeeId?.length > 15 ? null : record.employeeId) || '—';

  const wsLabel =
    wStatus === 'working'      ? 'WORKING' :
    wStatus === 'on_break'     ? 'ON BREAK' :
    wStatus === 'client_visit' ? 'CLIENT VISIT' :
    wStatus === 'on_leave'     ? 'ON LEAVE' :
    wStatus === 'overtime'     ? 'OVERTIME' :
    checkedOut                 ? 'LEFT' :
                                 null;

  const wsBg =
    wStatus === 'working'      ? C.greenSoft  :
    wStatus === 'on_break'     ? C.blueSoft   :
    wStatus === 'client_visit' ? C.primarySoft :
    wStatus === 'on_leave'     ? C.graySoft   :
    wStatus === 'overtime'     ? C.primarySoft :
                                 C.graySoft;

  const wsColor =
    wStatus === 'working'      ? C.green  :
    wStatus === 'on_break'     ? C.blue   :
    wStatus === 'client_visit' ? C.primary :
    wStatus === 'on_leave'     ? C.gray   :
    wStatus === 'overtime'     ? C.primary :
                                 C.ink3;

  return (
    <div onClick={onClick} style={{ ...S.recordCard }}>
      <div style={{ ...S.recordTone, background: tone }} />
      <div style={{ padding: '14px 16px 12px 18px' }}>
        {/* Top row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <span style={{ width: 8, height: 8, borderRadius: 4, background: dot, flexShrink: 0 }} />
            <span style={{ fontSize: 14, fontWeight: 700, color: C.ink, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {name}
            </span>
            <span style={{ ...mono, fontSize: 10, color: C.ink3 }}>ID: {empId}</span>
          </div>
          <div style={{ display: 'flex', gap: 4, flexShrink: 0, alignItems: 'center' }}>
            {record.deviceMismatch && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginRight: 4 }}>
                <span style={{ ...S.tag, background: C.redSoft, color: C.red, border: `1px solid ${C.red}` }}>
                  ⚠️ DEVICE MISMATCH
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onResolve();
                  }}
                  style={{
                    padding: '2px 8px',
                    fontSize: 10,
                    fontWeight: 800,
                    background: C.primary,
                    color: '#FFF',
                    border: 'none',
                    borderRadius: 6,
                    cursor: 'pointer',
                  }}
                >
                  RESOLVE
                </button>
              </div>
            )}
            {wsLabel && (
              <span style={{ ...S.tag, background: wsBg, color: wsColor }}>{wsLabel}</span>
            )}
            {isLate && (
              <span style={{ ...S.tag, background: C.yellowSoft, color: C.yellow }}>LATE</span>
            )}
          </div>
        </div>

        {/* Bottom 3-col grid */}
        <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px dashed ${C.line}`, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr' }}>
          <Cell label="IN"       value={checkIn}                            color={C.green} />
          <Cell label="OUT"      value={checkOut}                           color={checkedOut ? C.ink : C.ink3} divider />
          <Cell label="DURATION" value={dur && dur !== '—' ? dur : '—'}      color={C.blue}  divider />
        </div>
      </div>
    </div>
  );
}

function Cell({ label, value, color, divider }) {
  return (
    <div style={{ padding: '0 8px', borderLeft: divider ? `1px solid ${C.line}` : 'none', textAlign: divider ? 'center' : 'left' }}>
      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: 0.6, color: C.ink3 }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 700, color, marginTop: 2, ...num }}>{value}</div>
    </div>
  );
}

function Legend({ dot, text }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <span style={{ width: 6, height: 6, borderRadius: 3, background: dot }} />
      {text}
    </span>
  );
}

// ── Styles ──────────────────────────────────────────────────────────────
const S = {
  header: {
    display: 'flex', alignItems: 'center',
    padding: '20px 20px 24px', background: C.primary,
    position: 'sticky', top: 0, zIndex: 100,
    boxShadow: '0 8px 25px rgba(0,74,173,0.12)',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  logo: {
    height: 48,
    width: 48,
    marginRight: 14,
    objectFit: 'cover',
    borderRadius: 8,
  },
  greeting: { fontSize: 16, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.2 },
  dateRow:  { fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 4, fontWeight: 500 },
  avatar: {
    width: 38, height: 38, borderRadius: '50%',
    background: C.primarySoft, color: C.primary,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 12, fontWeight: 800, cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
  },
  bell: {
    width: 44, height: 44, borderRadius: 14, border: 'none',
    background: 'rgba(255,255,255,0.12)', color: '#FFFFFF', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'background 0.2s',
  },
  bellBadge: {
    position: 'absolute', top: -4, right: -4,
    background: C.red, color: '#fff', borderRadius: 10,
    minWidth: 20, height: 18, padding: '0 5px',
    fontSize: 9, fontWeight: 800,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    border: `2px solid ${C.bg}`,
  },

  card: {
    background: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(10px)',
    borderRadius: 24,
    border: `1px solid rgba(255, 255, 255, 0.3)`,
    boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
  },

  kicker: { fontSize: 10, fontWeight: 700, letterSpacing: 0.8, color: C.ink3, textTransform: 'uppercase' },
  heroNum: { fontSize: 56, fontWeight: 800, letterSpacing: -2, color: C.ink, lineHeight: 1, marginTop: 8 },

  beaconBtn: {
    position: 'absolute', inset: 0,
    width: 64, height: 64, borderRadius: 32, border: 'none',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', zIndex: 2,
    boxShadow: '0 4px 12px rgba(43,169,116,.25)',
    transition: 'background .25s ease',
  },
  ripple: {
    position: 'absolute', inset: 0, width: 64, height: 64, borderRadius: 32,
    opacity: 0.7, transformOrigin: 'center',
    animation: 'beaconRipple 1.6s ease-out infinite',
  },

  legendWrap: {
    display: 'flex', flexWrap: 'wrap', gap: '8px 14px',
    marginTop: 12,
  },
  legendChip: { display: 'inline-flex', alignItems: 'center', gap: 5 },

  barTrack: {
    width: '100%', flex: 1, height: 90,
    display: 'flex', alignItems: 'flex-end',
    position: 'relative',
  },
  barFill: {
    width: '100%', borderRadius: 6, position: 'relative', overflow: 'hidden',
    transformOrigin: 'bottom',
  },

  filterRow: {
    display: 'flex', gap: 8, marginTop: 16, marginBottom: 12,
    overflowX: 'auto', paddingBottom: 4,
    WebkitOverflowScrolling: 'touch',
    scrollbarWidth: 'none',
  },
  chip: {
    padding: '7px 14px', borderRadius: 999,
    fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap',
    cursor: 'pointer', flexShrink: 0,
    transition: 'all .15s ease',
  },

  listHeader: {
    display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
    marginBottom: 10,
  },

  recordCard: {
    background: C.card,
    borderRadius: 14,
    border: `1px solid ${C.cardLine}`,
    marginBottom: 10,
    cursor: 'pointer',
    position: 'relative',
    overflow: 'hidden',
    transition: 'transform .15s ease, box-shadow .15s ease',
  },
  recordTone: {
    position: 'absolute', left: 0, top: 0, bottom: 0, width: 4,
  },
  tag: {
    fontSize: 9, fontWeight: 700, letterSpacing: 0.5,
    padding: '3px 8px', borderRadius: 999,
  },

  empty: {
    padding: '32px 16px', textAlign: 'center',
    background: C.card, borderRadius: 14, border: `1px solid ${C.cardLine}`,
  },
};

const KEYFRAMES = `
  @keyframes beaconRipple {
    0%   { transform: scale(0.6); opacity: 0.7; }
    100% { transform: scale(2.2); opacity: 0; }
  }
  @keyframes barRise {
    from { transform: scaleY(0); }
    to   { transform: scaleY(1); }
  }
`;
