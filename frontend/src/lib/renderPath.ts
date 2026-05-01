import type { TreeNode } from '../types'

// ── Filters — mirror of backend renderer.py ──────────────────────────────────

function toSnake(s: string): string {
  return s
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .replace(/([a-z\d])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .toLowerCase()
}

function toKebab(s: string): string {
  return s
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-z\d])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase()
}

function toPascal(s: string): string {
  return s
    .split(/[\s\-_]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('')
}

function toCamel(s: string): string {
  const parts = s.split(/[\s\-_]+/).filter(Boolean)
  if (!parts.length) return s
  return parts[0].toLowerCase() + parts.slice(1).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('')
}

function toTitle(s: string): string {
  return s.split(/[\s\-_]+/).filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')
}

const FILTERS: Record<string, (s: string) => string> = {
  snake:  toSnake,
  kebab:  toKebab,
  pascal: toPascal,
  camel:  toCamel,
  upper:  s => s.replace(/[\s-]+/g, '_').toUpperCase(),
  dot:    s => s.replace(/[\s\-_]+/g, '.').toLowerCase(),
  path:   s => s.replace(/[\s\-_.]+/g, '/').toLowerCase(),
  lower:  s => s.toLowerCase(),
  title:  toTitle,
}

const VAR_RE = /\{\{\s*(\w+)(?:\s*\|\s*(\w+))?\s*\}\}/g

export function renderPath(path: string, variables: Record<string, string>): string {
  return path.replace(VAR_RE, (_match, varName: string, filterName: string | undefined) => {
    const value = variables[varName] ?? _match
    if (filterName && FILTERS[filterName]) {
      return FILTERS[filterName](value)
    }
    return value
  })
}

export function renderTree(nodes: TreeNode[], variables: Record<string, string>): TreeNode[] {
  return nodes.map(node => ({ ...node, path: renderPath(node.path, variables) }))
}
