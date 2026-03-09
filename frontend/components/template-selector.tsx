'use client'

import { useState, useEffect } from 'react'
import { Loader2, FileText, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { api } from '@/lib/api/client'
import { useAuthStore } from '@/lib/stores/authStore'

interface Template {
  id: string
  name: string
  description?: string
  content?: string
  createdAt: string
}

interface TemplateSelectorProps {
  onSelect?: (template: Template) => void
  disabled?: boolean
}

export function TemplateSelector({ onSelect, disabled = false }: TemplateSelectorProps) {
  const { userWithRole } = useAuthStore()
  const organizationId = userWithRole?.currentOrganization?.id

  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)

  useEffect(() => {
    if (organizationId) {
      fetchTemplates()
    }
  }, [organizationId])

  const fetchTemplates = async () => {
    if (!organizationId) return

    try {
      setLoading(true)
      setError(null)
      const response = await api.get('/templates', {
        params: { organizationId },
      })

      const data = response.data?.templates || []
      setTemplates(data)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to fetch templates'
      setError(errorMsg)
      console.error('❌ Failed to fetch templates:', errorMsg)
      setTemplates([])
    } finally {
      setLoading(false)
    }
  }

  const handleTemplateSelect = (templateId: string) => {
    const template = templates.find((t) => t.id === templateId)
    if (template) {
      setSelectedTemplate(template)
      onSelect?.(template)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <div className="text-center space-y-3">
            <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
            <p className="text-sm text-muted-foreground">Loading templates...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Select Template
        </CardTitle>
        <CardDescription>
          Choose a template to use for your document
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {templates.length === 0 ? (
          <div className="p-6 text-center border border-dashed rounded-lg">
            <p className="text-muted-foreground text-sm mb-3">
              No templates available. Create one in Template Management first.
            </p>
            <a href="/dashboard/template-management/create">
              <Button size="sm" variant="outline">
                Create Template
              </Button>
            </a>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground block mb-2">
                Available Templates
              </label>
              <Select value={selectedTemplate?.id || ''} onValueChange={handleTemplateSelect}>
                <SelectTrigger disabled={disabled || templates.length === 0}>
                  <SelectValue placeholder="Choose a template..." />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                      {template.description && ` - ${template.description.substring(0, 30)}...`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedTemplate && (
              <div className="p-4 bg-secondary/30 rounded-lg border space-y-3">
                <div>
                  <p className="text-sm font-medium text-foreground">Selected Template</p>
                  <p className="text-sm text-muted-foreground mt-1">{selectedTemplate.name}</p>
                </div>

                {selectedTemplate.description && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase">Description</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {selectedTemplate.description}
                    </p>
                  </div>
                )}

                {selectedTemplate.content && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase mb-2">
                      Content Preview
                    </p>
                    <div className="bg-background p-3 rounded text-sm prose prose-sm dark:prose-invert max-w-none line-clamp-4">
                      <div
                        dangerouslySetInnerHTML={{ __html: selectedTemplate.content }}
                        className="text-xs text-muted-foreground"
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <a href={`/dashboard/template-management/${selectedTemplate.id}/edit`}>
                    <Button size="sm" variant="outline" className="text-xs">
                      Edit Template
                    </Button>
                  </a>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedTemplate(null)
                      onSelect?.(null as any)
                    }}
                    className="text-xs"
                  >
                    Clear Selection
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
