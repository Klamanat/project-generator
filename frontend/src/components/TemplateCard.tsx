import type { TemplateSummary } from '../types'

interface Props {
  template: TemplateSummary
  onSelect: (t: TemplateSummary) => void
  onDelete: (id: string) => void
}

const TAG_COLORS: Record<string, string> = {
  python:     'bg-blue-100 text-blue-700',
  typescript: 'bg-sky-100 text-sky-700',
  javascript: 'bg-yellow-100 text-yellow-700',
  java:       'bg-orange-100 text-orange-700',
  kotlin:     'bg-purple-100 text-purple-700',
  go:         'bg-cyan-100 text-cyan-700',
  rust:       'bg-orange-100 text-orange-800',
  php:        'bg-indigo-100 text-indigo-700',
  ruby:       'bg-red-100 text-red-700',
  csharp:     'bg-violet-100 text-violet-700',
  swift:      'bg-orange-100 text-orange-700',
  dart:       'bg-blue-100 text-blue-800',
  docker:     'bg-sky-100 text-sky-800',
}

function tagColor(tag: string): string {
  return TAG_COLORS[tag.toLowerCase()] ?? 'bg-gray-100 text-gray-600'
}

export function TemplateCard({ template, onSelect, onDelete }: Props) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 hover:border-indigo-300 hover:shadow-md transition-all duration-150 flex flex-col">
      <div className="p-5 flex-1">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-gray-900 leading-tight">{template.name}</h3>
          <button
            onClick={() => onDelete(template.id)}
            className="text-gray-300 hover:text-red-400 transition-colors text-lg leading-none shrink-0"
            title="Delete template"
          >
            ×
          </button>
        </div>

        {template.description && (
          <p className="text-sm text-gray-500 mb-3 line-clamp-2">{template.description}</p>
        )}

        <div className="flex flex-wrap gap-1.5 mb-4">
          {template.tags.map(tag => (
            <span
              key={tag}
              className={`text-xs font-medium px-2 py-0.5 rounded-full ${tagColor(tag)}`}
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="text-xs text-gray-400 flex gap-3">
          <span>📄 {template.fileCount} files</span>
          <span>📁 {template.dirCount} folders</span>
          {template.variables.length > 0 && (
            <span>🔧 {template.variables.length} vars</span>
          )}
        </div>
      </div>

      <div className="px-5 pb-4">
        <button
          onClick={() => onSelect(template)}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-2 rounded-lg transition-colors"
        >
          Use Template
        </button>
      </div>
    </div>
  )
}
