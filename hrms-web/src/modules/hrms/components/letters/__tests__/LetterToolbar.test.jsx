import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import HRLetters from '../HRLetters';
import AtsOfferModal from '../../recruitment/AtsOfferModal';
import { buildOfficialOfferPdf } from '../offerLetterPdf';

// The real jsPDF, with every text call recorded in the font it was really set to. Images and saving are not under test.
const drawn = vi.hoisted(() => []);
const letterDocs = vi.hoisted(() => []);
vi.mock('jspdf', async (importOriginal) => {
  const real = await importOriginal();
  function jsPDF(...args) {
    const pdf = new real.jsPDF(...args);
    const text = pdf.text;
    pdf.text = (t, x, y, ...rest) => {
      const f = pdf.getFont();
      drawn.push({ text: t, x, y, font: f.fontName, style: f.fontStyle, size: pdf.getFontSize() });
      return text.call(pdf, t, x, y, ...rest);
    };
    pdf.addImage = vi.fn();
    pdf.save = vi.fn();
    return pdf;
  }
  return { ...real, jsPDF };
});
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  onSnapshot: vi.fn((q, cb) => { cb({ docs: letterDocs, exists: () => false, data: () => ({}) }); return vi.fn(); }),
  addDoc: vi.fn(), serverTimestamp: vi.fn(), deleteDoc: vi.fn(), doc: vi.fn(), updateDoc: vi.fn(), setDoc: vi.fn(), query: vi.fn(), orderBy: vi.fn(),
}));
vi.mock('../../../../../config/firebase', () => ({ firestore: {}, auth: { currentUser: { email: 'hr@ambrits.com' } } }));
vi.mock('../../../../../components/Toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const BODY = 'Plain start **bold** [font=helvetica]sans *it*[/font]\n\n[align=center][size=16]Big title[/size]\n\n[align=right][font=courier]right side[/font]';
const select = (box, word) => { const s = box.value.indexOf(word); box.setSelectionRange(s, s + word.length); };
const svgRuns = () => [...document.querySelectorAll('[data-testid="letter-page"] text')].map((t) => ({
  text: t.textContent, x: Number(t.getAttribute('x')), y: Number(t.getAttribute('y')), fontSize: Number(t.getAttribute('font-size')),
  weight: t.getAttribute('font-weight'), style: t.getAttribute('font-style'), family: t.getAttribute('font-family'),
}));
const runNamed = (word) => svgRuns().find((r) => r.text.includes(word));

// Every body run must look the same on screen and on paper.
const expectSame = (words) => {
  for (const word of words) {
    const s = runNamed(word);
    const p = drawn.find((d) => d.text === s.text);
    expect(p, word).toBeTruthy();
    expect([p.x, p.y]).toEqual([s.x, s.y]);
    expect(p.size * 25.4 / 72).toBeCloseTo(s.fontSize, 6);
    expect(s.family.toLowerCase()).toContain(p.font);
    expect(p.style.includes('bold')).toBe(s.weight === '700');
    expect(p.style.includes('italic')).toBe(s.style === 'italic');
  }
};

beforeEach(() => {
  drawn.length = 0;
  letterDocs.length = 0;
  vi.stubGlobal('Image', class { set src(_) { queueMicrotask(() => this.onload?.()); } });
});
afterEach(() => vi.unstubAllGlobals());

describe('toolbar on HR letters', () => {
  const openBlank = async () => {
    render(<HRLetters employees={[]} />);
    const cards = screen.getAllByText('Generate');
    fireEvent.click(cards[cards.length - 1]);
    return screen.findByTestId('letter-body');
  };
  const fill = (box, value) => fireEvent.change(box, { target: { value } });

  it('every control has a name, 40px touch size, keeps the selection, and the bar wraps', async () => {
    await openBlank();
    const bar = screen.getByTestId('letter-toolbar');
    expect(bar.style.flexWrap).toBe('wrap');
    const buttons = [...bar.querySelectorAll('button')];
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['Bold (Ctrl+B)', 'Italic (Ctrl+I)', 'Bullet list', 'Font Times', 'Font Helvetica', 'Font Courier', 'Smaller text', 'Bigger text', 'Align left', 'Align center', 'Align right']);
    for (const b of buttons) {
      expect(b.type).toBe('button');
      expect(b.style.height).toBe('40px');
      expect(b.style.minWidth).toBe('40px');
      expect(fireEvent.mouseDown(b)).toBe(false); // default prevented: the text box keeps its selection
    }
  });

  it('font buttons mark the text, the preview shows it, the selection comes back', async () => {
    const box = await openBlank();
    fill(box, 'Please note the deadline');
    select(box, 'deadline');
    fireEvent.click(screen.getByTestId('letter-fmt-font-helvetica'));
    expect(box.value).toBe('Please note the [font=helvetica]deadline[/font]');
    expect(runNamed('deadline').family).toMatch(/Helvetica/);
    expect(runNamed('deadline').text).toBe('deadline');
    await waitFor(() => expect(box.value.slice(box.selectionStart, box.selectionEnd)).toBe('deadline'));
    expect(screen.getByTestId('letter-fmt-font-helvetica').getAttribute('aria-pressed')).toBe('true');
  });

  it('A+ and A- step the size and show it', async () => {
    const box = await openBlank();
    fill(box, 'one word');
    select(box, 'word');
    fireEvent.mouseUp(box);
    expect(screen.getByTestId('letter-fmt-size').textContent).toBe('11.5');
    fireEvent.click(screen.getByTestId('letter-fmt-bigger'));
    expect(box.value).toBe('one [size=12.5]word[/size]');
    expect(screen.getByTestId('letter-fmt-size').textContent).toBe('12.5');
    expect(runNamed('word').fontSize).toBeCloseTo(12.5 * 25.4 / 72, 6);
    await waitFor(() => expect(box.value.slice(box.selectionStart, box.selectionEnd)).toBe('word'));
    fireEvent.click(screen.getByTestId('letter-fmt-smaller'));
    expect(box.value).toBe('one word');
  });

  it('the size shown follows the caret, and a mixed selection shows none', async () => {
    const box = await openBlank();
    fill(box, '[size=14]big[/size] small');
    box.setSelectionRange(10, 10);
    fireEvent.mouseUp(box);
    expect(screen.getByTestId('letter-fmt-size').textContent).toBe('14');
    box.setSelectionRange(0, box.value.length);
    fireEvent.mouseUp(box);
    expect(screen.getByTestId('letter-fmt-size').textContent).toBe('–');
  });

  it('align buttons move the line in the preview; left takes the marker off', async () => {
    const box = await openBlank();
    fill(box, 'Title');
    const leftX = runNamed('Title').x;
    box.setSelectionRange(2, 2);
    fireEvent.click(screen.getByTestId('letter-fmt-center'));
    expect(box.value).toBe('[align=center]Title');
    expect(runNamed('Title').x).toBeGreaterThan(leftX);
    expect(runNamed('Title').text).toBe('Title');
    expect(screen.getByTestId('letter-fmt-center').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByTestId('letter-fmt-left'));
    expect(box.value).toBe('Title');
  });

  it('Ctrl+I works and an ordinary Ctrl key does nothing', async () => {
    const box = await openBlank();
    fill(box, 'one word');
    select(box, 'word');
    fireEvent.keyDown(box, { key: 'i', ctrlKey: true });
    expect(box.value).toBe('one *word*');
    fireEvent.keyDown(box, { key: 'c', ctrlKey: true });
    expect(box.value).toBe('one *word*');
  });

  it('the downloaded PDF draws what the preview shows', async () => {
    letterDocs.push({ id: 'L1', data: () => ({ templateId: 'LT-BLANK', templateName: 'Blank Letter', employeeName: 'General', status: 'Draft', contentData: { letterBody: BODY, date: '2026-10-31' }, createdAt: { toDate: () => new Date() } }) });
    render(<HRLetters employees={[]} />);
    fireEvent.click(screen.getByText('Generated History'));
    fireEvent.click(screen.getByTitle('Download PDF'));
    await waitFor(() => expect(drawn.some((d) => d.text === 'Director')).toBe(true));
    fireEvent.click(screen.getByTitle('View letter'));
    expectSame(['Plain start', 'bold', 'sans', 'it', 'Big title', 'right side', 'Rasshad Ahmed']);
    expect(drawn.find((d) => d.text === 'right side').font).toBe('courier');
  });
});

