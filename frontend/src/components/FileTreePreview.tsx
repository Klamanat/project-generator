import type { TreeNode } from '../types'

interface Props {
  nodes: TreeNode[]
}

const EXT_ICONS: Record<string, string> = {
  py: '🐍', pyi: '🐍',
  ts: '📘', tsx: '📘',
  js: '📙', jsx: '📙', mjs: '📙', cjs: '📙',
  java: '☕', kt: '🔷', kts: '🔷', scala: '🔴',
  go: '🐹',
  rs: '🦀',
  php: '🐘',
  rb: '💎',
  cs: '💜', fs: '💜',
  swift: '🍊',
  dart: '💙',
  cpp: '⚙️', cc: '⚙️', c: '⚙️', h: '⚙️', hpp: '⚙️',
  md: '📝', mdx: '📝',
  json: '📋', jsonc: '📋',
  yaml: '⚙️', yml: '⚙️',
  toml: '⚙️', ini: '⚙️', cfg: '⚙️',
  sh: '⚡', bash: '⚡', zsh: '⚡', bat: '⚡', ps1: '⚡',
  css: '🎨', scss: '🎨', sass: '🎨', less: '🎨',
  html: '🌐', htm: '🌐', vue: '🌐', svelte: '🌐',
  sql: '🗄️',
  xml: '📄', svg: '🖼️', png: '🖼️', jpg: '🖼️', gif: '🖼️',
  env: '🔐', gitignore: '🔧', dockerignore: '🔧',
  lock: '🔒',
  txt: '📄', csv: '📄',
}

function getIcon(node: TreeNode): string {
  if (node.type === 'dir') return '📁'
  const name = node.path.split('/').filter(Boolean).pop() ?? ''
  const lower = name.toLowerCase()
  if (lower === 'dockerfile') return '🐳'
  if (lower === 'makefile') return '⚙️'
  if (lower === 'readme.md') return '📖'
  if (lower.startsWith('.env')) return '🔐'
  if (lower.startsWith('.git')) return '🔧'
  const ext = lower.split('.').pop() ?? ''
  return EXT_ICONS[ext] ?? '📄'
}

function getDepth(path: string): number {
  const clean = path.endsWith('/') ? path.slice(0, -1) : path
  return clean.split('/').filter(Boolean).length - 1
}

function getName(path: string): string {
  const clean = path.endsWith('/') ? path.slice(0, -1) : path
  return clean.split('/').filter(Boolean).pop() ?? path
}

export function FileTreePreview({ nodes }: Props) {
  if (nodes.length === 0) {
    return <p className="text-gray-400 text-sm p-4 text-center">No structure to preview</p>
  }

  return (
    <div className="font-mono text-sm">
      {nodes.map((node, i) => {
        const depth = getDepth(node.path)
        const name  = getName(node.path)
        const isDir = node.type === 'dir'

        return (
          <div
            key={i}
            className={`flex items-center gap-1.5 py-[3px] rounded-sm hover:bg-gray-50
              ${isDir ? 'text-gray-800 font-medium' : 'text-gray-600'}`}
            style={{ paddingLeft: `${depth * 16 + 10}px` }}
          >
            <span className="text-base leading-none select-none">{getIcon(node)}</span>
            <span className="truncate">{name}{isDir ? '/' : ''}</span>
          </div>
        )
      })}
    </div>
  )
}
