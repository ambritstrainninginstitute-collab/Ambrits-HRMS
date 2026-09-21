# Form 2 of 2 — Trainer Pre-Screening Form — Ambrits Training Hub

Sent for: **Faculty / Trainer** positions (IELTS / PTE / Duolingo / Spoken English).
Link: https://forms.gle/F2zhhG9xRchfunUd6
Responses sheet: https://docs.google.com/spreadsheets/d/1fDdWMfQLUqhlcz30jQviCohhLl5ITtpEXr8o-AD2dzM

Captured 2026-09-20 from the live form. **Part A below is verbatim** — every
section title, every question, every option and every scale end label, in form
order, with the client's own numbering left exactly as he typed it, including the
two questions both labelled "2." and the spelling as written. Part B is the build
spec derived from it.

---

# PART A — VERBATIM

## Opening page

```
Trainer Pre-Screening Form — Ambrits Training Hub
Welcome to Ambrits Training Hub.
Please fill out this pre-screening form accurately to help us evaluate your suitability for the role of Trainer (IELTS / PTE / Duolingo / Spoken English).

Your responses will assist our team in shortlisting candidates for the next stage of the recruitment process.
Only shortlisted applicants will be contacted for the interview.

Thank you for your interest in working with us.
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
Questions 1 - 6

1. Your Full Name
*

3. WhatsApp Number
*

4. Email Address
*

5. Current Location/ City
*

6. Age
*
```

## Page: Education & Certification

```
Education & Certification
Questions 1 - 4

1. Highest Qualification
*

2. Are you certified in any of the following?
*
CELTA
TESOL
TEFL
IELTS Trainer Certification
PTE Trainer Certification
Spoken English Trainer Certification
Attended any TTT programs by IELTS/PTE/TOEFL
None of the above

3. Have you taken IELTS/PTE/Duolingo/Languagecert yourself?
*
Yes, IELTS
Yes, PTE
Yes, Duolingo
Yes, Languagecert
None of the above
Other:

4. Your IELTS/PTE/Duolingo/Languagecert score (if applicable)
*
```

## Page: Experience

```
Experience
Questions 1 - 4

1. Total teaching/training experience
*
0 - 1 year
1 - 3 years
3 - 5 years
5+ years

2. Experience specifically in:
*
IELTS Training
PTE Training
Duolingo Training
Spoken English Training
English Grammar Training
Voice and Accent Training
None

3. Have you worked in any institute before?
*
Yes
No

4. If yes, mention institute name and your role
```

## Page: Skill Assessment

```
Skill Assessment 
Questions 1 - 8

1. How would you rate your grammar proficiency? (1–5)
*
Very Low
1
2
3
4
5
Good

2. How comfortable are you teaching adult students? (1–5)
*
Not Confident 
1
2
3
4
5
Highly Confident

3. How would you rate your English speaking skills? (1–5)
*
Very Weak
1
2
3
4
5
Excellent

4. How would you rate your writing evaluation skills? (1–5)
*
Very Low
1
2
3
4
5
Excellent

5. How would you rate your ability to conduct mock tests? (1–5)
*
Very Low
1
2
3
4
5
Excellent

7. Are you comfortable training students of mixed levels?
*
Yes
No
Depends

8. Are you comfortable teaching online classes?
*
Yes
No
Both online & offline
```

## Page: Availability & Salary

```
Availability & Salary
Questions 1 - 4

Are you willing and able to work from our institute location (physical/on-site work)?
*
Yes
No
Preferring online job from home only

2. What are your preferred working hours/shift?
*
Part-time (6 hours)
Full-time (10 hours)

3. What is your expected salary
*

4. What is your notice period? (If currently working)
*
Immediately available
15 Days
30 Days
45 Days
60 Days
More than 60 Days
```

## Page: Additional Questions

```
Additional Questions
Questions 1 - 6

1. Why do you want to work with Ambrits Training Hub?
*

2. What is your teaching style or approach?
*

3. How would you rate yourself in coverting candidates from demos to admissions?
*
1
 
2
 
3
 
4
 
5
 

4. Add the updated CV
*
Upload 1 supported file. Max 100 MB.

5. Attach any certificates (optional)
Upload 1 supported file. Max 100 MB.

2. Please attach your recent photo
*
Upload 1 supported file. Max 100 MB.

6. Declaration (Submit only if you are sure)
*
I certify that all information I provide in this form is true, complete, and accurate to the best of my knowledge. I understand that providing false or misleading information, or omitting relevant details, may result in disqualification from the hiring process or termination of employment if discovered later.
```

---

# PART B — BUILD SPEC (`hrms_screening_sets/trainer`)

Question ids are stable and never reused. Labels are copied from Part A
character for character, including `Current Location/ City` with its spacing.

### Section `personal` — "Personal Information" — 5 questions
| id | label | type | required |
|---|---|---|---|
| `fullName` | Your Full Name | short | yes |
| `whatsapp` | WhatsApp Number | short | yes |
| `email` | Email Address | short | yes |
| `location` | Current Location/ City | short | yes |
| `age` | Age | short | yes |

⚠️ This set asks for a WhatsApp number only. `admin_counselor` asks for a mobile
number **and** a WhatsApp number. Open question for the client: should trainers be
asked for a mobile number too, or does WhatsApp stay the only number?

