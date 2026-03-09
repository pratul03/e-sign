'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { api } from '@/lib/api/client'
import { useAuthStore } from '@/lib/stores/authStore'
import { TiptapEditor } from '@/components/tiptap-editor'

interface Document {
  id: string
  name: string
}

export default function CreateTemplatePage() {
  const router = useRouter()
  const { userWithRole } = useAuthStore()
  const organizationId = userWithRole?.currentOrganization?.id

  const [loading, setLoading] = useState(false)
  const [loadingDocuments, setLoadingDocuments] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    documentId: '_none',
    content: '<p>Start writing your template content here...</p>',
  })

  useEffect(() => {
    if (organizationId) {
      fetchDocuments()
    }
  }, [organizationId])

  const fetchDocuments = async () => {
    if (!organizationId) return

    try {
      setLoadingDocuments(true)
      const response = await api.get('/documents', {
        params: { organizationId },
      })

      const docsData = response.data?.documents || []
      setDocuments(docsData)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to load documents'
      console.error('❌ Failed to load documents:', errorMsg)
      setDocuments([])
    } finally {
      setLoadingDocuments(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!organizationId) {
      setError('Organization not selected')
      return
    }

    if (!formData.name.trim()) {
      setError('Template name is required')
      return
    }

    try {
      setLoading(true)
      setError(null)

      const trimmedDocId = formData.documentId.trim()
      const createPayload: any = {
        name: formData.name.trim(),
        description: formData.description.trim() || formData.content.substring(0, 200),
        content: formData.content,
      }

      // Only include documentId if one is selected (not the sentinel "_none" value)
      if (trimmedDocId && trimmedDocId !== '_none') {
        createPayload.documentId = trimmedDocId
      }

      const response = await api.post(
        '/templates',
        createPayload,
        {
          params: { organizationId },
        }
      )

      console.log('✅ Template created:', response.data)
      router.push('/dashboard/template-management')
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to create template'
      setError(errorMsg)
      console.error('❌ Failed to create template:', errorMsg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-secondary/30 p-4 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            disabled={loading}
            className="h-9 w-9"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Create New Template</h1>
            <p className="text-sm text-muted-foreground">
              Design your template with content, formatting, and images
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto p-6 space-y-6">
          {/* Error Alert */}
          {error && (
            <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p className="font-medium">{error}</p>
            </div>
          )}

          {/* Form Fields */}
          <Card className="p-6 space-y-6">
            {/* Name Field */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground">
                Template Name <span className="text-destructive">*</span>
              </label>
              <Input
                type="text"
                placeholder="e.g., Service Agreement, NDA, Contract"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                disabled={loading}
                className="h-10"
              />
              <p className="text-xs text-muted-foreground">
                Give your template a clear, descriptive name
              </p>
            </div>

            {/* Description Field */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground">
                Template Description
              </label>
              <Input
                type="text"
                placeholder="Brief description of what this template is for"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                disabled={loading}
                className="h-10"
              />
              <p className="text-xs text-muted-foreground">
                Optional. Helps your team understand the template purpose
              </p>
            </div>

            {/* Document Selector */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground">
                Linked Document (Optional)
              </label>
              <Select
                value={formData.documentId}
                onValueChange={(value) =>
                  setFormData({ ...formData, documentId: value === '_none' ? '' : value })
                }
                disabled={loading || loadingDocuments}
              >
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Select a document (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">None (Template Only)</SelectItem>
                  {documents.map((doc) => (
                    <SelectItem key={doc.id} value={doc.id}>
                      {doc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {loadingDocuments
                  ? 'Loading documents...'
                  : documents.length === 0
                    ? 'No documents available. Templates can work standalone.'
                    : `${documents.length} document(s) available`}
              </p>
            </div>
          </Card>

          {/* Template Content Editor */}
          <div className="space-y-3">
            <div>
              <label className="text-sm font-semibold text-foreground block mb-2">
                Template Content
              </label>
              <p className="text-xs text-muted-foreground mb-3">
                Design your template using rich formatting, images, and other elements. This content will be used as the base for all documents created from this template.
              </p>
            </div>
            <TiptapEditor
              content={formData.content}
              onChange={(content) => setFormData({ ...formData, content })}
              placeholder="Create your template content. Add text, images, formatting, and structure..."
            />
          </div>

          {/* Create & Save Button */}
          <div className="flex justify-end gap-3 pt-6">
            <Button
              variant="outline"
              onClick={() => router.back()}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loading || !formData.name.trim()}
              className="gap-2"
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Create & Save
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
