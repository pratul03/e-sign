'use client'

import { useState } from 'react'
import { Plus, Loader2, X, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { api } from '@/lib/api/client'
import { useAuthStore } from '@/lib/stores/authStore'
import { TiptapEditor } from '@/components/tiptap-editor'

interface CreateTemplateModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onTemplateCreated: (template: any) => void
}

export function CreateTemplateModal({ open, onOpenChange, onTemplateCreated }: CreateTemplateModalProps) {
  const { userWithRole } = useAuthStore()
  const organizationId = userWithRole?.currentOrganization?.id

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    content: '<p>Enter your template content here...</p>',
  })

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

      // For now we'll use the content as description since we don't have content field in backend yet
      const response = await api.post('/templates', {
        documentId: 'temp-' + Date.now(), // Temporary document ID
        name: formData.name.trim(),
        description: formData.description.trim() || formData.content.substring(0, 200),
      }, {
        params: { organizationId },
      })

      console.log('✅ Template created:', response.data)
      onTemplateCreated(response.data)

      // Reset form
      setFormData({
        name: '',
        description: '',
        content: '<p>Enter your template content here...</p>',
      })
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to create template'
      setError(errorMsg)
      console.error('❌ Failed to create template:', errorMsg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Template</DialogTitle>
          <DialogDescription>
            Define your template with a name, description, and content using the rich text editor
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Error Alert */}
          {error && (
            <div className="flex items-center gap-3 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          {/* Name Field */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Template Name <span className="text-destructive">*</span>
            </label>
            <Input
              type="text"
              placeholder="e.g., Service Agreement, NDA, Contract"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              disabled={loading}
              className="h-9"
            />
          </div>

          {/* Description Field */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Template Description
            </label>
            <Input
              type="text"
              placeholder="Brief description of what this template is for"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              disabled={loading}
              className="h-9"
            />
          </div>

          {/* Template Content Editor */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Template Content
            </label>
            <TiptapEditor
              content={formData.content}
              onChange={(content) => setFormData({ ...formData, content })}
              placeholder="Create your template content. Use formatting to structure the document..."
            />
            <p className="text-xs text-muted-foreground">
              Design your template here. You can add signature fields and other elements in the next step.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-2 justify-end pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || !formData.name.trim()}
              className="gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Create Template
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
