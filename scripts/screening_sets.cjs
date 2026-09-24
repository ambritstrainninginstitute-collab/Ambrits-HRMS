/**
 * Pre-screening question sets → hrms_screening_sets/{id}.
 *
 * Source of truth: HRMS_Planning/form_admin_counselor.md and form_trainer.md
 * (Part B). Labels are copied verbatim, typos included ("coverting") until the
 * client says otherwise. Question ids are stable and never reused: answers are
 * stored keyed by id, so renaming one orphans every older application.
 *
 * Scale polarity lives on the question (`betterEnd`), never in filter code —
 * the counselor `communication` scale runs 1 = Excellent, the trainer scales
 * run 5 = best.
 */
const DECLARATION = 'I certify that all information I provide in this form is true, complete, and accurate to the best of my knowledge. I understand that providing false or misleading information, or omitting relevant details, may result in disqualification from the hiring process or termination of employment if discovered later.';

const q = (id, label, type, extra = {}) => ({ id, label, type, required: true, ...extra });
const choice = (id, label, options, extra) => q(id, label, 'choice', { options, ...extra });
const multi = (id, label, options, extra) => q(id, label, 'multi', { options, ...extra });
const scale = (id, label, lowLabel, highLabel, betterEnd) =>
  q(id, label, 'scale', { min: 1, max: 5, lowLabel, highLabel, betterEnd });
const YN = ['Yes', 'No'];
const YNM = ['Yes', 'No', 'Maybe'];

const admin_counselor = {
  id: 'admin_counselor',
  title: 'Admission Counselor Job Enquiry Form',
  intro: [
    'Thank you for your interest in joining Ambrits Training Hub.',
    'Please fill out this pre-interview form so we can understand your experience, skills, and suitability for the Counselor/Admin role.',
    'Shortlisted candidates will be contacted for the next round of interviews.',
    'Kindly provide accurate information.',
    'Please note that your photo and documents are collected solely for identity verification and hiring purposes and will be kept strictly confidential. They will not be shared or misused under any circumstances.',
  ],
  declaration: DECLARATION,
  sections: [
    { id: 'personal', title: 'Personal Information', questions: [
      q('fullName', 'Full Name', 'short'),
      q('mobile', 'Mobile Number', 'short'),
      q('whatsapp', 'WhatsApp Number', 'short'),
      q('email', 'Email Address', 'short'),
      q('location', 'Current Location', 'short'),
      q('age', 'Age', 'short'),
      choice('canCommute', 'Are you able to commute to Ambrits Training Hub (Mehdipatnam, Hyderabad)?', YNM),
    ] },
    { id: 'experience', title: 'Work Experience', questions: [
      choice('hasPriorExp', 'Do you have prior experience as a Counselor or Admin Executive?', YN),
      choice('yearsExp', 'If yes, how many years of experience do you have?', ['Fresher', 'Less than 1 year', '1–2 years', '2–4 years', 'More than 4 years']),
      multi('areasWorked', 'Which areas have you worked in? (Select all that apply)', ['Student counselling', 'Admissions', 'Tele-calling', 'Admin tasks', 'Data entry', 'Fee collection / receipts', 'Record maintenance', 'Inventory management'], { allowOther: true }),
      choice('instituteExp', 'Have you worked in an institute offering IELTS / PTE / Spoken English before?', YN, { allowOther: true }),
    ] },
    { id: 'skills', title: 'Skills & Abilities', questions: [
      choice('canConvert', 'Are you confident in converting enquiries into admissions through counselling?', ['Yes', 'No', 'Need Training']),
      choice('enquiryConfidence', 'How confident are you in handling student enquiries (phone + walk-in)?', ['Very confident', 'Moderately confident', 'Not confident']),
      scale('communication', 'How good are your communication skills (English + Hindi)?', 'Excellent', 'Need Improvement', 'low'),
      choice('canMaintainRecords', 'Can you maintain student records, attendance, receipts, and follow-up lists?', ['Yes', 'No', 'With training']),
    ] },
    { id: 'preference', title: 'Work Preference', questions: [
      choice('fullTimeOk', 'Are you comfortable working for full-time?', YNM),
      q('expectedSalary', 'Expected salary:', 'short'),
      choice('noticePeriod', 'How soon can you join?', ['Immediately', 'Within 1 week', 'Within 15 days', 'More than 15 days']),
    ] },
    { id: 'reliability', title: 'Reliability & Work Commitment', questions: [
      q('leaveHistory', 'Have you ever taken long breaks or frequent leaves in previous jobs? Why?', 'paragraph'),
      choice('supervisionStyle', 'Do you prefer working under supervision or independently?', ['Strict supervision', 'Independent', 'Balanced']),
      choice('weekendOk', 'Are you open to attending occasional weekend workshops or events if needed?', YN),
      choice('commitments', 'Do you have any commitments that may affect your work hours?', YNM),
      choice('tenurePlan', 'How long do you plan to work with us if selected?', ['Less than 6 months', '6 months–1 year', '1 year or more']),
      choice('jobType', 'What type of job are you applying for?', ['Full-time (10 hours)', 'Part-time (6 hours)', 'Flexible']),
    ] },
    { id: 'fit', title: 'Personality & Fit', questions: [
      q('motivation', 'What motivates you the most at work?', 'short'),
      q('managerView', 'How would your previous manager describe your strengths?', 'paragraph'),
      q('weakness', 'What is one weakness you are trying to improve?', 'short'),
      q('whyUs', 'Why should Ambrits choose you as a counselor/admin?', 'paragraph'),
    ] },
    { id: 'documents', title: 'Document Upload', questions: [
      q('resume', 'Upload your latest resume (PDF).', 'file'),
      q('photo', 'Upload your latest photograph', 'file'),
    ] },
  ],
};

