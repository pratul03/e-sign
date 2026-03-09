'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { FileText, Plus, Filter, Download, Clock, CheckCircle, AlertCircle, Send } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { api } from '@/lib/api/client'
import { useAuthStore } from '@/lib/stores/authStore'

interface Document {
  id: string
  title: string
  fileName: string
  fileSize: number | string
  status: string
  createdAt: string
  mimeType: string
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  DRAFT:     { label: 'Draft',     color: 'bg-slate-100 text-slate-600',   icon: <Clock className="w-3 h-3" /> },
  SENT:      { label: 'Sent',      color: 'bg-blue-100 text-blue-700',     icon: <Clock className="w-3 h-3" /> },
  COMPLETED: { label: 'Completed', color: 'bg-green-100 text-green-700',   icon: <CheckCircle className="w-3 h-3" /> },
  CANCELLED: { label: 'Cancelled', color: 'bg-red-100 text-red-700',       icon: <AlertCircle className="w-3 h-3" /> },
}

function formatBytes(bytes: number | string) {
  const n = typeof bytes === 'string' ? parseInt(bytes, 10) : bytes
  if (!n || isNaN(n)) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(2)} MB`
}

export default function DocumentsPage() {
  const router = useRouter()
  const { userWithRole } = useAuthStore()
  const organizationId = userWithRole?.currentOrganization?.id

  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (organizationId) fetchDocuments()
  }, [organizationId])

  const fetchDocuments = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await api.get('/documents', { params: { organizationId } })
      setDocuments(res.data?.documents || res.data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch documents')
    } finally {
      setLoading(false)
    }
  }

  const statusCfg = (status: string) => STATUS_CONFIG[status] ?? STATUS_CONFIG['DRAFT']

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Documents</h1>
          <p className="text-muted-foreground mt-1">Manage and track all your documents</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" size="icon" onClick={fetchDocuments}>
            <Filter className="w-4 h-4" />
          </Button>
          <Button onClick={() => router.push('/dashboard/doc-sign/upload')} className="gap-2">
            <Plus className="w-4 h-4" />
            Upload Document
          </Button>
        </div>
      </div>

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 text-destructive text-sm">
          {error}
        </div>
      )}

      {/* Documents Table */}
      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent" />
          </div>
        ) : documents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <FileText className="w-12 h-12 text-muted-foreground" />
            <h3 className="font-semibold text-lg">No documents yet</h3>
            <p className="text-muted-foreground text-sm">Upload a PDF to get started</p>
            <Button onClick={() => router.push('/dashboard/doc-sign/upload')} className="mt-2 gap-2">
              <Plus className="w-4 h-4" /> Upload Document
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="text-left py-3 px-4 font-semibold text-foreground">Name</th>
                  <th className="text-left py-3 px-4 font-semibold text-foreground">Size</th>
                  <th className="text-left py-3 px-4 font-semibold text-foreground">Status</th>
                  <th className="text-left py-3 px-4 font-semibold text-foreground">Created</th>
                  <th className="text-left py-3 px-4 font-semibold text-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => {
                  const cfg = statusCfg(doc.status)
                  return (
                    <tr
                      key={doc.id}
                      className="border-b border-border hover:bg-muted/50 transition-colors"
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                          <div>
                            <p className="font-medium text-foreground">{doc.title}</p>
                            <p className="text-xs text-muted-foreground">{doc.fileName}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-muted-foreground">{formatBytes(doc.fileSize as number)}</td>
                      <td className="py-4 px-4">
                        <Badge className={`inline-flex items-center gap-1 text-xs ${cfg.color}`}>
                          {cfg.icon}
                          {cfg.label}
                        </Badge>
                      </td>
                      <td className="py-4 px-4 text-muted-foreground">
                        {new Date(doc.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1 flex-wrap">
                          {!['COMPLETED', 'CANCELLED'].includes(doc.status) && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-1 h-7 text-xs"
                              onClick={() => router.push(`/dashboard/doc-sign/send/${doc.id}`)}
                            >
                              <Send className="w-3 h-3" /> Send for Signing
                            </Button>
                          )}
                          {doc.status === 'COMPLETED' && (
                            <Button variant="ghost" size="sm" className="gap-1 h-7 text-xs">
                              <Download className="w-3 h-3" /> Download
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

