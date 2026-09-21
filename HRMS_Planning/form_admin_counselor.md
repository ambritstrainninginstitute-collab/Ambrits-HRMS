# Form 1 of 2 — Admission Counselor Job Enquiry Form

Sent for: **Admin / Counselor** position.
Link: https://forms.gle/TftDhAN3J4BZ32sF9
Responses sheet: https://docs.google.com/spreadsheets/d/1ruRGGtSs5qSNmcZ0ZDkElYouFAqAkOD1I7Z4Iplph6Q

Captured 2026-09-20 from the live form. **Part A below is verbatim** — every
section title, every question, every option, in form order, with the client's own
numbering left exactly as he typed it. Nothing is summarised or corrected there.
Part B is the build spec derived from it.

---

# PART A — VERBATIM

## Opening page

```
Admission Counselor Job Enquiry Form
Thank you for your interest in joining Ambrits Training Hub.
Please fill out this pre-interview form so we can understand your experience, skills, and suitability for the Counselor/Admin role.

Shortlisted candidates will be contacted for the next round of interviews.
Kindly provide accurate information.
Please note that your photo and documents are collected solely for identity verification and hiring purposes and will be kept strictly confidential. They will not be shared or misused under any circumstances.
```

Google's own chrome on every page (not the client's content, reproduced so
nothing is lost): `<signed-in email> Switch account` · `The name, email, and photo
associated with your Google account will be recorded when you upload files and
submit this form` · `* Indicates required question` · `Never submit passwords
through Google Forms.` · `This content is neither created nor endorsed by Google.
- Contact form owner - Terms of Service - Privacy Policy` · `Does this form look
suspicious? Report`

## Page: Personal Information

```
Personal Information
Questions Numbers (1-7)

1. Full Name
*

2. Mobile Number
*

3. WhatsApp Number
*

4. Email Address
*

5. Current Location
*

6. Age
*

7. Are you able to commute to Ambrits Training Hub (Mehdipatnam, Hyderabad)?
*
Yes
No
Maybe
```

## Page: Work Experience

```
Work Experience
Questions Numbers (1-4)

1. Do you have prior experience as a Counselor or Admin Executive?
*
Yes
No

2. If yes, how many years of experience do you have?
*
Fresher
Less than 1 year
1–2 years
2–4 years
More than 4 years

3. Which areas have you worked in? (Select all that apply)
*
Student counselling
Admissions
Tele-calling
Admin tasks
Data entry
Fee collection / receipts
Record maintenance
Inventory management
Other:

4. Have you worked in an institute offering IELTS / PTE / Spoken English before?
*
Yes
No
Other:
```

## Page: Skills & Abilities

```
Skills & Abilities
Questions Numbers (1-4)

1. Are you confident in converting enquiries into admissions through counselling?
*
Yes
No
Need Training

2. How confident are you in handling student enquiries (phone + walk-in)?
*
Very confident
Moderately confident
Not confident

3. How good are your communication skills (English + Hindi)?
*
Excellent
1
2
3
4
5
Need Improvement

4. Can you maintain student records, attendance, receipts, and follow-up lists?
*
Yes
No
With training
```

## Page: Work Preference

```
Work Preference
Questions Numbers (1-4)

1. Are you comfortable working for full-time?
*
Yes
No
Maybe

3. Expected salary:
*

4. How soon can you join?
*
Immediately
Within 1 week
Within 15 days
More than 15 days
```

## Page: Reliability & Work Commitment

```
 Reliability & Work Commitment
Questions Numbers (1-7)

1. Have you ever taken long breaks or frequent leaves in previous jobs? Why?
*

2. Do you prefer working under supervision or independently?
*
Strict supervision
Independent
Balanced

3. Are you open to attending occasional weekend workshops or events if needed?
*
Yes
No

4. Do you have any commitments that may affect your work hours?
*
Yes
No
Maybe

5. How long do you plan to work with us if selected?
*
Less than 6 months
6 months–1 year
1 year or more

6. What type of job are you applying for?
*
Full-time (10 hours)
Part-time (6 hours)
Flexible
```

## Page: Personality & Fit

```
Personality & Fit
Questions Numbers (1-4)

1. What motivates you the most at work?
*

2. How would your previous manager describe your strengths?
*

3. What is one weakness you are trying to improve?
*

4. Why should Ambrits choose you as a counselor/admin?
*
```

## Page: Document Upload

```
Document Upload
Questions Numbers (1-3)

1. Upload your latest resume (PDF).
*
Upload 1 supported file. Max 100 MB.

2. Upload your latest photograph
*
Upload 1 supported file. Max 100 MB.

Disclaimer
I certify that all information I provide in this form is true, complete, and accurate to the best of my knowledge. I understand that providing false or misleading information, or omitting relevant details, may result in disqualification from the hiring process or termination of employment if discovered later.
```

---

# PART B — BUILD SPEC (`hrms_screening_sets/admin_counselor`)

Question ids are stable and never reused. Labels are copied from Part A
character for character, including `Expected salary:` with its colon.

