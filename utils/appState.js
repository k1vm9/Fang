function validateAppState(input) {
  let value = input;
  if (typeof input === 'string') { try { value = JSON.parse(input); } catch { throw new Error('AppState must be valid JSON.'); } }
  if (!Array.isArray(value)) throw new Error('AppState must be a JSON array.');
  if (!value.length) throw new Error('AppState array cannot be empty.');
  const normalized = value.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('AppState contains an invalid cookie entry.');
    const key = typeof item.key === 'string' && item.key.trim() ? item.key.trim() : (typeof item.name === 'string' && item.name.trim() ? item.name.trim() : '');
    if (!key || !Object.hasOwn(item, 'value')) throw new Error('AppState contains an invalid cookie entry.');
    const out = { ...item, key };
    if (typeof out.name !== 'string') out.name = key;
    return out;
  });
  return normalized;
}
module.exports = { validateAppState };
