'use client'

import { Eye, X, FileText, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface Template {
  id: string
  name: string
  description?: string
  documentId: string | null
  createdAt: string
  updatedAt: string
  content?: string
  fields?: any[]
}

interface ViewTemplateModalProps {
  template: Template
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ViewTemplateModal({
  template,
  open,
  onOpenChange,
}: ViewTemplateModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            {template.name}
          </DialogTitle>
          <DialogDescription>
            View template details and content
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Template Info */}
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Template ID</p>
              <p className="font-mono text-sm bg-muted p-2 rounded">{template.id}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Document ID</p>
              <p className="font-mono text-sm bg-muted p-2 rounded">
                {template.documentId ? template.documentId : <span className="text-muted-foreground">No document assigned</span>}
              </p>
            </div>
          </div>

          {/* Description */}
          {template.description && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Description</p>
              <p className="text-sm text-muted-foreground">{template.description}</p>
            </div>
          )}

          {/* Dates */}
          <div className="grid grid-cols-2 gap-6 p-3 bg-secondary/30 rounded-lg">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Created</p>
                <p className="text-sm font-medium">
                  {new Date(template.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Updated</p>
                <p className="text-sm font-medium">
                  {new Date(template.updatedAt).toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          {/* Fields */}
          {template.fields && template.fields.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-foreground">Signature Fields</p>
                <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                  {template.fields.length} field{template.fields.length !== 1 ? 's' : ''}
                </span>
              </div>
              <div className="space-y-2">
                {template.fields.map((field, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-secondary/30 rounded-lg text-sm"
                  >
                    <div className="font-medium">{field.label}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Type: {field.fieldType} • Page {field.page} • Position ({field.x}, {field.y})
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Template Content Preview */}
          {template.content && (
            <div className="space-y-2 border-t pt-4">
              <p className="text-sm font-medium text-foreground">Template Content</p>
              <div className="bg-secondary/30 p-4 rounded-lg prose prose-sm dark:prose-invert max-w-none">
                <div
                  dangerouslySetInnerHTML={{ __html: template.content }}
                  className="text-sm text-foreground"
                />
              </div>
            </div>
          )}
        </div>

        {/* Close Button */}
        <div className="flex gap-2 justify-end pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