describe('toolbar on the offer popup', () => {
  const candidate = { id: 'c1', name: 'Amina', position: 'Admission Counselor', email: 'a@example.com', expectedSalary: 35000 };

  it('is there only while customizing, above the text box', () => {
    render(<AtsOfferModal isOpen candidate={candidate} onClose={vi.fn()} onConfirm={vi.fn()} />);
    expect(screen.queryByTestId('letter-toolbar')).toBeNull();
    fireEvent.click(screen.getByText('Customize Letter Text'));
    const box = screen.getByPlaceholderText('Type custom offer letter content...');
    expect(screen.getByTestId('letter-toolbar').compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('buttons and Ctrl+B / Ctrl+I update the live preview and the text sent on confirm; the PDF matches the preview', async () => {
    const onConfirm = vi.fn();
    render(<AtsOfferModal isOpen candidate={candidate} onClose={vi.fn()} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByText('Customize Letter Text'));
    const box = screen.getByPlaceholderText('Type custom offer letter content...');
    fireEvent.change(box, { target: { value: 'Dear Amina,\n\nWelcome aboard today' } });
    select(box, 'Welcome');
    fireEvent.click(screen.getByTestId('letter-fmt-font-courier'));
    select(box, 'Welcome');
    fireEvent.click(screen.getByTestId('letter-fmt-bigger'));
    expect(runNamed('Welcome').family).toMatch(/Courier/);
    select(box, 'aboard');
    fireEvent.keyDown(box, { key: 'b', ctrlKey: true });
    select(box, 'today');
    fireEvent.keyDown(box, { key: 'i', ctrlKey: true });
    expect(runNamed('aboard').weight).toBe('700');
    expect(runNamed('today').style).toBe('italic');
    select(box, 'Dear');
    fireEvent.click(screen.getByTestId('letter-fmt-right'));
    expect(runNamed('Dear').x).toBeGreaterThan(100);

    fireEvent.click(screen.getByRole('button', { name: /Confirm Offer/i }));
    const { letterBody } = onConfirm.mock.calls[0][0];
    expect(letterBody).toBe(box.value);
    expect(letterBody).toContain('[font=courier][size=12.5]Welcome[/size][/font]');

    await buildOfficialOfferPdf({ employeeName: 'Amina', designation: 'Admission Counselor', letterBody });
    expectSame(['Dear', 'Welcome', 'aboard', 'today', 'Rasshad Ahmed']);
  });
});
