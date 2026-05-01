import AdmZip from 'adm-zip'
import { spawnSync } from 'child_process'
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { randomUUID } from 'crypto'
import yaml from 'js-yaml'
import multer from 'multer'
import { Router } from 'express'
import { TEMPLATE_STORE } from '../config.js'
import { detectPathVariables, scanTemplate, stripCommonPrefix } from '../scanner.js'

const router = Router()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 100 * 1024 * 1024 } })

// ── Source resolution ─────────────────────────────────────────────────────────
// Returns the directory to scan. `needsCleanup` = true means we own the tmpDir.

function resolveSourceZip(fileBuffer, tmpDir) {
  const zip = new AdmZip(fileBuffer)
  for (const entry of zip.getEntries()) {
    const p = entry.entryName
    if (p.includes('..') || p.startsWith('/') || p.startsWith('\\')) continue
    try { zip.extractEntryTo(entry, tmpDir, true, true) } catch { /* skip bad entries */ }
  }
  return { dir: tmpDir, needsCleanup: true }
}

function resolveSourceFolder(folderPath) {
  const p = folderPath.trim()
  if (!existsSync(p)) throw new Error(`Folder not found: ${p}`)
  if (!statSync(p).isDirectory()) throw new Error(`Path is not a directory: ${p}`)
  return { dir: p, needsCleanup: false }
}

function resolveSourceGit(gitUrl, tmpDir) {
  const url = gitUrl.trim()
  if (!/^https?:\/\/.+/.test(url) && !/^git@.+/.test(url)) {
    throw new Error('Invalid Git URL. Must start with https:// or git@')
  }

  const result = spawnSync('git', ['clone', '--depth', '1', url, tmpDir], {
    stdio: 'pipe',
    timeout: 120_000,  // 2 min
    encoding: 'utf-8',
  })

  if (result.status !== 0) {
    const msg = (result.stderr ?? result.stdout ?? '').trim()
    throw new Error(`git clone failed: ${msg || 'unknown error'}`)
  }
  return { dir: tmpDir, needsCleanup: true }
}

// ── Shared save logic ─────────────────────────────────────────────────────────

function saveTemplate(sourceDir, { name, description, tags, varData, extraExcludes }) {
  let nodes = scanTemplate(sourceDir, extraExcludes)
  nodes = stripCommonPrefix(nodes)

  const detectedVars = detectPathVariables(nodes)

  const providedNames = new Set(varData.map(v => v.name))
  const varDefs = [...varData]
  for (const varName of detectedVars) {
    if (!providedNames.has(varName)) {
      varDefs.push({
        name: varName,
        label: varName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        description: '',
        type: 'string',
        options: [],
        default: 'my-project',
        required: true,
        validation: '',
      })
    }
  }

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const templateId = `${slug}-${randomUUID().slice(0, 8)}`
  const templateDir = join(TEMPLATE_STORE, templateId)
  mkdirSync(templateDir, { recursive: true })

  writeFileSync(join(templateDir, 'tree.json'), JSON.stringify({ nodes }, null, 2), 'utf-8')

  const tagList = tags.split(',').map(t => t.trim()).filter(Boolean)
  const manifest = {
    id: templateId,
    name,
    description,
    tags: tagList,
    createdAt: new Date().toISOString().slice(0, 10),
    variables: varDefs,
    excludeExtra: extraExcludes,
  }
  writeFileSync(join(templateDir, 'manifest.yaml'), yaml.dump(manifest, { allowUnicode: true }), 'utf-8')

  return {
    id: templateId,
    name,
    fileCount: nodes.filter(n => n.type === 'file').length,
    dirCount:  nodes.filter(n => n.type === 'dir').length,
    detectedPathVars: detectedVars,
    tree: nodes,
  }
}

// ── POST /admin/templates ─────────────────────────────────────────────────────

router.post('/templates', upload.single('file'), async (req, res) => {
  const { name, description = '', tags = '', variables = '[]', excludeExtra = '[]', folderPath, gitUrl } = req.body

  if (!name?.trim()) return res.status(400).json({ detail: 'name is required' })

  let extraExcludes, varData
  try {
    extraExcludes = JSON.parse(excludeExtra)
    varData = JSON.parse(variables)
  } catch {
    return res.status(400).json({ detail: 'Invalid JSON in variables or excludeExtra' })
  }

  const tmpDir = join(tmpdir(), `projgen-${Date.now()}`)
  mkdirSync(tmpDir, { recursive: true })

  let sourceDir = null
  let needsCleanup = true

  try {
    // ── Resolve source ──────────────────────────────────────────────────────
    if (req.file) {
      ;({ dir: sourceDir, needsCleanup } = resolveSourceZip(req.file.buffer, tmpDir))
    } else if (folderPath?.trim()) {
      ;({ dir: sourceDir, needsCleanup } = resolveSourceFolder(folderPath))
    } else if (gitUrl?.trim()) {
      ;({ dir: sourceDir, needsCleanup } = resolveSourceGit(gitUrl, tmpDir))
    } else {
      return res.status(400).json({ detail: 'Provide a ZIP file, folderPath, or gitUrl' })
    }

    // ── Scan + save ─────────────────────────────────────────────────────────
    const result = saveTemplate(sourceDir, {
      name: name.trim(), description, tags, varData, extraExcludes,
    })

    res.json(result)
  } catch (err) {
    console.error('[admin] register error:', err.message)
    res.status(500).json({ detail: err.message ?? 'Internal server error' })
  } finally {
    if (needsCleanup) rmSync(tmpDir, { recursive: true, force: true })
  }
})

// ── DELETE /admin/templates/:id ───────────────────────────────────────────────

router.delete('/templates/:id', (req, res) => {
  const templateDir = join(TEMPLATE_STORE, req.params.id)
  try {
    rmSync(templateDir, { recursive: true, force: true })
    res.json({ message: 'Deleted' })
  } catch {
    res.status(404).json({ detail: 'Template not found' })
  }
})

export default router