const trainer = {
  id: 'trainer',
  title: 'Trainer Pre-Screening Form — Ambrits Training Hub',
  intro: [
    'Welcome to Ambrits Training Hub.',
    'Please fill out this pre-screening form accurately to help us evaluate your suitability for the role of Trainer (IELTS / PTE / Duolingo / Spoken English).',
    'Your responses will assist our team in shortlisting candidates for the next stage of the recruitment process.',
    'Only shortlisted applicants will be contacted for the interview.',
    'Thank you for your interest in working with us.',
  ],
  declaration: DECLARATION,
  sections: [
    { id: 'personal', title: 'Personal Information', questions: [
      q('fullName', 'Your Full Name', 'short'),
      q('whatsapp', 'WhatsApp Number', 'short'),
      q('email', 'Email Address', 'short'),
      q('location', 'Current Location/ City', 'short'),
      q('age', 'Age', 'short'),
    ] },
    { id: 'education', title: 'Education & Certification', questions: [
      q('qualification', 'Highest Qualification', 'short'),
      multi('certifications', 'Are you certified in any of the following?', ['CELTA', 'TESOL', 'TEFL', 'IELTS Trainer Certification', 'PTE Trainer Certification', 'Spoken English Trainer Certification', 'Attended any TTT programs by IELTS/PTE/TOEFL', 'None of the above']),
      choice('tookTestSelf', 'Have you taken IELTS/PTE/Duolingo/Languagecert yourself?', ['Yes, IELTS', 'Yes, PTE', 'Yes, Duolingo', 'Yes, Languagecert', 'None of the above'], { allowOther: true }),
      // ponytail: required per the client's form, but a fresher has no score — open question §17F.3.
      q('ownScore', 'Your IELTS/PTE/Duolingo/Languagecert score (if applicable)', 'short'),
    ] },
    { id: 'experience', title: 'Experience', questions: [
      choice('totalExperience', 'Total teaching/training experience', ['0 - 1 year', '1 - 3 years', '3 - 5 years', '5+ years']),
      multi('specialisation', 'Experience specifically in:', ['IELTS Training', 'PTE Training', 'Duolingo Training', 'Spoken English Training', 'English Grammar Training', 'Voice and Accent Training', 'None']),
      choice('workedInInstitute', 'Have you worked in any institute before?', YN),
      q('instituteDetails', 'If yes, mention institute name and your role', 'paragraph', { required: false }),
    ] },
    { id: 'skills', title: 'Skill Assessment', questions: [
      scale('grammar', 'How would you rate your grammar proficiency? (1–5)', 'Very Low', 'Good', 'high'),
      scale('adultStudents', 'How comfortable are you teaching adult students? (1–5)', 'Not Confident', 'Highly Confident', 'high'),
      scale('speaking', 'How would you rate your English speaking skills? (1–5)', 'Very Weak', 'Excellent', 'high'),
      scale('writingEvaluation', 'How would you rate your writing evaluation skills? (1–5)', 'Very Low', 'Excellent', 'high'),
      scale('mockTests', 'How would you rate your ability to conduct mock tests? (1–5)', 'Very Low', 'Excellent', 'high'),
      choice('mixedLevels', 'Are you comfortable training students of mixed levels?', ['Yes', 'No', 'Depends']),
      choice('onlineClasses', 'Are you comfortable teaching online classes?', ['Yes', 'No', 'Both online & offline']),
    ] },
    { id: 'availability', title: 'Availability & Salary', questions: [
      choice('onSiteOk', 'Are you willing and able to work from our institute location (physical/on-site work)?', ['Yes', 'No', 'Preferring online job from home only']),
      choice('shift', 'What are your preferred working hours/shift?', ['Part-time (6 hours)', 'Full-time (10 hours)']),
      q('expectedSalary', 'What is your expected salary', 'short'),
      choice('noticePeriod', 'What is your notice period? (If currently working)', ['Immediately available', '15 Days', '30 Days', '45 Days', '60 Days', 'More than 60 Days']),
    ] },
    { id: 'additional', title: 'Additional Questions', questions: [
      q('whyUs', 'Why do you want to work with Ambrits Training Hub?', 'paragraph'),
      q('teachingStyle', 'What is your teaching style or approach?', 'paragraph'),
      scale('demoConversion', 'How would you rate yourself in coverting candidates from demos to admissions?', '', '', 'high'),
      q('cv', 'Add the updated CV', 'file'),
      q('certificates', 'Attach any certificates (optional)', 'file', { required: false }),
      q('photo', 'Please attach your recent photo', 'file'),
      q('declaration', 'Declaration (Submit only if you are sure)', 'checkbox'),
    ] },
  ],
};

