// Pure helpers behind CandidateAvatar (no Firebase here, so they unit-test on their own).

// At most `max` jobs run at once, the rest wait their turn. run(fn) resolves/rejects with fn's own outcome.
export const limiter = (max) => {
  let active = 0;
  const queue = [];
  const pump = () => {
    while (active < max && queue.length) {
      const { fn, res, rej } = queue.shift();
      active += 1;
      Promise.resolve().then(fn).then(res, rej).finally(() => { active -= 1; pump(); });
    }
  };
  return (fn) => new Promise((res, rej) => { queue.push({ fn, res, rej }); pump(); });
};

// load(key, ...args) runs once per key and every caller shares that promise. A failure is forgotten so the next try can succeed.
export const cacheById = (load) => {
  const seen = new Map();
  return (key, ...args) => {
    if (!seen.has(key)) seen.set(key, load(key, ...args).catch((e) => { seen.delete(key); throw e; }));
    return seen.get(key);
  };
};
