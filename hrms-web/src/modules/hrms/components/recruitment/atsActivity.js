// HR activity log for the ATS: one row per saved action by an HR login. Only owners/admins can read it (firestore.rules).
import { collection, addDoc, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
import { firestore, auth as fbAuth } from '../../../../config/firebase';
import { STAGES, CLOSED, stageOf } from './AtsPipeline';

const COL = 'hrms_ats_activity';
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayRange = (day) => { const [y, m, d] = day.split('-').map(Number); return [new Date(y, m - 1, d), new Date(y, m - 1, d + 1)]; };
const rank = (s) => STAGES.findIndex((x) => x.key === s);

// What a move from -> to means. null = same stage (e.g. only the reject reason was edited).
export function actionForStage(from, to) {
  const f = stageOf({ status: from }), t = stageOf({ status: to });
  if (f === t) return null;
  if (t === 'Rejected') return 'reject';
  if (CLOSED.includes(t)) return 'no_response';
  if (t === 'Applied' || rank(t) < rank(f)) return 'back';
  if (rank(t) >= rank('Selected')) return rank(f) >= rank('Selected') ? 'offer' : 'selected'; // selected once, not again at Offer and Joined
  return t === 'Shortlisted' ? 'shortlisted' : 'stage';
}

const seen = new Set(); // saves repeat writes when HR reopens the same application
export function logAtsActivity(action, cand = {}, extra = {}) {
  const u = fbAuth?.currentUser;
  if (!u || !action) return;
  const key = action === 'view' && `${u.uid}|${dayKey()}|${cand.id}`;
  if (key) { if (seen.has(key)) return; seen.add(key); }
  // Fire and forget: tracking must never block or break HR's work.
  addDoc(collection(firestore, COL), {
    uid: u.uid, email: u.email || '', name: u.displayName || u.email || '',
    action, candidateId: cand.id || '', candidateName: cand.name || '', position: cand.position || '',
    from: extra.from || '', to: extra.to || '', at: serverTimestamp(),
  }).catch((e) => { if (key) seen.delete(key); console.warn('[ATS activity]', e?.message || e); });
}

export const fetchActivity = async (day) => {
  const [start, end] = dayRange(day);
  const snap = await getDocs(query(collection(firestore, COL), where('at', '>=', start), where('at', '<', end)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const COUNTED = ['view', 'stage', 'shortlisted', 'selected', 'offer', 'reject', 'no_response', 'back', 'walkin', 'rating'];
// One line per HR. Every number is unique applicants, so repeating an action on one person never inflates it.
export function summarize(rows) {
  const by = {};
  for (const r of rows) {
    const s = (by[r.uid] ||= { uid: r.uid, name: r.name || r.email, email: r.email, last: 0, sets: Object.fromEntries(COUNTED.map((k) => [k, new Set()])) });
    s.sets[r.action]?.add(r.candidateId);
    s.last = Math.max(s.last, r.at?.toMillis?.() || 0);
  }
  return Object.values(by)
    .map(({ sets, ...s }) => ({ ...s, ...Object.fromEntries(COUNTED.map((k) => [k, sets[k].size])) }))
    .sort((a, b) => b.last - a.last);
}

// New applications that arrived on a day, and how many of those HR opened that same day.
export function arrivals(candidates, rows, day) {
  const [start, end] = dayRange(day);
  const opened = new Set(rows.filter((r) => r.action === 'view').map((r) => r.candidateId));
  const came = candidates.filter((c) => { const v = c.submittedAt || c.createdAt; const d = v?.toDate ? v.toDate() : v ? new Date(v) : null; return d && d >= start && d < end; });
  return { total: came.length, opened: came.filter((c) => opened.has(c.id)).length };
}
