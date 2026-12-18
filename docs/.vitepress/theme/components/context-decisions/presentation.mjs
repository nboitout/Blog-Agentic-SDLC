// Only localize the presentation. Validation order, source IDs, code and
// the size estimate always use the original deterministic simulation state.
export function presenter(copy) {
  const parts = Object.keys(copy).filter(key => key.length >= 5)
    .sort((a, b) => b.length - a.length)
    .map(key => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const phrases = parts.length ? new RegExp(parts.join('|'), 'g') : null
  return value => {
    if (!phrases || typeof value !== 'string') return value
    const exact = copy[value.trim().replace(/\s+/g, ' ')]
    if (exact) return exact
    return value.replace(phrases, key => copy[key])
  }
}
