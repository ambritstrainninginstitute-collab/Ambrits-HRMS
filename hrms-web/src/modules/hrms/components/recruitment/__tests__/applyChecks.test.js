import { describe, it, expect } from 'vitest';
import { emailOk, phoneOk, sourceTag, contactProblem, resolveJobId, shortNameFor, cleanSlug, linkNameFor, slugProblem } from '../applyChecks';

describe('shortNameFor (the link HR copies)', () => {
  it('the two live forms get their short name; others keep the long id', () => {
    expect(shortNameFor('wyvftZoJGpX5aGgiE79S')).toBe('trainer');
    expect(shortNameFor('UXIVptiTa7qrnDjAqdHH')).toBe('counselor');
    expect(shortNameFor('someOtherFormId')).toBe('');
    expect(shortNameFor(undefined)).toBe('');
  });
  it('a short name always resolves back to the same form', () => {
    for (const id of ['wyvftZoJGpX5aGgiE79S', 'UXIVptiTa7qrnDjAqdHH']) expect(resolveJobId(shortNameFor(id))).toBe(id);
  });
});

describe('resolveJobId (short links)', () => {
  it('short names open the two live forms, in any letter case', () => {
    expect(resolveJobId('trainer')).toBe('wyvftZoJGpX5aGgiE79S');
    expect(resolveJobId('Trainer')).toBe('wyvftZoJGpX5aGgiE79S');
    expect(resolveJobId(' TRAINER ')).toBe('wyvftZoJGpX5aGgiE79S');
    expect(resolveJobId('counselor')).toBe('UXIVptiTa7qrnDjAqdHH');
    expect(resolveJobId('counsellor')).toBe('UXIVptiTa7qrnDjAqdHH');
  });
  it('a long id, an unknown name and empty input pass through unchanged', () => {
    expect(resolveJobId('wyvftZoJGpX5aGgiE79S')).toBe('wyvftZoJGpX5aGgiE79S');
    expect(resolveJobId('some-other-form')).toBe('some-other-form');
    expect(resolveJobId('')).toBe('');
    expect(resolveJobId(undefined)).toBe(undefined);
  });
});

describe('emailOk', () => {
  it.each([
    'a@b.co', 'ayesha.trainer@example.com', 'x+tag@mail.example.org', 'first_last@sub.domain.in', 'A@B.COM', ' padded@example.com ',
    'rahul123@gmail.com', 'name@ambrits.com', 'n@d.travel',
  ])('accepts %s', (v) => expect(emailOk(v)).toBe(true));

  it.each([
    '', ' ', 'plain', '@no-local.com', 'no-at.com', 'two@@at.com', 'sp ace@x.com', 'a@b', 'a@b.', 'a@.com', 'a@b.c', 'a b@c.com',
    'name@exam ple.com', 'x@y.z', null, undefined, 12345, 'a@b.com extra',
  ])('rejects %j', (v) => expect(emailOk(v)).toBe(false));

  it('rejects an address longer than 200 characters', () => {
    expect(emailOk(`${'a'.repeat(190)}@example.com`)).toBe(false);
    expect(emailOk(`${'a'.repeat(100)}@example.com`)).toBe(true);
  });
});

describe('phoneOk', () => {
  it.each([
    '9876512345', '98765 12345', '+91 98765 12345', '+91-98765-12345', '09876512345', '(040) 2345 6789', '040-23456789',
    '919876512345', '+1 (415) 555-2671', '123456789012345',
  ])('accepts %s', (v) => expect(phoneOk(v)).toBe(true));

  it.each([
    '', ' ', '12345', '987651234', '1234567890123456', 'abcdefghij', '98765abcde', '98765 12345 call me', '++919876512345x', '--', '()',
    '98765.12345', '9876512345!', null, undefined,
  ])('rejects %j', (v) => expect(phoneOk(v)).toBe(false));
});

describe('sourceTag', () => {
  it('reads src, utm_source and campaign', () => {
    expect(sourceTag('?src=meta')).toBe('meta');
    expect(sourceTag('?utm_source=facebook&utm_campaign=oct-trainers')).toBe('facebook / oct-trainers');
    expect(sourceTag('?src=insta&utm_campaign=x')).toBe('insta / x');
  });
  it('Meta click id alone is recognised', () => {
    expect(sourceTag('?fbclid=IwAR123')).toBe('Meta ad (auto-detected)');
  });
  it('an explicit tag beats fbclid', () => {
    expect(sourceTag('?src=whatsapp&fbclid=abc')).toBe('whatsapp');
  });
  it('is empty without a tag and survives odd input', () => {
    expect(sourceTag('')).toBe('');
    expect(sourceTag(undefined)).toBe('');
    expect(sourceTag('?other=1')).toBe('');
  });
  it('strips markup and caps the length', () => {
    expect(sourceTag('?src=%3Cscript%3Ealert(1)%3C%2Fscript%3E')).toBe('scriptalert1script');
    expect(sourceTag(`?src=${'a'.repeat(200)}`).length).toBe(40);
  });
});

describe('contactProblem', () => {
  const qs = [{ id: 'fullName' }, { id: 'email' }, { id: 'mobile' }, { id: 'whatsapp' }];
  it('passes good contacts and empty optional ones', () => {
    expect(contactProblem(qs, { fullName: 'A', email: 'a@b.co', mobile: '9876512345' })).toBe('');
    expect(contactProblem(qs, { email: 'a@b.co', mobile: '9876512345', whatsapp: '' })).toBe('');
  });
  it('names the first bad contact', () => {
    expect(contactProblem(qs, { email: 'nope', mobile: '9876512345' })).toMatch(/valid email/);
    expect(contactProblem(qs, { email: 'a@b.co', mobile: '123' })).toMatch(/valid mobile/);
    expect(contactProblem(qs, { email: 'a@b.co', mobile: '9876512345', whatsapp: 'x' })).toMatch(/WhatsApp/);
  });
  it('other questions are not checked', () => {
    expect(contactProblem([{ id: 'city' }], { city: '###' })).toBe('');
  });
});

describe('editable short links (slug)', () => {
  it('cleans what HR types into a URL-safe name', () => {
    expect(cleanSlug('  Admin Counselor 2026! ')).toBe('admin-counselor-2026');
  });
  it('link uses the slug, else the built-in short name, else the id', () => {
    expect(linkNameFor({ id: 'abc', slug: 'Driver' })).toBe('driver');
    expect(linkNameFor({ id: 'wyvftZoJGpX5aGgiE79S' })).toBe('trainer');
    expect(linkNameFor({ id: 'abc' })).toBe('abc');
  });
  it('refuses a name another form already uses', () => {
    expect(slugProblem('driver', 'x', [{ id: 'y', slug: 'driver' }])).toMatch(/already/);
    expect(slugProblem('trainer', 'x', [])).toMatch(/already/);
    expect(slugProblem('trainer', 'wyvftZoJGpX5aGgiE79S', [])).toBe('');
    expect(slugProblem('driver', 'y', [{ id: 'y', slug: 'driver' }])).toBe('');
  });
});

describe('emailOk refuses what the mail server would refuse, so the applied mail is never silently lost', () => {
  it.each(['name@gmail.com,', 'name@gmail.com;', 'name@gmail.com.', 'name@gmail..com', '<name@gmail.com>', 'na,me@gmail.com'])('rejects %s', (v) => expect(emailOk(v)).toBe(false));
  it.each(["d'souza@example.in", 'first.last@sub.example.co.in'])('accepts %s', (v) => expect(emailOk(v)).toBe(true));
});
