// Small checks for saved runs: a broken or old saved run is ignored and a fresh game starts.
export const nums = (v         , len         )                => Array.isArray(v) && (len === undefined || v.length === len) && v.every((n) => Number.isFinite(n));
export const isObj = (v         )                               => typeof v === 'object' && v !== null;
export const num = (v         )              => Number.isFinite(v);
