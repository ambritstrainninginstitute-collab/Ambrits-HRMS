// Stored links come from employees and applicants: only web links may reach window.open or href.
export const safeHttpUrl = (u) => (typeof u === 'string' && /^\s*https?:\/\//i.test(u) ? u : undefined);
