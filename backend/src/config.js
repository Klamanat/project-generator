import { mkdirSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

export const TEMPLATE_STORE = join(__dirname, '../template-store')
mkdirSync(TEMPLATE_STORE, { recursive: true })
