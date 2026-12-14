/** Small declarative judge used by Practice Mode. Conditons live in content data. */
export function getByPath(object, path) {
  if (!path) return object;
  return path.split('.').reduce((value, key) => {
    if (value === null || value === undefined) return undefined;
    return value[key];
  }, object);
}

function evaluateCondition(result, condition) {
  const actual = getByPath(result, condition.path);
  switch (condition.op) {
    case 'eq':
      return actual === condition.value;
    case 'neq':
      return actual !== condition.value;
    case 'truthy':
      return Boolean(actual);
    case 'falsy':
      return !actual;
    case 'includes':
      return String(actual ?? '').includes(String(condition.value ?? ''));
    case 'lengthGt':
      return (actual?.length ?? 0) > condition.value;
    case 'lengthLt':
      return (actual?.length ?? 0) < condition.value;
    case 'gt':
      return Number(actual) > Number(condition.value);
    case 'lt':
      return Number(actual) < Number(condition.value);
    default:
      return false;
  }
}

export function evaluateJudge(result, judge) {
  if (!judge) return false;
  const all = judge.all ?? (Array.isArray(judge) ? judge : null);
  if (all) return all.every((condition) => evaluateCondition(result, condition));
  const any = judge.any ?? [];
  return any.some((condition) => evaluateCondition(result, condition));
}
