import { offerLetterBody } from '../letters/offerLetterPdf';
import { statusPatch } from '../letters/letterStatus';

// The hrms_letters document written when HR extends an offer from the ATS. Built AFTER the email is attempted so the
// status is true: delivered -> "Sent by email" (+ who/when/how, exactly as HR Letters records it), anything else -> Draft.
// (It used to be saved as "Issued" before sending, a status HR Letters does not know, which also counted a failed
// email as sent.) The caller adds `createdAt`.
export function buildOfferLetterRecord({ candidate, offerData, mailRes, by, now = new Date().toISOString() }) {
  const salary = offerData.offeredSalary || offerData.salary;
  const location = offerData.workLocation || offerData.location;
  const sent = Boolean(offerData.sendEmail && mailRes && mailRes.sent);
  return {
    templateId: 'LT-OFF',
    templateName: 'Offer Letter',
    employeeId: candidate.id || '',
    employeeName: candidate.name || 'Candidate',
    candidateId: candidate.id || '',
    ...(candidate.bgvSkipReason ? { bgvSkipReason: candidate.bgvSkipReason } : {}),
    contentData: {
      date: now.split('T')[0],
      employeeName: candidate.name || 'Candidate',
      employeeId: candidate.id || '',
      department: candidate.department || 'Academic Faculty & Operations',
      designation: candidate.position || 'Faculty Trainer',
      salary,
      joiningDate: offerData.joiningDate,
      location,
      offerNotes: offerData.offerNotes || '',
      recipientEmail: offerData.recipientEmail || candidate.email,
      letterBody: offerData.letterBody || offerLetterBody({
        employeeName: candidate.name,
        designation: candidate.position,
        department: candidate.department,
        salary,
        joiningDate: offerData.joiningDate,
        location,
        offerNotes: offerData.offerNotes,
      }),
    },
    ...statusPatch(sent ? 'Sent by email' : 'Draft', by, now),
    generatedBy: by,
  };
}
