'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { FileText, Plus, Edit2, Trash2, Eye, AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import { api } from '@/lib/api/client'
import { useAuthStore } from '@/lib/stores/authStore'
import { ViewTemplateModal } from './view-template-modal'

interface Template {
  id: string
  name: string
  description?: string
  documentId: string | null
  createdAt: string
  updatedAt: string
  fields?: any[]
}

export default function TemplatesPage() {
  const { userWithRole } = useAuthStore()
  const organizationId = userWithRole?.currentOrganization?.id

  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)

  // View modal state
  const [viewingTemplate, setViewingTemplate] = useState<Template | null>(null)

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

  const handleDelete = async () => {
    if (!organizationId || !deleteTarget) return
    const id = deleteTarget
    setDeleteTarget(null)
    try {
      setDeleting(id)
      await api.delete(`/templates/${id}`, {
        params: { organizationId },
      })
      setTemplates((prev) => prev.filter((t) => t.id !== id))
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to delete template'
      console.error('❌ Failed to delete template:', errorMsg)
      toast.error(errorMsg)
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Templates</h1>
          <p className="text-muted-foreground mt-1">
            Create and manage signing templates for your documents
          </p>
        </div>
        <Link href="/dashboard/templates/create">
          <Button className="gap-2">
            <Plus className="w-4 h-4" />
            Create Template
          </Button>
        </Link>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <div>
            <p className="font-medium">{error}</p>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
            <p className="text-muted-foreground">Loading templates...</p>
          </div>
        </div>
      ) : templates.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="p-3 bg-primary/10 rounded-full mb-4">
              <FileText className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No Templates Yet</h3>
            <p className="text-muted-foreground text-center mb-6 max-w-sm">
              Create your first signing template to get started. Templates define the layout and fields for documents that need to be signed.
            </p>
            <Link href="/dashboard/templates/create">
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Create First Template
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <Card key={template.id} className="hover:shadow-lg transition-shadow flex flex-col">
              <CardHeader>
                <CardTitle className="flex items-start justify-between gap-2">
                  <span className="truncate text-base">{template.name}</span>
                  <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                </CardTitle>
                {template.description && (
                  <CardDescription className="line-clamp-2">
                    {template.description}
                  </CardDescription>
                )}
              </CardHeader>

              <CardContent className="flex-1 flex flex-col gap-4">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Fields:</span>
                    <span className="font-medium">{template.fields?.length || 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Created:</span>
                    <span className="font-medium">{new Date(template.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 mt-auto pt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setViewingTemplate(template)}
                    className="flex-1 gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    View
                  </Button>
                  <Link href={`/dashboard/templates/${template.id}/edit`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full gap-1">
                      <Edit2 className="w-3.5 h-3.5" />
                      Edit
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(template.id)}
                    disabled={deleting === template.id}
                    className="flex-1 gap-1 text-destructive hover:text-destructive"
                  >
                    {deleting === template.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* View Template Modal */}
      {viewingTemplate && (
        <ViewTemplateModal
          template={viewingTemplate}
          open={!!viewingTemplate}
          onOpenChange={() => setViewingTemplate(null)}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Template</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this template? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
