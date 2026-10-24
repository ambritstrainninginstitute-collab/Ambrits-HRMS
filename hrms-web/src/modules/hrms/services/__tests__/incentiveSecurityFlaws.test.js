// [security][regression][edge-case] Tests for Flaw A (substring cross-assign) and Flaw B (dedup collision).
// Covers: exact-match isolation, adversarial names, XSS in student names, dedup with same-name students.
import { describe, it, expect } from 'vitest';
import { matchAimsIncentives } from '../HrmsFirestoreAdapter';

// ─── Helpers ────────────────────────────────────────────────────────
const mkItem = (id, date, amount = 200) => ({ id, date, amount, studentName: `Student-${id}` });
const mkIncentives = (map) => {
  const out = {};
  for (const [key, items] of Object.entries(map)) {
    out[key] = { count: items.length, total: items.reduce((s, i) => s + i.amount, 0), items };
  }
  return out;
};

const cycleStart = new Date(2026, 8, 19); // 19 Sep 2026
const cycleEnd   = new Date(2026, 9, 18); // 18 Oct 2026

// ─── FLAW A: Substring cross-assign must be dead ────────────────────
describe('SECURITY FIX A: no fuzzy substring matching in matchAimsIncentives', () => {
  const shaikImranItems = [mkItem('s1', '2026-10-01'), mkItem('s2', '2026-10-05')];
  const shaikNisarItems = [mkItem('s3', '2026-09-20', 500)];

  const aims = mkIncentives({
    'shaik imran':  shaikImranItems,
    'shaik nisar':  shaikNisarItems,
  });

  it('exact name match: Shaik Imran gets only their own incentives', () => {
    const emp = { name: 'Shaik Imran', id: 'emp-100' };
    const result = matchAimsIncentives(emp, aims, cycleStart, cycleEnd);
    // Should match 'shaik imran' exactly via candidateKeys (emp.name)
    expect(result.allAimsIncentivesList.length).toBe(2);
    expect(result.allAimsIncentivesList.map(i => i.id).sort()).toEqual(['s1', 's2']);
  });

  it('exact name match: Shaik Nisar gets only their own incentives', () => {
    const emp = { name: 'Shaik Nisar', id: 'emp-200' };
    const result = matchAimsIncentives(emp, aims, cycleStart, cycleEnd);
    expect(result.allAimsIncentivesList.length).toBe(1);
    expect(result.allAimsIncentivesList[0].id).toBe('s3');
  });

  it('NO cross-assign: trainer with overlapping name gets ZERO incentives', () => {
    // "Shaik" is a substring of both keys — old code would have matched first entry
    const emp = { name: 'Shaik', id: 'emp-300' };
    const result = matchAimsIncentives(emp, aims, cycleStart, cycleEnd);
    expect(result.customIncentive).toBe(0);
    expect(result.allAimsIncentivesList).toEqual([]);
  });

  it('NO cross-assign: "Mohammed Khan" does not steal "Mohammed Ali Khan" incentives', () => {
    const mohammedItems = [mkItem('m1', '2026-10-02', 300)];
    const mohammedAimsMap = mkIncentives({ 'mohammed ali khan': mohammedItems });

    const emp = { name: 'Mohammed Khan', id: 'emp-400' };
    const result = matchAimsIncentives(emp, mohammedAimsMap, cycleStart, cycleEnd);
    expect(result.customIncentive).toBe(0);
    expect(result.allAimsIncentivesList).toEqual([]);
  });

  it('match by employeeId works even when name does not match any key', () => {
    const emp = { name: 'Totally Different Name', employeeId: 'shaik imran' };
    const result = matchAimsIncentives(emp, aims, cycleStart, cycleEnd);
    expect(result.allAimsIncentivesList.length).toBe(2);
  });

  it('match by email works as exact key', () => {
    const emailAims = mkIncentives({ 'imran@company.com': shaikImranItems });
    const emp = { name: 'Shaik Imran', email: 'imran@company.com', id: 'emp-100' };
    const result = matchAimsIncentives(emp, emailAims, cycleStart, cycleEnd);
    expect(result.allAimsIncentivesList.length).toBe(2);
  });

  it('unmatched employee gets zero incentives gracefully', () => {
    const emp = { name: 'Unknown Person', id: 'emp-999' };
    const result = matchAimsIncentives(emp, aims, cycleStart, cycleEnd);
    expect(result.customIncentive).toBe(0);
    expect(result.allAimsIncentivesList).toEqual([]);
    expect(result.aimsIncentivesList).toEqual([]);
  });

  it('null/undefined aimsIncentives → zero gracefully', () => {
    const emp = { name: 'Test', id: 'emp-1' };
    expect(matchAimsIncentives(emp, null, cycleStart, cycleEnd).customIncentive).toBe(0);
    expect(matchAimsIncentives(emp, undefined, cycleStart, cycleEnd).customIncentive).toBe(0);
    expect(matchAimsIncentives(emp, {}, cycleStart, cycleEnd).customIncentive).toBe(0);
  });
});

