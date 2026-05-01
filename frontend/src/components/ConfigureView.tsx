import { useMemo, useState } from 'react'
import { generateZip } from '../lib/api'
import { renderTree } from '../lib/renderPath'
import type { TemplateDetail } from '../types'
import { FileTreePreview } from './FileTreePreview'

interface Props {
  template: TemplateDetail
  onBack: () => void
}

export function ConfigureView({ template, onBack }: Props) {
  const initialValues = Object.fromEntries(
    template.variables.map(v => [v.name, v.default])
  )
  const [values, setValues] = useState<Record<string, string>>(initialValues)
  const [loading, setLoading] = useState(false)
  const [error, setError]    = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const previewNodes = useMemo(() => renderTree(template.tree, values), [template.tree, values])

  const fileCount = previewNodes.filter(n => n.type === 'file').length
  const dirCount  = previewNodes.filter(n => n.type === 'dir').length

  const handleChange = (name: string, value: string) => {
    setValues(prev => ({ ...prev, [name]: value }))
    setError(null)
    setSuccess(false)
  }

  const handleDownload = async () => {
    // Validate required
    for (const v of template.variables) {
      if (v.required && !values[v.name]?.trim()) {
        setError(`"${v.label}" is required`)
        return
      }
      if (v.validation && values[v.name]) {
        try {
          if (!new RegExp(v.validation).test(values[v.name])) {
            setError(`"${v.label}" format is invalid`)
            return
          }
        } catch { /* ignore bad regex */ }
      }
    }

    setLoading(true)
    setError(null)
    try {
      await generateZip(template.id, values)
      setSuccess(true)
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors"
        >
          ← Back
        </button>
        <span className="text-gray-300">/</span>
        <h2 className="font-semibold text-gray-900">{template.name}</h2>
        {template.tags.map(tag => (
          <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
            {tag}
          </span>
        ))}
      </div>

      <div className="flex gap-6 items-start">
        {/* ── Left: Configure form ── */}
        <div className="w-72 shrink-0">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Configure</h3>

            {template.variables.length === 0 ? (
              <p className="text-sm text-gray-400 mb-4">No variables to configure.</p>
            ) : (
              <div className="space-y-4 mb-5">
                {template.variables.map(v => (
                  <div key={v.name}>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      {v.label}
                      {v.required && <span className="text-red-500 ml-0.5">*</span>}
                    </label>
                    {v.description && (
                      <p className="text-xs text-gray-400 mb-1">{v.description}</p>
                    )}

                    {v.type === 'select' ? (
                      <select
                        value={values[v.name] ?? v.default}
                        onChange={e => handleChange(v.name, e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        {v.options.map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : v.type === 'boolean' ? (
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={values[v.name] === 'true'}
                          onChange={e => handleChange(v.name, e.target.checked ? 'true' : 'false')}
                          className="w-4 h-4 accent-indigo-600"
                        />
                        <span className="text-sm text-gray-600">{v.label}</span>
                      </label>
                    ) : (
                      <input
                        type="text"
                        value={values[v.name] ?? v.default}
                        onChange={e => handleChange(v.name, e.target.value)}
                        placeholder={v.default || v.name}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-3 py-2 rounded-lg mb-3">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 text-xs px-3 py-2 rounded-lg mb-3">
                ZIP downloaded successfully!
              </div>
            )}

            <button
              onClick={handleDownload}
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-medium py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <span>Generating ZIP...</span>
              ) : (
                <>
                  <span>⬇</span>
                  <span>Download ZIP</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ── Right: Preview ── */}
        <div className="flex-1 min-w-0">
          <div className="bg-white rounded-xl border border-gray-200">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <span className="text-sm font-semibold text-gray-700">Project Structure</span>
              <span className="text-xs text-gray-400">
                {fileCount} files · {dirCount} folders
              </span>
            </div>
            <div className="p-3 max-h-[calc(100vh-260px)] overflow-y-auto scrollbar-thin">
              <FileTreePreview nodes={previewNodes} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
