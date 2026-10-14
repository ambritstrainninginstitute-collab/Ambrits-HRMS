import { describe, it, expect } from 'vitest';
import { validateForm, blankSections, newQuestion, liveQuestions, MAX_FILES } from '../formRules';

const form = (sections = blankSections(), title = 'IELTS Trainer') => ({ title, sections });

describe('validateForm', () => {
  it('accepts a blank form with its locked contact fields', () => {
    expect(validateForm(form())).toEqual([]);
  });

  it('requires a title', () => {
    expect(validateForm(form(blankSections(), ' '))).toContain('Role / form title is required.');
  });

  it('refuses a form without its contact fields', () => {
    const s = blankSections();
    s[0].questions = s[0].questions.filter((q) => q.id !== 'email');
    expect(validateForm(form(s)).join(' ')).toMatch(/Email/);
  });

  it('accepts whatsapp in place of mobile (the trainer form has no mobile)', () => {
    const s = blankSections();
    s[0].questions[2] = { id: 'whatsapp', label: 'WhatsApp', type: 'short', required: true };
    expect(validateForm(form(s))).toEqual([]);
  });

  it('a hidden locked field counts as missing', () => {
    const s = blankSections();
    s[0].questions[0].hidden = true;
    expect(validateForm(form(s)).join(' ')).toMatch(/Full Name/);
  });

  it('choice questions need two options', () => {
    const s = blankSections();
    s[0].questions.push({ ...newQuestion('choice'), label: 'Shift', options: ['Morning'] });
    expect(validateForm(form(s)).join(' ')).toMatch(/2 options/);
  });

  it(`caps file uploads at ${MAX_FILES} (the database refuses more)`, () => {
    const s = blankSections();
    for (let i = 0; i < MAX_FILES + 1; i++) s[0].questions.push({ ...newQuestion('file'), label: `Doc ${i}` });
    expect(validateForm(form(s)).join(' ')).toMatch(/file uploads/);
  });

  it('new question ids never collide', () => {
    const ids = new Set(Array.from({ length: 200 }, () => newQuestion().id));
    expect(ids.size).toBe(200);
  });

  it('hidden questions are dropped from the live form', () => {
    const s = blankSections();
    s[0].questions.push({ ...newQuestion(), label: 'Old', hidden: true });
    expect(liveQuestions(s).map((q) => q.label)).not.toContain('Old');
  });
});