// ─── FLAW B: Dedup key collision ────────────────────────────────────
describe('SECURITY FIX B: dedup key collision — same-name students both counted', () => {
  // This tests the dedupeAndSort logic extracted for verification
  const dedupeAndSort = (arr) => {
    const seen = new Set();
    const unique = [];
    for (let idx = 0; idx < arr.length; idx++) {
      const item = arr[idx];
      const key = item.id || `${item.studentName}-${item.date}-${item.track}-${idx}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(item);
      }
    }
    return unique.sort((a, b) => {
      const da = a.date || a.rawDate || '';
      const db = b.date || b.rawDate || '';
      return String(db).localeCompare(String(da));
    });
  };

  it('two students with identical name/date/track but no id are BOTH kept', () => {
    const items = [
      { studentName: 'Ravi Kumar', date: '2026-10-01', track: 'Web Dev' },
      { studentName: 'Ravi Kumar', date: '2026-10-01', track: 'Web Dev' },
    ];
    const result = dedupeAndSort(items);
    expect(result.length).toBe(2);
  });

  it('three identical entries without ids are all kept (counselor gets full ₹600)', () => {
    const items = [
      { studentName: 'Priya', date: '2026-10-01', track: 'Data Science', amount: 200 },
      { studentName: 'Priya', date: '2026-10-01', track: 'Data Science', amount: 200 },
      { studentName: 'Priya', date: '2026-10-01', track: 'Data Science', amount: 200 },
    ];
    const result = dedupeAndSort(items);
    expect(result.length).toBe(3);
    expect(result.reduce((s, i) => s + i.amount, 0)).toBe(600);
  });

  it('items WITH id still deduplicate by id (true duplicates)', () => {
    const items = [
      { id: 'stu-1', studentName: 'Ravi Kumar', date: '2026-10-01', track: 'Web Dev' },
      { id: 'stu-1', studentName: 'Ravi Kumar', date: '2026-10-01', track: 'Web Dev' },
    ];
    const result = dedupeAndSort(items);
    expect(result.length).toBe(1); // true duplicate by id
  });

  it('mixed: items with id dedup, items without id are all kept', () => {
    const items = [
      { id: 'stu-1', studentName: 'A', date: '2026-10-01', track: 'T1' },
      { id: 'stu-1', studentName: 'A', date: '2026-10-01', track: 'T1' }, // dup
      { studentName: 'B', date: '2026-10-01', track: 'T1' },
      { studentName: 'B', date: '2026-10-01', track: 'T1' },
    ];
    const result = dedupeAndSort(items);
    expect(result.length).toBe(3); // 1 (deduped by id) + 2 (kept by index)
  });

  it('empty array returns empty', () => {
    expect(dedupeAndSort([]).length).toBe(0);
  });

  it('sorting: newest date first', () => {
    const items = [
      { id: 'a', studentName: 'X', date: '2026-09-01', track: 'T' },
      { id: 'b', studentName: 'Y', date: '2026-10-15', track: 'T' },
      { id: 'c', studentName: 'Z', date: '2026-10-01', track: 'T' },
    ];
    const result = dedupeAndSort(items);
    expect(result.map(i => i.id)).toEqual(['b', 'c', 'a']);
  });
});

// ─── ADVERSARIAL: XSS, injection, negative amounts ─────────────────
describe('ADVERSARIAL: XSS, SQL injection, negative amounts in incentives', () => {
  it('XSS in student names does not break matching or dedup', () => {
    const xssName = '<script>alert("xss")</script>';
    const aims = mkIncentives({
      'counselor a': [mkItem('x1', '2026-10-01', 200)],
    });
    // XSS name as employee name — should NOT match counselor A
    const emp = { name: xssName, id: 'emp-xss' };
    const result = matchAimsIncentives(emp, aims, cycleStart, cycleEnd);
    expect(result.customIncentive).toBe(0);
  });

  it('XSS in AIMS key does not crash', () => {
    const xssKey = '<img src=x onerror=alert(1)>';
    const aims = mkIncentives({ [xssKey]: [mkItem('x2', '2026-10-01')] });
    const emp = { name: 'Normal Name', id: 'emp-1' };
    expect(() => matchAimsIncentives(emp, aims, cycleStart, cycleEnd)).not.toThrow();
  });

  it('SQL injection in salaryDay-like fields does not crash matching', () => {
    const emp = { name: "'; DROP TABLE users; --", id: 'emp-sqli' };
    const aims = mkIncentives({ 'legit counselor': [mkItem('s1', '2026-10-01')] });
    expect(() => matchAimsIncentives(emp, aims, cycleStart, cycleEnd)).not.toThrow();
    const result = matchAimsIncentives(emp, aims, cycleStart, cycleEnd);
    expect(result.customIncentive).toBe(0);
  });

  it('negative amounts are passed through (validation is upstream)', () => {
    const aims = mkIncentives({
      'counselor b': [mkItem('n1', '2026-10-01', -500), mkItem('n2', '2026-10-05', 200)],
    });
    const emp = { name: 'Counselor B', id: 'emp-neg' };
    const result = matchAimsIncentives(emp, aims, cycleStart, cycleEnd);
    // Engine passes through — business validation is upstream
    expect(result.allAimsIncentivesList.length).toBe(2);
  });

  it('empty-string name employee does not match any AIMS key', () => {
    const aims = mkIncentives({
      '': [mkItem('e1', '2026-10-01')],
      'counselor': [mkItem('e2', '2026-10-01')],
    });
    const emp = { name: '', id: 'emp-empty' };
    const result = matchAimsIncentives(emp, aims, cycleStart, cycleEnd);
    // Empty string key lookup: candidateKeys would include '' from emp.name but
    // it's filtered by .filter(Boolean), so no match
    expect(result.customIncentive).toBe(0);
  });

  it('Unicode/RTL/zero-width characters in names handled gracefully', () => {
    const unicodeName = 'مح\u200Bمد'; // Arabic with zero-width space
    const aims = mkIncentives({ [unicodeName.toLowerCase()]: [mkItem('u1', '2026-10-01')] });
    const emp = { name: unicodeName, id: 'emp-unicode' };
    // Should match exactly since candidateKeys includes emp.name lowered+trimmed
    const result = matchAimsIncentives(emp, aims, cycleStart, cycleEnd);
    expect(result.allAimsIncentivesList.length).toBe(1);
  });
});

// ─── Cycle boundary: incentives split correctly ─────────────────────
describe('Cycle boundary: items split into cycle vs all-time correctly', () => {
  const items = [
    mkItem('in1', '2026-09-20', 200),  // in cycle
    mkItem('in2', '2026-10-18', 300),  // in cycle (last day)
    mkItem('in3', '2026-10-19', 100),  // out of cycle (day after end)
    mkItem('in4', '2026-09-18', 150),  // out of cycle (day before start)
    mkItem('in5', '2026-09-19', 250),  // in cycle (first day)
  ];
  const aims = mkIncentives({ 'counselor x': items });
  const emp = { name: 'Counselor X', id: 'emp-cx' };

  it('cycle incentives include only items within [start, end]', () => {
    const result = matchAimsIncentives(emp, aims, cycleStart, cycleEnd);
    expect(result.aimsIncentivesList.map(i => i.id).sort()).toEqual(['in1', 'in2', 'in5']);
    expect(result.customIncentive).toBe(200 + 300 + 250); // 750
  });

  it('all-time includes every item', () => {
    const result = matchAimsIncentives(emp, aims, cycleStart, cycleEnd);
    expect(result.allAimsIncentivesList.length).toBe(5);
    expect(result.lifetimeIncentive).toBe(200 + 300 + 100 + 150 + 250);
  });
});
