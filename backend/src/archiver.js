import AdmZip from 'adm-zip'
import { readFileSync } from 'fs'
import { join } from 'path'
import { TEMPLATE_STORE } from './config.js'
import { renderPath } from './renderer.js'

export function buildZip(templateId, variables) {
  const treePath = join(TEMPLATE_STORE, templateId, 'tree.json')
  const tree = JSON.parse(readFileSync(treePath, 'utf-8')).nodes

  const zip = new AdmZip()

  for (const node of tree) {
    const dest = renderPath(node.path, variables)
    if (!dest) continue

    if (node.type === 'dir') {
      // Explicit directory entry
      const dirPath = dest.endsWith('/') ? dest : dest + '/'
      zip.addFile(dirPath, Buffer.alloc(0), '')
    } else {
      zip.addFile(dest, Buffer.alloc(0), '')
    }
  }

  return zip.toBuffer()
}
