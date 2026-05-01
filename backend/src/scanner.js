import { readdirSync, statSync } from 'fs'
import { join, relative } from 'path'

// Covers Python, Node, JVM, Go, Rust, PHP, .NET, Ruby, Dart, Swift, and build artifacts
const GLOBAL_EXCLUDE = new Set([
  '.git', '.svn', '.hg',
  '__pycache__', '.venv', 'venv', 'env',
  'node_modules', '.npm', '.next', '.nuxt', '.output', 'coverage', '.turbo',
  '.gradle', '.idea',
  'vendor',
  'bin', 'obj', '.vs',
  '.dart_tool', '.flutter-plugins', '.flutter-plugins-dependencies',
  '.bundle',
  '.DS_Store', '.cache', 'tmp', 'temp',
])

const GLOBAL_GLOB_EXCLUDE = [
  /^.*\.pyc$/, /^.*\.pyo$/, /^.*\.pyd$/,
  /^.*\.egg-info$/,
  /^.*\.class$/, /^.*\.jar$/, /^.*\.iml$/,
  /^.*\.log$/, /^.*\.tmp$/,
  /^\.env$/, /^\.env\..+$/,
  /^Thumbs\.db$/,
]

function isExcluded(name, extraSet) {
  if (GLOBAL_EXCLUDE.has(name)) return true
  if (extraSet.has(name)) return true
  return GLOBAL_GLOB_EXCLUDE.some(re => re.test(name))
}

function walkDir(root, dir, extraSet, nodes) {
  let entries
  try { entries = readdirSync(dir).sort() } catch { return }

  for (const entry of entries) {
    if (isExcluded(entry, extraSet)) continue
    const fullPath = join(dir, entry)
    let stat
    try { stat = statSync(fullPath) } catch { continue }
    const relPath = relative(root, fullPath).replace(/\\/g, '/')
    if (stat.isDirectory()) {
      nodes.push({ path: relPath + '/', type: 'dir' })
      walkDir(root, fullPath, extraSet, nodes)
    } else {
      nodes.push({ path: relPath, type: 'file' })
    }
  }
}

export function scanTemplate(root, excludeExtra = []) {
  const extraSet = new Set(excludeExtra)
  const nodes = []
  walkDir(root, root, extraSet, nodes)
  return nodes
}

export function stripCommonPrefix(nodes) {
  if (!nodes.length) return nodes

  const topLevels = new Set()
  for (const node of nodes) {
    const first = node.path.split('/')[0]
    if (first) topLevels.add(first)
  }
  if (topLevels.size !== 1) return nodes

  const prefix = [...topLevels][0] + '/'
  return nodes
    .filter(n => n.path !== prefix)
    .map(n => ({ ...n, path: n.path.startsWith(prefix) ? n.path.slice(prefix.length) : n.path }))
    .filter(n => n.path)
}

export function detectPathVariables(nodes) {
  const re = /\{\{\s*(\w+)(?:\s*\|\s*\w+)?\s*\}\}/g
  const found = new Set()
  for (const node of nodes) {
    for (const m of node.path.matchAll(re)) found.add(m[1])
  }
  return [...found].sort()
}
