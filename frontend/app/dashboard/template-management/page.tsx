'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FileText, Plus, AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
import { DataTable, Column } from '@/components/data-table'
import { ViewTemplateModal } from '../templates/view-template-modal'

interface Template {
  id: string
  name: string
  description?: string
  documentId: string | null
  createdAt: string
  updatedAt: string
  fields?: any[]
  _count?: { fields: number }
}

export default function TemplateManagementPage() {
  const router = useRouter()
  const { userWithRole } = useAuthStore()
  const organizationId = userWithRole?.currentOrganization?.id

  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Template | null>(null)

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

  const handleDelete = (template: Template) => {
    setDeleteTarget(template)
  }

  const confirmDelete = async () => {
    if (!organizationId || !deleteTarget) return
    const template = deleteTarget
    setDeleteTarget(null)
    try {
      setDeleting(template.id)
      await api.delete(`/templates/${template.id}`, {
        params: { organizationId },
      })
      setTemplates((prev) => prev.filter((t) => t.id !== template.id))
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to delete template'
      console.error('❌ Failed to delete template:', errorMsg)
      toast.error(errorMsg)
    } finally {
      setDeleting(null)
    }
  }

  // Define columns for DataTable
  const columns: Column<Template>[] = [
    {
      key: 'name',
      label: 'Template Name',
      width: '250px',
      render: (value, row) => (
        <div>
          <p className="font-medium">{value}</p>
          {row.description && <p className="text-sm text-muted-foreground line-clamp-1">{row.description}</p>}
        </div>
      ),
    },
    {
      key: 'description',
      label: 'Status',
      width: '150px',
      render: (value, row) => (
        <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
          {row.documentId ? '📎 Linked Document' : '📄 Template Only'}
        </span>
      ),
    },
    {
      key: '_count',
      label: 'Fields',
      width: '80px',
      render: (value, row) => <span className="font-medium">{value?.fields || row.fields?.length || 0}</span>,
    },
    {
      key: 'createdAt',
      label: 'Created',
      width: '150px',
      render: (value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    },
    {
      key: 'actions',
      label: 'Actions',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Template Management</h1>
          <p className="text-muted-foreground mt-1">
            Create and manage signing templates for your documents
          </p>
        </div>
        <Link href="/dashboard/template-management/create">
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

      {/* Empty State */}
      {!loading && templates.length === 0 && !error && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="p-3 bg-primary/10 rounded-full mb-4">
              <FileText className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No Templates Yet</h3>
            <p className="text-muted-foreground text-center mb-6 max-w-sm">
              Create your first signing template to get started. Templates define the layout and fields for documents that need to be signed.
            </p>
            <Link href="/dashboard/template-management/create">
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Create First Template
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Data Table */}
      {!error && (
        <DataTable
          data={templates}
          columns={columns}
          loading={loading}
          deletingId={deleting}
          idField="id"
          pageSize={10}
          showPagination={true}
          emptyMessage="No templates found"
          onView={(template) => setViewingTemplate(template)}
          onEdit={(template) => router.push(`/dashboard/template-management/${template.id}/edit`)}
          onDelete={handleDelete}
        />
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
              Are you sure you want to delete &ldquo;{deleteTarget?.name}&rdquo;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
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
