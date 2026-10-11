// Employment types offered on hiring forms. HR adds and removes them from the form editor;
// the list lives in hrms_settings/config (employmentTypes), the form keeps its own chosen value.

export const cleanType = (raw) => String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 40);

// Adds `raw` unless the list already has it in any letter case. `value` is the spelling the list uses.
export const addType = (list, raw) => {
  const t = cleanType(raw);
  if (!t) return { list, value: '' };
  const hit = list.find((x) => x.toLowerCase() === t.toLowerCase());
  return hit ? { list, value: hit } : { list: [...list, t], value: t };
};

export const removeType = (list, t) => list.filter((x) => x !== t);

// What the picker shows: the list plus the form's own saved value, so an old form never loses its type
// when HR later removes that type from the list.
export const typeChoices = (list, current) => (current && !list.includes(current) ? [...list, current] : list);
