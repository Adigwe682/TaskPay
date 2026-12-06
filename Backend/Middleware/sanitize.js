const clean = (v) => {
  if (typeof v !== "string") return v;
  return v
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, "")
    .trim();
};

const deepClean = (obj) => {
  if (Array.isArray(obj)) return obj.map(deepClean);
  if (obj && typeof obj === "object") {
    const out = {};
    for (const k of Object.keys(obj)) out[k] = deepClean(obj[k]);
    return out;
  }
  return clean(obj);
};

const sanitize = (req, res, next) => {
  if (req.body) req.body = deepClean(req.body);
  next();
};

export default sanitize;
