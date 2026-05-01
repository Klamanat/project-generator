import { existsSync, readdirSync, readFileSync } from 'fs'
import { join } from 'path'
import yaml from 'js-yaml'
import { Router } from 'express'
import { TEMPLATE_STORE } from '../config.js'
import { renderPath } from '../renderer.js'

const router = Router()

function loadTemplate(templateDir) {
  const manifestPath = join(templateDir, 'manifest.yaml')
  const treePath     = join(templateDir, 'tree.json')
  if (!existsSync(manifestPath) || !existsSync(treePath)) return null

  const manifest  = yaml.load(readFileSync(manifestPath, 'utf-8')) ?? {}
  const treeData  = JSON.parse(readFileSync(treePath, 'utf-8'))
  const nodes     = treeData.nodes ?? []
  const fileCount = nodes.filter(n => n.type === 'file').length
  const dirCount  = nodes.filter(n => n.type === 'dir').length

  return { ...manifest, fileCount, dirCount, tree: nodes }
}

router.get('/templates', (_req, res) => {
  if (!existsSync(TEMPLATE_STORE)) return res.json([])
  const results = []
  for (const name of readdirSync(TEMPLATE_STORE).sort()) {
    const detail = loadTemplate(join(TEMPLATE_STORE, name))
    if (!detail) continue
    const { tree, excludeExtra, ...summary } = detail
    results.push(summary)
  }
  res.json(results)
})

router.get('/templates/:id', (req, res) => {
  const detail = loadTemplate(join(TEMPLATE_STORE, req.params.id))
  if (!detail) return res.status(404).json({ detail: 'Template not found' })
  res.json(detail)
})

router.get('/templates/:id/tree', (req, res) => {
  const detail = loadTemplate(join(TEMPLATE_STORE, req.params.id))
  if (!detail) return res.status(404).json({ detail: 'Template not found' })
  const { projectName = '' } = req.query
  if (!projectName) return res.json(detail.tree)
  const vars = { projectName }
  res.json(detail.tree.map(n => ({ ...n, path: renderPath(n.path, vars) })))
})

export default router
