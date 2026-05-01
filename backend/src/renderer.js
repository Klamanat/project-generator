const FILTERS = {
  snake:  s => s.replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2').replace(/([a-z\d])([A-Z])/g, '$1_$2').replace(/[\s-]+/g, '_').toLowerCase(),
  kebab:  s => s.replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2').replace(/([a-z\d])([A-Z])/g, '$1-$2').replace(/[\s_]+/g, '-').toLowerCase(),
  pascal: s => s.split(/[\s\-_]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(''),
  camel:  s => { const p = s.split(/[\s\-_]+/).filter(Boolean); return p.length ? p[0].toLowerCase() + p.slice(1).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('') : s },
  upper:  s => s.replace(/[\s-]+/g, '_').toUpperCase(),
  dot:    s => s.replace(/[\s\-_]+/g, '.').toLowerCase(),
  path:   s => s.replace(/[\s\-_.]+/g, '/').toLowerCase(),
  lower:  s => s.toLowerCase(),
  title:  s => s.split(/[\s\-_]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' '),
}

const VAR_RE = /\{\{\s*(\w+)(?:\s*\|\s*(\w+))?\s*\}\}/g

export function renderPath(path, variables) {
  return path.replace(VAR_RE, (match, varName, filterName) => {
    const value = variables[varName] ?? match
    return filterName && FILTERS[filterName] ? FILTERS[filterName](value) : value
  })
}
