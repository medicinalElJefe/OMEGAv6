export const revisionOf = title =>
  (String(title || '').match(/\b(?:R\d+(?:\.\d+)?|C\d+)\b/i) || [])[0]?.toUpperCase() || '';
