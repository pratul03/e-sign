'use client'

import { useState, useEffect } from 'react'
import { FileText, Mail, Clock, CheckCircle, XCircle, Download, Eye } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api/client'
import { useAuthStore } from '@/lib/stores/authStore'
import { toast } from 'sonner'

interface SigningRequest {
  id: string
  documentId: string
  document?: { title: string; fileName: string }
  recipientEmail: string
  status: string
  createdAt: string
  signedAt?: string
  expiresAt?: string
  accessToken?: string
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  NOT_SENT: { label: 'Not Sent', color: 'bg-slate-100 text-slate-700', icon: <Mail className="h-4 w-4 text-slate-400" /> },
  SENT:     { label: 'Sent',     color: 'bg-blue-100 text-blue-700',   icon: <Mail className="h-4 w-4 text-blue-500" /> },
  VIEWED:   { label: 'Viewed',   color: 'bg-amber-100 text-amber-700', icon: <Eye className="h-4 w-4 text-amber-500" /> },
  SIGNED:   { label: 'Signed',   color: 'bg-green-100 text-green-700', icon: <CheckCircle className="h-4 w-4 text-green-500" /> },
  DECLINED: { label: 'Declined', color: 'bg-red-100 text-red-700',     icon: <XCircle className="h-4 w-4 text-red-500" /> },
  EXPIRED:  { label: 'Expired',  color: 'bg-slate-100 text-slate-500', icon: <Clock className="h-4 w-4 text-slate-400" /> },
}

export default function SigningRequestsPage() {
  const { userWithRole } = useAuthStore()
  const organizationId = userWithRole?.currentOrganization?.id

  const [requests, setRequests] = useState<SigningRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  useEffect(() => {
    if (organizationId) fetchSigningRequests()
  }, [organizationId])

  const fetchSigningRequests = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await api.get('/signing-requests', { params: { organizationId } })
      setRequests(res.data?.requests || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch signing requests')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async (request: SigningRequest) => {
    if (!request.accessToken) return
    setDownloadingId(request.id)
    try {
      const res = await fetch(`/api/v1/signing-requests/token/${request.accessToken}/download`)
      if (!res.ok) throw new Error('Download unavailable')
      const data = await res.json()
      window.open(data.downloadUrl, '_blank')
    } catch {
      toast.error('Download not available. The document may not be signed yet.')
    } finally {
      setDownloadingId(null)
    }
  }

  const statusCfg = (status: string) => STATUS_CONFIG[status] ?? STATUS_CONFIG['NOT_SENT']

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Signing Requests</h1>
        <p className="text-muted-foreground mt-2">Track documents sent to others for signature</p>
      </div>

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 text-destructive text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent" />
        </div>
      ) : requests.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Mail className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Signing Requests</h3>
            <p className="text-muted-foreground text-sm">
              Send a template or document for signature to see requests here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {requests.map((request) => {
            const cfg = statusCfg(request.status)
            return (
              <Card key={request.id} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-5">
                  <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto_auto] items-center">
                    <div className="flex gap-3 items-start">
                      <FileText className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{request.document?.title || 'Document'}</p>
                        <p className="text-sm text-muted-foreground">To: {request.recipientEmail}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Sent {new Date(request.createdAt).toLocaleDateString()}
                          {request.signedAt && ` · Signed ${new Date(request.signedAt).toLocaleDateString()}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {cfg.icon}
                      <Badge className={`text-xs ${cfg.color}`}>{cfg.label}</Badge>
                    </div>

                    {request.expiresAt && request.status !== 'SIGNED' && (
                      <p className="text-xs text-muted-foreground hidden sm:block">
                        Expires {new Date(request.expiresAt).toLocaleDateString()}
                      </p>
                    )}

                    <div className="flex gap-2 justify-end">
                      {request.status === 'SIGNED' && request.accessToken && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownload(request)}
                          disabled={downloadingId === request.id}
                          className="flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          {downloadingId === request.id ? 'Loading…' : 'Download'}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

