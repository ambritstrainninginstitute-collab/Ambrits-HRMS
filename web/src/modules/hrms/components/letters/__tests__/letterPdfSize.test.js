import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { jsPDF } from 'jspdf';
import { PAGE, IMG_COMPRESSION } from '../letterLayout';

// A letter PDF must stay small enough to email and share. The letterhead PNG has an alpha channel; without compression
// jsPDF stores raw pixels (35.6 MB) and Google rejects the email request (over 32 MB) before it ever reaches sendHrMail.
// (plain path join: Vite rewrites `new URL(template, import.meta.url)` and points it at the drive root)
const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../../public');
const png = (f) => new Uint8Array(readFileSync(path.join(PUBLIC, f)));

describe('letter PDF size', () => {
  it('a 2-page letter with letterhead, signature and stamp stays under 3 MB', () => {
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
    const head = png('ambrits_letterhead.png');
    [0, 1].forEach((i) => {
      if (i) pdf.addPage();
      pdf.addImage(head, 'PNG', 0, 0, PAGE.w, PAGE.h, 'letterhead', IMG_COMPRESSION);
    });
    pdf.addImage(png('ambrits_signature.png'), 'PNG', 140, 240, 40, 20, 'signature', IMG_COMPRESSION);
    pdf.addImage(png('ambrits_stamp_seal.png'), 'PNG', 90, 235, 30, 30, 'stamp', IMG_COMPRESSION);
    expect(pdf.output('arraybuffer').byteLength).toBeLessThan(3 * 1024 * 1024);
  }, 30000);
});
