import { describe, it, expect } from 'vitest';
import { addType, removeType, typeChoices, cleanType } from '../employmentTypes';

const LIST = ['Full-Time', 'Part-Time', 'Work From Home'];

describe('addType', () => {
  it('adds a new type at the end', () => {
    expect(addType(LIST, 'Weekend Batch')).toEqual({ list: [...LIST, 'Weekend Batch'], value: 'Weekend Batch' });
  });

  it('trims and collapses spaces', () => {
    expect(addType(LIST, '  Night   Shift ').value).toBe('Night Shift');
  });

  it('ignores a duplicate in any letter case and returns the list unchanged', () => {
    const r = addType(LIST, 'work from HOME');
    expect(r.list).toBe(LIST);
    expect(r.value).toBe('Work From Home');
  });

  it('ignores blank input', () => {
    expect(addType(LIST, '   ')).toEqual({ list: LIST, value: '' });
    expect(addType(LIST, undefined)).toEqual({ list: LIST, value: '' });
  });

  it('caps a type at 40 characters', () => {
    expect(cleanType('x'.repeat(60))).toHaveLength(40);
  });

  it('does not change the list it was given', () => {
    addType(LIST, 'Contract');
    expect(LIST).toEqual(['Full-Time', 'Part-Time', 'Work From Home']);
  });
});

describe('removeType', () => {
  it('removes only the named type', () => {
    expect(removeType(LIST, 'Part-Time')).toEqual(['Full-Time', 'Work From Home']);
  });

  it('is a no-op for a type that is not there', () => {
    expect(removeType(LIST, 'Intern')).toEqual(LIST);
  });
});

describe('typeChoices', () => {
  it('shows the list as it is when the form value is in it', () => {
    expect(typeChoices(LIST, 'Part-Time')).toBe(LIST);
  });

  it('keeps a form\'s own value that HR removed from the list', () => {
    expect(typeChoices(['Full-Time'], 'Internship')).toEqual(['Full-Time', 'Internship']);
  });

  it('adds nothing for an empty value', () => {
    expect(typeChoices(LIST, '')).toBe(LIST);
  });
});
