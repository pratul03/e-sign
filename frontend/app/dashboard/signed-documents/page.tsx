'use client'

import { useState, useEffect } from 'react'
import { FileCheck, Download, Eye, RefreshCw } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { api } from '@/lib/api/client'
import { useAuthStore } from '@/lib/stores/authStore'
import { toast } from 'sonner'

interface SignedDocument {
  id: string
  title: string
  fileName: string
  fileSize: number | string
  status: string
  createdAt: string
  mimeType: string
  description?: string
}

function formatBytes(bytes: number | string) {
  const n = typeof bytes === 'string' ? parseInt(bytes, 10) : bytes
  if (!n || isNaN(n)) return '—'
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(2)} MB`
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function SignedDocumentsPage() {
  const { userWithRole } = useAuthStore()
  const organizationId = userWithRole?.currentOrganization?.id

  const [documents, setDocuments] = useState<SignedDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (organizationId) fetchSignedDocuments()
  }, [organizationId])

  const fetchSignedDocuments = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await api.get('/documents', {
        params: { organizationId, status: 'COMPLETED', limit: 50 },
      })
      setDocuments(res.data?.documents || res.data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch signed documents')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async (docId: string, fileName: string) => {
    try {
      const res = await api.get(`/documents/${docId}/signed-url`, {
        params: { organizationId },
      })
      const url = res.data?.url || res.data?.signedUrl || res.data
      if (url && typeof url === 'string') {
        const a = document.createElement('a')
        a.href = url
        a.download = fileName
        a.target = '_blank'
        a.rel = 'noopener noreferrer'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
      }
    } catch {
      toast.error('Failed to download document')
    }
  }

  const handlePreview = async (docId: string) => {
    try {
      const res = await api.get(`/documents/${docId}/signed-url`, {
        params: { organizationId },
      })
      const url = res.data?.url || res.data?.signedUrl || res.data
      if (url && typeof url === 'string') {
        window.open(url, '_blank', 'noopener,noreferrer')
      }
    } catch {
      toast.error('Failed to preview document')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Signed Documents</h1>
          <p className="text-muted-foreground mt-1">
            View and download all completed, signed documents
          </p>
        </div>
        <Button variant="outline" onClick={fetchSignedDocuments} className="gap-2">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 text-destructive text-sm">
          {error}
        </div>
      )}

      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent" />
          </div>
        ) : documents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <FileCheck className="w-12 h-12 text-muted-foreground" />
            <h3 className="font-semibold text-lg">No signed documents yet</h3>
            <p className="text-muted-foreground text-sm">
              Documents will appear here once they have been signed by recipients
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Document</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Size</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Signed On</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                  <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-green-100 text-green-600 rounded-lg flex items-center justify-center flex-shrink-0">
                          <FileCheck className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate">{doc.title}</p>
                          <p className="text-xs text-muted-foreground truncate">{doc.fileName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatBytes(doc.fileSize)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(doc.createdAt)}</td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary" className="bg-green-100 text-green-700 gap-1">
                        <FileCheck className="w-3 h-3" />
                        Signed
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePreview(doc.id)}
                          className="gap-1"
                        >
                          <Eye className="w-4 h-4" />
                          View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownload(doc.id, doc.fileName)}
                          className="gap-1"
                        >
                          <Download className="w-4 h-4" />
                          Download
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