### Section `education` — "Education & Certification" — 4 questions
| id | label | type | options | required |
|---|---|---|---|---|
| `qualification` | Highest Qualification | short | | yes |
| `certifications` | Are you certified in any of the following? | multi | CELTA / TESOL / TEFL / IELTS Trainer Certification / PTE Trainer Certification / Spoken English Trainer Certification / Attended any TTT programs by IELTS/PTE/TOEFL / None of the above | yes |
| `tookTestSelf` | Have you taken IELTS/PTE/Duolingo/Languagecert yourself? | choice + other | Yes, IELTS / Yes, PTE / Yes, Duolingo / Yes, Languagecert / None of the above | yes |
| `ownScore` | Your IELTS/PTE/Duolingo/Languagecert score (if applicable) | short | | yes |

⚠️ `Attended any TTT programs by IELTS/PTE/TOEFL` holds slashes inside one
option, and `Yes, IELTS` holds a comma. Options are an array — never split them
on "/" or ",".

⚠️ `ownScore` is marked required but reads "(if applicable)". A fresher with no
test score has nothing valid to type. Our form should accept "N/A" rather than
block them, or the client should make it optional. Needs his answer.

### Section `experience` — "Experience" — 4 questions
| id | label | type | options | required |
|---|---|---|---|---|
| `totalExperience` | Total teaching/training experience | choice | 0 - 1 year / 1 - 3 years / 3 - 5 years / 5+ years | yes |
| `specialisation` | Experience specifically in: | multi | IELTS Training / PTE Training / Duolingo Training / Spoken English Training / English Grammar Training / Voice and Accent Training / None | yes |
| `workedInInstitute` | Have you worked in any institute before? | choice | Yes / No | yes |
| `instituteDetails` | If yes, mention institute name and your role | paragraph | | **no — optional** |

### Section `skills` — "Skill Assessment" — 7 questions
| id | label | type | scale ends | required |
|---|---|---|---|---|
| `grammar` | How would you rate your grammar proficiency? (1–5) | scale 1–5 | 1 `Very Low` … 5 `Good` | yes |
| `adultStudents` | How comfortable are you teaching adult students? (1–5) | scale 1–5 | 1 `Not Confident` … 5 `Highly Confident` | yes |
| `speaking` | How would you rate your English speaking skills? (1–5) | scale 1–5 | 1 `Very Weak` … 5 `Excellent` | yes |
| `writingEvaluation` | How would you rate your writing evaluation skills? (1–5) | scale 1–5 | 1 `Very Low` … 5 `Excellent` | yes |
| `mockTests` | How would you rate your ability to conduct mock tests? (1–5) | scale 1–5 | 1 `Very Low` … 5 `Excellent` | yes |
| `mixedLevels` | Are you comfortable training students of mixed levels? | choice | Yes / No / Depends | yes |
| `onlineClasses` | Are you comfortable teaching online classes? | choice | Yes / No / Both online & offline | yes |

⚠️ **All five scales here run low → high, so 5 is the good answer.** The
`admin_counselor` set's `communication` scale runs the other way. Polarity lives
on the question (`betterEnd`), never in shared filter code.

### Section `availability` — "Availability & Salary" — 4 questions
| id | label | type | options | required |
|---|---|---|---|---|
| `onSiteOk` | Are you willing and able to work from our institute location (physical/on-site work)? | choice | Yes / No / Preferring online job from home only | yes |
| `shift` | What are your preferred working hours/shift? | choice | Part-time (6 hours) / Full-time (10 hours) | yes |
| `expectedSalary` | What is your expected salary | short | | yes |
| `noticePeriod` | What is your notice period? (If currently working) | choice | Immediately available / 15 Days / 30 Days / 45 Days / 60 Days / More than 60 Days | yes |

### Section `additional` — "Additional Questions" — 7 items
| id | label | type | required |
|---|---|---|---|
| `whyUs` | Why do you want to work with Ambrits Training Hub? | paragraph | yes |
| `teachingStyle` | What is your teaching style or approach? | paragraph | yes |
| `demoConversion` | How would you rate yourself in coverting candidates from demos to admissions? | scale 1–5, no end labels | yes |
| `cv` | Add the updated CV | file | yes |
| `certificates` | Attach any certificates (optional) | file | **no — optional** |
| `photo` | Please attach your recent photo | file | yes |
| `declaration` | Declaration (Submit only if you are sure) | checkbox | yes |

⚠️ `demoConversion` contains the client's typo — "coverting" instead of
"converting". Part A keeps it verbatim. Ask before fixing it on our form: it is
his wording and he may want it left alone.

The declaration is a **required tick box** here. Store it as
`declarationAccepted: true` with a timestamp — it is the applicant's consent
record, not decoration.

### Notes carried into the build
- Total: **31 items** — 5 + 4 + 4 + 7 + 4 + 7.
- Two questions are genuinely optional (`instituteDetails`, `certificates`), so
  `required` is per question, not per form.
- Three uploads, against two on `admin_counselor`.
- The client hand-types the "1.", "2.", "7." prefixes; this form has **two
  questions both labelled "2."** in Additional Questions, which proves the
  numbering carries no meaning. Part A keeps it, Part B numbers nothing.
- Google caps uploads at 100 MB. We cap at 10 MB.
