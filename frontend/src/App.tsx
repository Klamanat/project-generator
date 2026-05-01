import { useState } from 'react'
import { ConfigureView } from './components/ConfigureView'
import { TemplateGallery } from './components/TemplateGallery'
import { getTemplate } from './lib/api'
import type { TemplateDetail, TemplateSummary } from './types'

type View = 'gallery' | 'configure'

export default function App() {
  const [view, setView]         = useState<View>('gallery')
  const [selected, setSelected] = useState<TemplateDetail | null>(null)
  const [loading, setLoading]   = useState(false)
  const [loadErr, setLoadErr]   = useState<string | null>(null)

  const handleSelect = async (summary: TemplateSummary) => {
    setLoading(true)
    setLoadErr(null)
    try {
      const detail = await getTemplate(summary.id)
      setSelected(detail)
      setView('configure')
    } catch (e) {
      setLoadErr(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }

  const handleBack = () => {
    setView('gallery')
    setSelected(null)
    setLoadErr(null)
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center gap-3">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 text-indigo-600 font-bold text-lg hover:text-indigo-700 transition-colors"
          >
            📦 Project Generator
          </button>
          {view === 'configure' && selected && (
            <>
              <span className="text-gray-300 text-xl font-light">/</span>
              <span className="text-gray-600 text-sm font-medium">{selected.name}</span>
            </>
          )}
          <div className="ml-auto" />
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
        {loadErr && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm mb-4">
            {loadErr}
          </div>
        )}

        {loading && (
          <div className="text-center py-20 text-gray-400">
            <div className="text-4xl mb-3 animate-pulse">📦</div>
            <p>Loading template...</p>
          </div>
        )}

        {!loading && view === 'gallery' && (
          <TemplateGallery onSelect={handleSelect} />
        )}

        {!loading && view === 'configure' && selected && (
          <ConfigureView template={selected} onBack={handleBack} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-4 text-center text-xs text-gray-400">
        Project Generator — Upload any project ZIP as a structure template
      </footer>
    </div>
  )
}