// ── Counselor and Admin as separate forms ───────────────────────────────────
// The client's own Google Form covers both roles at once (`admin_counselor`
// above, kept verbatim as the source of truth). HR asked to take applications
// for the two roles separately, so these sets reuse that form's questions —
// same ids, same wording — partitioned by role. Ids repeat across sets on
// purpose: they are unique only within a set, and an answer keyed
// `communication` means the same thing on either form.
const personalSection = () => ({ id: 'personal', title: 'Personal Information', questions: [
  q('fullName', 'Full Name', 'short'),
  q('mobile', 'Mobile Number', 'short'),
  q('whatsapp', 'WhatsApp Number', 'short'),
  q('email', 'Email Address', 'short'),
  q('location', 'Current Location', 'short'),
  q('age', 'Age', 'short'),
  choice('canCommute', 'Are you able to commute to Ambrits Training Hub (Mehdipatnam, Hyderabad)?', YNM),
] });

const preferenceSection = () => ({ id: 'preference', title: 'Work Preference', questions: [
  choice('fullTimeOk', 'Are you comfortable working for full-time?', YNM),
  q('expectedSalary', 'Expected salary:', 'short'),
  choice('noticePeriod', 'How soon can you join?', ['Immediately', 'Within 1 week', 'Within 15 days', 'More than 15 days']),
] });

