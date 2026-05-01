import { useEffect, useMemo, useState } from 'react'
import { deleteTemplate, listTemplates } from '../lib/api'
import type { TemplateSummary } from '../types'
import { AddTemplateModal } from './AddTemplateModal'
import { TemplateCard } from './TemplateCard'

interface Props {
  onSelect: (t: TemplateSummary) => void
}

export function TemplateGallery({ onSelect }: Props) {
  const [templates, setTemplates] = useState<TemplateSummary[]>([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState<string | null>(null)
  const [search, setSearch]       = useState('')
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const [showAdd, setShowAdd]     = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      setTemplates(await listTemplates())
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [])

  const allTags = useMemo(() => {
    const s = new Set<string>()
    templates.forEach(t => t.tags.forEach(tag => s.add(tag)))
    return [...s].sort()
  }, [templates])

  const filtered = useMemo(() => templates.filter(t => {
    const q = search.toLowerCase()
    const matchSearch = !q || t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q) || t.tags.some(tag => tag.includes(q))
    const matchTag = !activeTag || t.tags.includes(activeTag)
    return matchSearch && matchTag
  }), [templates, search, activeTag])

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this template?')) return
    try {
      await deleteTemplate(id)
      setTemplates(prev => prev.filter(t => t.id !== id))
    } catch (e) {
      alert(String(e instanceof Error ? e.message : e))
    }
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search templates..."
            className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2"
        >
          <span>+</span>
          <span>Add Template</span>
        </button>
      </div>

      {/* Tag filter */}
      {allTags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setActiveTag(null)}
            className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors
              ${activeTag === null ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-300 text-gray-600 hover:border-indigo-400'}`}
          >
            All
          </button>
          {allTags.map(tag => (
            <button
              key={tag}
              onClick={() => setActiveTag(activeTag === tag ? null : tag)}
              className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors
                ${activeTag === tag ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-300 text-gray-600 hover:border-indigo-400'}`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {/* States */}
      {loading && (
        <div className="text-center py-20 text-gray-400">
          <div className="text-4xl mb-3 animate-pulse">📦</div>
          <p>Loading templates...</p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm mb-4">
          {error}
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="text-center py-20">
          <div className="text-5xl mb-4">📭</div>
          <p className="text-gray-500 font-medium mb-1">
            {templates.length === 0 ? 'No templates yet' : 'No results found'}
          </p>
          <p className="text-gray-400 text-sm">
            {templates.length === 0
              ? 'Upload a project ZIP to get started'
              : 'Try a different search or tag filter'}
          </p>
          {templates.length === 0 && (
            <button
              onClick={() => setShowAdd(true)}
              className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors"
            >
              + Add your first template
            </button>
          )}
        </div>
      )}

      {/* Grid */}
      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(t => (
            <TemplateCard
              key={t.id}
              template={t}
              onSelect={onSelect}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      {showAdd && (
        <AddTemplateModal
          onClose={() => setShowAdd(false)}
          onSuccess={() => { setShowAdd(false); void load() }}
        />
      )}
    </div>
  )
}