### Section `personal` — "Personal Information" — 7 questions
| id | label | type | options | required |
|---|---|---|---|---|
| `fullName` | Full Name | short | | yes |
| `mobile` | Mobile Number | short | | yes |
| `whatsapp` | WhatsApp Number | short | | yes |
| `email` | Email Address | short | | yes |
| `location` | Current Location | short | | yes |
| `age` | Age | short | | yes |
| `canCommute` | Are you able to commute to Ambrits Training Hub (Mehdipatnam, Hyderabad)? | choice | Yes / No / Maybe | yes |

### Section `experience` — "Work Experience" — 4 questions
| id | label | type | options | required |
|---|---|---|---|---|
| `hasPriorExp` | Do you have prior experience as a Counselor or Admin Executive? | choice | Yes / No | yes |
| `yearsExp` | If yes, how many years of experience do you have? | choice | Fresher / Less than 1 year / 1–2 years / 2–4 years / More than 4 years | yes |
| `areasWorked` | Which areas have you worked in? (Select all that apply) | multi + other | Student counselling / Admissions / Tele-calling / Admin tasks / Data entry / Fee collection / receipts / Record maintenance / Inventory management | yes |
| `instituteExp` | Have you worked in an institute offering IELTS / PTE / Spoken English before? | choice + other | Yes / No | yes |

⚠️ `areasWorked` contains an option that itself holds a slash —
`Fee collection / receipts`. Store options as an array; never join or split them
on "/", or that one option becomes two.

### Section `skills` — "Skills & Abilities" — 4 questions
| id | label | type | options | required |
|---|---|---|---|---|
| `canConvert` | Are you confident in converting enquiries into admissions through counselling? | choice | Yes / No / Need Training | yes |
| `enquiryConfidence` | How confident are you in handling student enquiries (phone + walk-in)? | choice | Very confident / Moderately confident / Not confident | yes |
| `communication` | How good are your communication skills (English + Hindi)? | scale 1–5 | low label `Excellent`, high label `Need Improvement` | yes |
| `canMaintainRecords` | Can you maintain student records, attendance, receipts, and follow-up lists? | choice | Yes / No / With training | yes |

⚠️ **`communication` is inverted: 1 = Excellent, 5 = Need Improvement.** The
trainer set's scales run the opposite way. Each question carries its own
`betterEnd: 'low' | 'high'`, and every filter reads it.

### Section `preference` — "Work Preference" — 3 questions
| id | label | type | options | required |
|---|---|---|---|---|
| `fullTimeOk` | Are you comfortable working for full-time? | choice | Yes / No / Maybe | yes |
| `expectedSalary` | Expected salary: | short | | yes |
| `noticePeriod` | How soon can you join? | choice | Immediately / Within 1 week / Within 15 days / More than 15 days | yes |

### Section `reliability` — "Reliability & Work Commitment" — 6 questions
| id | label | type | options | required |
|---|---|---|---|---|
| `leaveHistory` | Have you ever taken long breaks or frequent leaves in previous jobs? Why? | paragraph | | yes |
| `supervisionStyle` | Do you prefer working under supervision or independently? | choice | Strict supervision / Independent / Balanced | yes |
| `weekendOk` | Are you open to attending occasional weekend workshops or events if needed? | choice | Yes / No | yes |
| `commitments` | Do you have any commitments that may affect your work hours? | choice | Yes / No / Maybe | yes |
| `tenurePlan` | How long do you plan to work with us if selected? | choice | Less than 6 months / 6 months–1 year / 1 year or more | yes |
| `jobType` | What type of job are you applying for? | choice | Full-time (10 hours) / Part-time (6 hours) / Flexible | yes |

### Section `fit` — "Personality & Fit" — 4 questions
| id | label | type | required |
|---|---|---|---|
| `motivation` | What motivates you the most at work? | short | yes |
| `managerView` | How would your previous manager describe your strengths? | paragraph | yes |
| `weakness` | What is one weakness you are trying to improve? | short | yes |
| `whyUs` | Why should Ambrits choose you as a counselor/admin? | paragraph | yes |

### Section `documents` — "Document Upload" — 2 uploads + disclaimer text
| id | label | type | required |
|---|---|---|---|
| `resume` | Upload your latest resume (PDF). | file | yes |
| `photo` | Upload your latest photograph | file | yes |

The Disclaimer is **section text** on this form, not a tick box. The trainer form
makes the same wording a required checkbox. Our form shows it as a required tick
box on both, so consent is recorded either way — that is a deliberate difference
from this form and needs the client's nod.

### Notes carried into the build
- Total: **30 questions** — 7 + 4 + 4 + 3 + 6 + 4 + 2.
- The client hand-types the "1.", "3.", "4." prefixes and the "Questions Numbers
  (1-7)" counts, and they have gone stale. Part A keeps them as they are; Part B
  numbers nothing, so it cannot drift.
- Google caps uploads at 100 MB. We cap at 10 MB.
- Google forces a sign-in and records the applicant's Google account. Anyone
  without a Google account cannot apply today. Our form removes that.
