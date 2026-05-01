import type { RegisterResponse, TemplateDetail, TemplateSummary } from '../types'

const BASE = '/api'

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail ?? 'Request failed')
  }
  return res.json() as Promise<T>
}

export async function listTemplates(): Promise<TemplateSummary[]> {
  const res = await fetch(`${BASE}/templates`)
  return handleResponse<TemplateSummary[]>(res)
}

export async function getTemplate(id: string): Promise<TemplateDetail> {
  const res = await fetch(`${BASE}/templates/${id}`)
  return handleResponse<TemplateDetail>(res)
}

export type TemplateSource =
  | { type: 'zip';    file: File }
  | { type: 'folder'; folderPath: string }
  | { type: 'git';    gitUrl: string }

export async function registerTemplate(
  meta: { name: string; description: string; tags: string },
  source: TemplateSource,
): Promise<RegisterResponse> {
  const fd = new FormData()
  fd.append('name', meta.name)
  fd.append('description', meta.description)
  fd.append('tags', meta.tags)
  fd.append('variables', '[]')
  fd.append('excludeExtra', '[]')

  if (source.type === 'zip')    fd.append('file',       source.file)
  if (source.type === 'folder') fd.append('folderPath', source.folderPath)
  if (source.type === 'git')    fd.append('gitUrl',     source.gitUrl)

  const res = await fetch(`${BASE}/admin/templates`, { method: 'POST', body: fd })
  return handleResponse<RegisterResponse>(res)
}

export async function deleteTemplate(id: string): Promise<void> {
  const res = await fetch(`${BASE}/admin/templates/${id}`, { method: 'DELETE' })
  await handleResponse<unknown>(res)
}

export async function generateZip(
  templateId: string,
  variables: Record<string, string>,
): Promise<void> {
  const res = await fetch(`${BASE}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ templateId, variables }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail ?? 'Generation failed')
  }

  const blob = await res.blob()
  const projectName = variables['projectName'] ?? 'project'
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${projectName}.zip`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
