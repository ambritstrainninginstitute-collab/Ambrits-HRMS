import { it, expect } from 'vitest';
import { demo } from '../bgvRules';

it('BGV requirements, payslip months and the offer gate', () => expect(demo()).toBe(true));
