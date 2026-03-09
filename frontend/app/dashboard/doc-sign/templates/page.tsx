'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { FileText, Plus, AlertCircle, MoreVertical } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { api } from '@/lib/api/client'
import { DataTable } from '@/components/data-table'
import { useAuthStore } from '@/lib/stores/authStore'

interface Template {
  id: string
  name: string
  description?: string
  documentId: string | null
  content?: string
  createdAt: string
  updatedAt: string
}

interface SigningRequest {
  templateId: string
  recipientEmail: string
  templateName: string
}

export default function SignTemplatePage() {
  const router = useRouter()
  const { userWithRole } = useAuthStore()
  const organizationId = userWithRole?.currentOrganization?.id

  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [showSendDialog, setShowSendDialog] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)
  const [sendingEmail, setSendingEmail] = useState('')
  const [isSending, setIsSending] = useState(false)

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

  const handleAddPlaceholders = (template: Template) => {
    // Navigate to placeholder editor
    router.push(`/dashboard/doc-sign/placeholders/${template.id}`)
  }

  const handleSendForSignature = (template: Template) => {
    if (!template.content) {
      setError('Template must have content to send for signing')
      return
    }
    setSelectedTemplate(template)
    setSendingEmail('')
    setShowSendDialog(true)
  }

  const handleSubmitForSigning = async () => {
    if (!selectedTemplate || !organizationId) {
      setError('Template not selected')
      return
    }

    if (!sendingEmail.trim()) {
      setError('Recipient email is required')
      return
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(sendingEmail)) {
      setError('Invalid email address')
      return
    }

    try {
      setIsSending(true)
      setError(null)

      // Create a signing request
      await api.post(
        '/signing-requests',
        {
          templateId: selectedTemplate.id,
          recipientEmail: sendingEmail.trim(),
        },
        {
          params: { organizationId },
        }
      )

      setSuccessMessage(`Signing request sent to ${sendingEmail}`)
      setShowSendDialog(false)
      setSelectedTemplate(null)
      setSendingEmail('')
      setTimeout(() => setSuccessMessage(null), 5000)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to send signing request'
      setError(errorMsg)
      console.error('❌ Failed to send signing request:', errorMsg)
    } finally {
      setIsSending(false)
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Template Name',
      render: (value: string, template: Template) => (
        <div className="flex flex-col gap-1">
          <span className="font-medium">{value}</span>
          {template.description && (
            <span className="text-sm text-muted-foreground line-clamp-1">
              {template.description}
            </span>
          )}
        </div>
      ),
      width: '40%',
    },
    {
      key: 'documentId',
      label: 'Document',
      render: (value: string | null) => (
        <span className="text-sm">
          {value ? '✓ Linked' : '- Template Only'}
        </span>
      ),
      align: 'center' as const,
      width: '15%',
    },
    {
      key: 'createdAt',
      label: 'Created',
      render: (value: string) => (
        <span className="text-sm text-muted-foreground">
          {new Date(value).toLocaleDateString()}
        </span>
      ),
      align: 'center' as const,
      width: '15%',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sign Templates</h1>
          <p className="text-muted-foreground mt-2">
            Select a template to add signature placeholders or send for signing
          </p>
        </div>
        <Button 
          onClick={() => router.push('/dashboard/template-management/create')}
          className="gap-2"
        >
          <Plus className="w-4 h-4" />
          New Template
        </Button>
      </div>

      {successMessage && (
        <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
          <FileText className="w-5 h-5" />
          <p className="font-medium">{successMessage}</p>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p className="font-medium">{error}</p>
        </div>
      )}

      {loading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent"></div>
          </CardContent>
        </Card>
      ) : templates.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Templates Available</h3>
            <p className="text-muted-foreground mb-4">
              Create a template first to add signature placeholders or send for signing
            </p>
            <Button 
              onClick={() => router.push('/dashboard/template-management/create')}
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              Create Template
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Available Templates</CardTitle>
            <CardDescription>
              Add signature placeholders or send templates to recipients for signing
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              data={templates}
              columns={columns}
              idField="id"
              loading={loading}
              deletingId={deletingId}
              onView={(template) => {
                // View template preview
                router.push(`/dashboard/templates/${template.id}/edit`)
              }}
              onEdit={(template) => {
                // Edit template
                router.push(`/dashboard/template-management/${template.id}/edit`)
              }}
              onDelete={(template) => {
                // Delete is not needed for this view, but we'll show a custom action instead
                setError('Delete functionality not available in signing view')
              }}
              emptyMessage="No templates found"
              showPagination={true}
              pageSize={10}
              tableClassName="w-full"
              headerClassName="bg-muted/50"
              rowHoverClassName="hover:bg-muted/50 cursor-pointer"
            />
          </CardContent>
        </Card>
      )}

      {/* Custom Table with Action Buttons */}
      {!loading && templates.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {templates.map((template) => (
                <div
                  key={template.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1">
                    <h3 className="font-medium">{template.name}</h3>
                    {template.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {template.description}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2 ml-4">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => handleAddPlaceholders(template)}>
                          <Plus className="w-4 h-4 mr-2" />
                          Add Placeholders
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleSendForSignature(template)}>
                          <FileText className="w-4 h-4 mr-2" />
                          Send for Signature
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => router.push(`/dashboard/template-management/${template.id}/edit`)}
                        >
                          Edit Template
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => router.push(`/dashboard/templates/${template.id}/edit`)}
                        >
                          View Preview
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Send for Signature Dialog */}
      <Dialog open={showSendDialog} onOpenChange={setShowSendDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send {selectedTemplate?.name} for Signature</DialogTitle>
            <DialogDescription>
              Enter the recipient's email address to send the template for signing
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {error && (
              <div className="flex items-center gap-3 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium">Recipient Email</label>
              <input
                type="email"
                value={sendingEmail}
                onChange={(e) => setSendingEmail(e.target.value)}
                placeholder="recipient@example.com"
                className="w-full px-3 py-2 border border-input rounded-md text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                disabled={isSending}
              />
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => setShowSendDialog(false)}
              disabled={isSending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitForSigning}
              disabled={isSending || !sendingEmail.trim()}
            >
              {isSending ? 'Sending...' : 'Send for Signature'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