const reliabilitySection = () => ({ id: 'reliability', title: 'Reliability & Work Commitment', questions: [
  q('leaveHistory', 'Have you ever taken long breaks or frequent leaves in previous jobs? Why?', 'paragraph'),
  choice('supervisionStyle', 'Do you prefer working under supervision or independently?', ['Strict supervision', 'Independent', 'Balanced']),
  choice('weekendOk', 'Are you open to attending occasional weekend workshops or events if needed?', YN),
  choice('commitments', 'Do you have any commitments that may affect your work hours?', YNM),
  choice('tenurePlan', 'How long do you plan to work with us if selected?', ['Less than 6 months', '6 months–1 year', '1 year or more']),
  choice('jobType', 'What type of job are you applying for?', ['Full-time (10 hours)', 'Part-time (6 hours)', 'Flexible']),
] });

const documentsSection = () => ({ id: 'documents', title: 'Document Upload', questions: [
  q('resume', 'Upload your latest resume (PDF).', 'file'),
  q('photo', 'Upload your latest photograph', 'file'),
] });

const fitSection = (whyUsLabel) => ({ id: 'fit', title: 'Personality & Fit', questions: [
  q('motivation', 'What motivates you the most at work?', 'short'),
  q('managerView', 'How would your previous manager describe your strengths?', 'paragraph'),
  q('weakness', 'What is one weakness you are trying to improve?', 'short'),
  q('whyUs', whyUsLabel, 'paragraph'),
] });

const PRIVACY_NOTE = 'Please note that your photo and documents are collected solely for identity verification and hiring purposes and will be kept strictly confidential. They will not be shared or misused under any circumstances.';

const counselor = {
  id: 'counselor',
  title: 'Admission Counselor Job Enquiry Form',
  intro: [
    'Thank you for your interest in joining Ambrits Training Hub.',
    'Please fill out this pre-interview form so we can understand your experience, skills, and suitability for the Counselor role.',
    'Shortlisted candidates will be contacted for the next round of interviews.',
    'Kindly provide accurate information.',
    PRIVACY_NOTE,
  ],
  declaration: DECLARATION,
  sections: [
    personalSection(),
    { id: 'experience', title: 'Work Experience', questions: [
      choice('hasPriorExp', 'Do you have prior experience as a Counselor?', YN),
      choice('yearsExp', 'If yes, how many years of experience do you have?', ['Fresher', 'Less than 1 year', '1–2 years', '2–4 years', 'More than 4 years']),
      multi('areasWorked', 'Which areas have you worked in? (Select all that apply)', ['Student counselling', 'Admissions', 'Tele-calling', 'Follow-up calling', 'Demo scheduling'], { allowOther: true }),
      choice('instituteExp', 'Have you worked in an institute offering IELTS / PTE / Spoken English before?', YN, { allowOther: true }),
    ] },
    { id: 'skills', title: 'Skills & Abilities', questions: [
      choice('canConvert', 'Are you confident in converting enquiries into admissions through counselling?', ['Yes', 'No', 'Need Training']),
      choice('enquiryConfidence', 'How confident are you in handling student enquiries (phone + walk-in)?', ['Very confident', 'Moderately confident', 'Not confident']),
      scale('communication', 'How good are your communication skills (English + Hindi)?', 'Excellent', 'Need Improvement', 'low'),
    ] },
    preferenceSection(),
    reliabilitySection(),
    fitSection('Why should Ambrits choose you as a counselor?'),
    documentsSection(),
  ],
};

