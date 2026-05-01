import { Router } from 'express'
import { buildZip } from '../archiver.js'

const router = Router()

router.post('/generate', (req, res) => {
  const { templateId, variables = {} } = req.body
  if (!templateId) return res.status(400).json({ detail: 'templateId is required' })

  try {
    const zipBuffer = buildZip(templateId, variables)
    const projectName = (variables.projectName ?? 'project').replace(/[^a-zA-Z0-9\-_.]/g, '')
    const filename = `${projectName || 'project'}.zip`

    res.setHeader('Content-Type', 'application/zip')
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    res.send(zipBuffer)
  } catch (err) {
    if (err.code === 'ENOENT') return res.status(404).json({ detail: `Template not found: ${templateId}` })
    console.error('[generate] error:', err)
    res.status(500).json({ detail: err.message })
  }
})

export default router
