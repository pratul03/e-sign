'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, AlertCircle } from 'lucide-react'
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
import { DataTable, Column } from '@/components/data-table'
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
  _count?: { fields: number }
}

export default function TemplateManagementTablePage() {
  const { userWithRole } = useAuthStore()
  const organizationId = userWithRole?.currentOrganization?.id

  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Template | null>(null)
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

  const columns: Column<Template>[] = [
    {
      key: 'name',
      label: 'Template Name',
      width: '250px',
      render: (value) => (
        <div className="font-medium text-foreground">{value}</div>
      ),
    },
    {
      key: 'description',
      label: 'Description',
      render: (value) => (
        <div className="text-sm text-muted-foreground line-clamp-1">
          {value || <span className="italic">No description</span>}
        </div>
      ),
    },
    {
      key: '_count',
      label: 'Fields',
      width: '80px',
      render: (value, row: Template) => (
        <div className="text-sm text-center">
          {row._count?.fields || 0}
        </div>
      ),
    },
    {
      key: 'createdAt',
      label: 'Created',
      width: '150px',
      render: (value) => (
        <div className="text-sm text-muted-foreground">
          {new Date(value).toLocaleDateString()}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '120px',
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

      {/* Data Table Card */}
      <Card>
        <CardHeader>
          <CardTitle>Templates List</CardTitle>
          <CardDescription>
            {templates.length} template{templates.length !== 1 ? 's' : ''} total
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            data={templates}
            columns={columns}
            loading={loading}
            deletingId={deleting}
            idField="id"
            emptyMessage="No templates found. Create one to get started."
            onView={(template) => setViewingTemplate(template)}
            onEdit={(template) => {
              window.location.href = `/dashboard/template-management/${template.id}/edit`
            }}
            onDelete={handleDelete}
          />
        </CardContent>
      </Card>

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