const admin = {
  id: 'admin',
  title: 'Admin Executive Job Enquiry Form',
  intro: [
    'Thank you for your interest in joining Ambrits Training Hub.',
    'Please fill out this pre-interview form so we can understand your experience, skills, and suitability for the Admin Executive role.',
    'Shortlisted candidates will be contacted for the next round of interviews.',
    'Kindly provide accurate information.',
    PRIVACY_NOTE,
  ],
  declaration: DECLARATION,
  sections: [
    personalSection(),
    { id: 'experience', title: 'Work Experience', questions: [
      choice('hasPriorExp', 'Do you have prior experience as an Admin Executive?', YN),
      choice('yearsExp', 'If yes, how many years of experience do you have?', ['Fresher', 'Less than 1 year', '1–2 years', '2–4 years', 'More than 4 years']),
      multi('areasWorked', 'Which areas have you worked in? (Select all that apply)', ['Admin tasks', 'Data entry', 'Fee collection / receipts', 'Record maintenance', 'Inventory management', 'Front desk / reception'], { allowOther: true }),
      choice('instituteExp', 'Have you worked in an institute offering IELTS / PTE / Spoken English before?', YN, { allowOther: true }),
    ] },
    { id: 'skills', title: 'Skills & Abilities', questions: [
      choice('canMaintainRecords', 'Can you maintain student records, attendance, receipts, and follow-up lists?', ['Yes', 'No', 'With training']),
      choice('enquiryConfidence', 'How confident are you in handling student enquiries (phone + walk-in)?', ['Very confident', 'Moderately confident', 'Not confident']),
      scale('communication', 'How good are your communication skills (English + Hindi)?', 'Excellent', 'Need Improvement', 'low'),
    ] },
    preferenceSection(),
    reliabilitySection(),
    fitSection('Why should Ambrits choose you as an admin executive?'),
    documentsSection(),
  ],
};

const SCREENING_SETS = { admin_counselor, trainer, counselor, admin };
module.exports = { SCREENING_SETS };

// Self-check: counts and invariants from the Part B specs.
if (require.main === module) {
  const assert = require('assert');
  const all = (s) => s.sections.flatMap(x => x.questions);
  assert.deepStrictEqual(admin_counselor.sections.map(s => s.questions.length), [7, 4, 4, 3, 6, 4, 2]);
  assert.deepStrictEqual(trainer.sections.map(s => s.questions.length), [5, 4, 4, 7, 4, 7]);
  for (const s of Object.values(SCREENING_SETS)) {
    const ids = all(s).map(x => x.id);
    assert.strictEqual(new Set(ids).size, ids.length, `${s.id}: duplicate question id`);
    all(s).filter(x => x.type === 'scale').forEach(x => assert.ok(['low', 'high'].includes(x.betterEnd), x.id));
    all(s).filter(x => /choice|multi/.test(x.type)).forEach(x => assert.ok(x.options.length > 1, x.id));
  }
  assert.strictEqual(all(admin_counselor).find(x => x.id === 'communication').betterEnd, 'low');
  assert.ok(all(admin_counselor).find(x => x.id === 'areasWorked').options.includes('Fee collection / receipts'));
  assert.deepStrictEqual(all(trainer).filter(x => !x.required).map(x => x.id), ['instituteDetails', 'certificates']);

  // Counselor / Admin splits: same 7-section shape, and every locked question
  // ApplyPage needs to build the candidate record must survive the split.
  for (const s of [counselor, admin]) {
    assert.deepStrictEqual(s.sections.map(x => x.questions.length), [7, 4, 3, 3, 6, 4, 2], `${s.id}: section shape`);
    const ids = all(s).map(x => x.id);
    ['fullName', 'email', 'mobile', 'whatsapp'].forEach(id => assert.ok(ids.includes(id), `${s.id}: missing ${id}`));
    assert.ok(all(s).filter(x => x.type === 'file').length <= 5, `${s.id}: too many file uploads`);
  }
  // The two roles must differ where the role actually differs, or the split is pointless.
  assert.ok(all(counselor).some(x => x.id === 'canConvert'), 'counselor: missing canConvert');
  assert.ok(all(admin).some(x => x.id === 'canMaintainRecords'), 'admin: missing canMaintainRecords');
  assert.notDeepStrictEqual(
    all(counselor).find(x => x.id === 'areasWorked').options,
    all(admin).find(x => x.id === 'areasWorked').options,
  );
  console.log('screening_sets: OK (admin_counselor 30, trainer 31, counselor 29, admin 29)');
}
