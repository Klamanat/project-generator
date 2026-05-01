import { useRef, useState } from 'react'
import { registerTemplate } from '../lib/api'
import type { TemplateSource } from '../lib/api'

interface Props {
  onClose: () => void
  onSuccess: () => void
}

type SourceType = 'zip' | 'folder' | 'git'

const SOURCE_TABS: { type: SourceType; label: string; icon: string }[] = [
  { type: 'zip',    label: 'ZIP Upload', icon: '📦' },
  { type: 'folder', label: 'Local Folder', icon: '📁' },
  { type: 'git',    label: 'Git URL',    icon: '🔗' },
]

const LOADING_TEXT: Record<SourceType, string> = {
  zip:    'Uploading...',
  folder: 'Scanning...',
  git:    'Cloning... (may take a moment)',
}

export function AddTemplateModal({ onClose, onSuccess }: Props) {
  const [sourceType, setSourceType] = useState<SourceType>('zip')
  const [name, setName]             = useState('')
  const [description, setDescription] = useState('')
  const [tags, setTags]             = useState('')
  const [file, setFile]             = useState<File | null>(null)
  const [folderPath, setFolderPath] = useState('')
  const [gitUrl, setGitUrl]         = useState('')
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleTabChange = (t: SourceType) => {
    setSourceType(t)
    setError(null)
  }

  const buildSource = (): TemplateSource | null => {
    if (sourceType === 'zip')    return file ? { type: 'zip', file } : null
    if (sourceType === 'folder') return folderPath.trim() ? { type: 'folder', folderPath: folderPath.trim() } : null
    if (sourceType === 'git')    return gitUrl.trim()    ? { type: 'git',    gitUrl: gitUrl.trim() }        : null
    return null
  }

  const validate = (): string | null => {
    if (!name.trim()) return 'Template name is required'
    if (sourceType === 'zip'    && !file)               return 'Please select a ZIP file'
    if (sourceType === 'folder' && !folderPath.trim())  return 'Please enter a folder path'
    if (sourceType === 'git'    && !gitUrl.trim())      return 'Please enter a Git URL'
    if (sourceType === 'git'    && !/^https?:\/\/.+/.test(gitUrl.trim()) && !/^git@.+/.test(gitUrl.trim())) {
      return 'Git URL must start with https:// or git@'
    }
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const validationError = validate()
    if (validationError) { setError(validationError); return }
    const source = buildSource()!

    setLoading(true)
    setError(null)
    try {
      await registerTemplate({ name: name.trim(), description, tags }, source)
      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Add Template</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">

          {/* Source type tabs */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
            {SOURCE_TABS.map(tab => (
              <button
                key={tab.type}
                type="button"
                onClick={() => handleTabChange(tab.type)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-all
                  ${sourceType === tab.type
                    ? 'bg-white text-indigo-600 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'}`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Source input */}
          {sourceType === 'zip' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Project ZIP <span className="text-red-500">*</span>
              </label>
              <div
                onClick={() => fileRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors
                  ${file ? 'border-indigo-300 bg-indigo-50' : 'border-gray-200 hover:border-indigo-300'}`}
              >
                {file ? (
                  <>
                    <p className="text-indigo-700 font-medium text-sm">{file.name}</p>
                    <p className="text-xs text-indigo-400 mt-0.5">{(file.size / 1024).toFixed(1)} KB</p>
                  </>
                ) : (
                  <>
                    <p className="text-gray-500 text-sm">Click to upload ZIP file</p>
                    <p className="text-xs text-gray-400 mt-1">Upload your project as a .zip archive</p>
                  </>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept=".zip"
                  className="hidden"
                  onChange={e => setFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </div>
          )}

          {sourceType === 'folder' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Folder Path <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={folderPath}
                onChange={e => setFolderPath(e.target.value)}
                placeholder="C:\Users\me\projects\my-starter"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-400 mt-1">
                Absolute path to a project folder on this server
              </p>
            </div>
          )}

          {sourceType === 'git' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Git URL <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={gitUrl}
                onChange={e => setGitUrl(e.target.value)}
                placeholder="https://github.com/org/repo"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-400 mt-1">
                Public repo URL — cloned with <code className="bg-gray-100 px-1 rounded">git clone --depth 1</code>
              </p>
            </div>
          )}

          {/* Template Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Template Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="FastAPI Starter"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="A short description of the template"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
            <input
              type="text"
              value={tags}
              onChange={e => setTags(e.target.value)}
              placeholder="python, fastapi, docker"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-400 mt-1">Comma-separated</p>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-gray-300 text-gray-700 text-sm font-medium py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
            >
              {loading ? LOADING_TEXT[sourceType] : 'Add Template'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
