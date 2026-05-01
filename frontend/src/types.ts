export interface VariableDefinition {
  name: string
  label: string
  description: string
  type: 'string' | 'select' | 'boolean'
  options: string[]
  default: string
  required: boolean
  validation: string
}

export interface TreeNode {
  path: string
  type: 'file' | 'dir'
}

export interface TemplateSummary {
  id: string
  name: string
  description: string
  tags: string[]
  createdAt: string
  fileCount: number
  dirCount: number
  variables: VariableDefinition[]
}

export interface TemplateDetail extends TemplateSummary {
  tree: TreeNode[]
  excludeExtra: string[]
}

export interface RegisterResponse {
  id: string
  name: string
  fileCount: number
  dirCount: number
  detectedPathVars: string[]
  tree: TreeNode[]
}
