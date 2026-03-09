'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Document, Page, pdfjs } from 'react-pdf'
import {
  ChevronLeft,
  ChevronRight,
  Trash2,
  Send,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  MousePointer,
  Info,
  Loader2,
  AlertCircle,
  PenLine,
  Star,
  Calendar,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { api } from '@/lib/api/client'
import { useAuthStore } from '@/lib/stores/authStore'
import { toast } from 'sonner'

// Configure pdf.js worker via CDN (avoids Next.js bundler configuration)
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`

interface SignatureBox {
  id: string
  page: number
  x: number     // PDF points from left
  y: number     // PDF points from top
  width: number
  height: number
  signerEmail: string
  label: string
  type: 'signature' | 'stamp' | 'date'  // Field type
}

/** Fixed size for all signature fields */
const BOX_W = 200
const BOX_H = 60

type Step = 'place' | 'send' | 'done'

export default function SendDocumentPage() {
  const params = useParams()
  const documentId = params.documentId as string
  const router = useRouter()
  const { userWithRole } = useAuthStore()
  const organizationId = userWithRole?.currentOrganization?.id

  // ── Document ──────────────────────────────────────────────────────────────
  const [loading, setLoading] = useState(true)
  const [docInfo, setDocInfo] = useState<any>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [fetchError, setFetchError] = useState<string | null>(null)

  // ── PDF viewer ────────────────────────────────────────────────────────────
  const [numPages, setNumPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageDims, setPageDims] = useState({ width: 612, height: 792 })
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(700)
  const [pdfLoadError, setPdfLoadError] = useState(false)

  // ── Placement ─────────────────────────────────────────────────────────────
  const [boxes, setBoxes] = useState<SignatureBox[]>([])
  const [isPlacingMode, setIsPlacingMode] = useState(false)
  const [placingEmail, setPlacingEmail] = useState('')
  const [placingLabel, setPlacingLabel] = useState('Signature')
  const [placingType, setPlacingType] = useState<'signature' | 'stamp' | 'date'>('signature')

  // ── Drag/Resize ────────────────────────────────────────────────────────────
  const [draggedBoxId, setDraggedBoxId] = useState<string | null>(null)
  const [resizingBoxId, setResizingBoxId] = useState<string | null>(null)
  const [editingBoxId, setEditingBoxId] = useState<string | null>(null)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })

  // ── Send step ─────────────────────────────────────────────────────────────
  const [step, setStep] = useState<Step>('place')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [sendError, setSendError] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)

  // ── Fetch document + signed URL ───────────────────────────────────────────
  useEffect(() => {
    if (!organizationId || !documentId) return
    fetchDocument()
  }, [organizationId, documentId])

  const fetchDocument = async () => {
    try {
      setLoading(true)
      setFetchError(null)
      const docRes = await api.get(`/documents/${documentId}`, { params: { organizationId } })
      setDocInfo(docRes.data)
      // Use the backend proxy endpoint — avoids Cloudinary auth issues in the browser
      setPdfUrl(`/api/v1/documents/${documentId}/download?organizationId=${organizationId}`)
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Failed to load document')
    } finally {
      setLoading(false)
    }
  }

  // ── Track container width for PDF scale ───────────────────────────────────
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    setContainerWidth(el.offsetWidth || 700)
    const obs = new ResizeObserver((entries) => {
      setContainerWidth(entries[0].contentRect.width)
    })
    obs.observe(el)
    return () => obs.disconnect()
  }, [step]) // re-observe when step changes (layout shift)

  const handlePageLoadSuccess = useCallback((page: any) => {
    try {
      const vp = page.getViewport({ scale: 1 })
      setPageDims({ width: vp.width, height: vp.height })
    } catch {
      setPageDims({ width: 612, height: 792 })
    }
  }, [])

  /** Screen pixels per PDF point */
  const scale = containerWidth > 0 ? containerWidth / pageDims.width : 1
  /** Height of the rendered PDF page in pixels */
  const renderedHeight = pageDims.height * scale

  // ── Handle overlay click to place a box ──────────────────────────────────
  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPlacingMode) return
    if (!placingEmail.trim()) {
      toast.error('Enter the signer email before placing a signature field')
      setIsPlacingMode(false)
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const clickX = e.clientX - rect.left
    const clickY = e.clientY - rect.top

    // Centre the box on the click point, clamp to page bounds
    const pdfX = Math.max(0, Math.min(Math.round(clickX / scale - BOX_W / 2), pageDims.width - BOX_W))
    const pdfY = Math.max(0, Math.min(Math.round(clickY / scale - BOX_H / 2), pageDims.height - BOX_H))

    setBoxes((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        page: currentPage,
        x: pdfX,
        y: pdfY,
        width: BOX_W,
        height: BOX_H,
        signerEmail: placingEmail,
        label: placingLabel || 'Signature',
        type: placingType,
      },
    ])
    setIsPlacingMode(false)
    toast.success('Signature field placed')
  }

  const removeBox = (id: string) => setBoxes((prev) => prev.filter((b) => b.id !== id))

  // ── Drag handlers ──────────────────────────────────────────────────────────
  const handleBoxMouseDown = (e: React.MouseEvent, boxId: string) => {
    e.stopPropagation()
    if (e.button !== 0) return // Only left mouse button
    const box = boxes.find((b) => b.id === boxId)
    if (!box) return
    const rect = (e.currentTarget as HTMLElement).parentElement?.getBoundingClientRect()
    if (!rect) return
    setDraggedBoxId(boxId)
    setDragOffset({
      x: e.clientX - rect.left - box.x * scale,
      y: e.clientY - rect.top - box.y * scale,
    })
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (draggedBoxId && !resizingBoxId) {
      const rect = e.currentTarget.getBoundingClientRect()
      const newX = Math.max(0, Math.min((e.clientX - rect.left - dragOffset.x) / scale, pageDims.width - 150))
      const newY = Math.max(0, Math.min((e.clientY - rect.top - dragOffset.y) / scale, pageDims.height - 75))
      setBoxes((prev) =>
        prev.map((b) =>
          b.id === draggedBoxId ? { ...b, x: Math.round(newX), y: Math.round(newY) } : b,
        ),
      )
    }
    if (resizingBoxId) {
      const rect = e.currentTarget.getBoundingClientRect()
      const box = boxes.find((b) => b.id === resizingBoxId)
      if (!box) return
      const newWidth = Math.max(100, (e.clientX - rect.left - box.x * scale) / scale)
      const newHeight = Math.max(60, (e.clientY - rect.top - box.y * scale) / scale)
      setBoxes((prev) =>
        prev.map((b) =>
          b.id === resizingBoxId
            ? { ...b, width: Math.round(newWidth), height: Math.round(newHeight) }
            : b,
        ),
      )
    }
  }

  const handleMouseUp = () => {
    setDraggedBoxId(null)
    setResizingBoxId(null)
  }

  const startResize = (e: React.MouseEvent, boxId: string) => {
    e.stopPropagation()
    setResizingBoxId(boxId)
  }

  const updateBox = (id: string, updates: Partial<SignatureBox>) => {
    setBoxes((prev) => prev.map((b) => (b.id === id ? { ...b, ...updates } : b)))
  }

  const handleContinueToSend = () => {
    // Auto-fill recipient email from the placed boxes (if consistent)
    const emails = [...new Set(boxes.map((b) => b.signerEmail).filter(Boolean))]
    if (emails.length === 1) setRecipientEmail(emails[0])
    else if (placingEmail) setRecipientEmail(placingEmail)
    setSendError(null)
    setStep('send')
  }

  // ── Send document ─────────────────────────────────────────────────────────
  const handleSend = async () => {
    const email = recipientEmail.trim()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setSendError('Please enter a valid recipient email address')
      return
    }
    setSendError(null)
    setIsSending(true)
    try {
      // 1. Save signature placeholder records
      for (const box of boxes) {
        await api.post(
          `/documents/${documentId}/placeholders`,
          {
            page: box.page,
            x: box.x,
            y: box.y,
            width: box.width,
            height: box.height,
            signerEmail: box.signerEmail || email,
            label: box.label,
          },
          { params: { organizationId } },
        )
      }
      // 2. Create signing request → triggers invitation email
      await api.post(
        '/signing-requests',
        { documentId, recipientEmail: email },
        { params: { organizationId } },
      )
      setStep('done')
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Failed to send document')
    } finally {
      setIsSending(false)
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // Loading / Error states
  // ══════════════════════════════════════════════════════════════════════════
  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">Loading document…</p>
        </div>
      </div>
    )
  }

  if (fetchError) {
    return (
      <div className="max-w-lg mx-auto py-12 space-y-4">
        <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {fetchError}
        </div>
        <Button variant="outline" onClick={() => router.back()} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Go Back
        </Button>
      </div>
    )
  }

  // ══════════════════════════════════════════════════════════════════════════
  // Step: done
  // ══════════════════════════════════════════════════════════════════════════
  if (step === 'done') {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-6">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle className="w-10 h-10 text-green-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Document Sent!</h1>
          <p className="text-muted-foreground mt-2">
            A signing invitation has been emailed to{' '}
            <span className="font-semibold text-foreground">{recipientEmail}</span>.{' '}
            Once they sign, a copy will be saved and emailed to them.
          </p>
        </div>
        <div className="flex gap-3 justify-center flex-wrap">
          <Button
            variant="outline"
            onClick={() => router.push('/dashboard/doc-sign/requests')}
            className="gap-2"
          >
            View Signing Requests
          </Button>
          <Button onClick={() => router.push('/dashboard/doc-sign/upload')} className="gap-2">
            <PenLine className="w-4 h-4" />
            Send Another
          </Button>
        </div>
      </div>
    )
  }

  // ══════════════════════════════════════════════════════════════════════════
  // Step: send
  // ══════════════════════════════════════════════════════════════════════════
  if (step === 'send') {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setStep('place')} disabled={isSending}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Send for Signing</h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              Enter the recipient's email — they'll receive a secure link to sign.
            </p>
          </div>
        </div>

        {sendError && (
          <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {sendError}
          </div>
        )}

        {/* Document summary */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Document Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Document</span>
              <span className="font-medium truncate ml-4 text-right">
                {docInfo?.title || docInfo?.fileName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Signature fields</span>
              <span className="font-medium">{boxes.length}</span>
            </div>
            {boxes.length > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Pages with fields</span>
                <span className="font-medium">
                  {[...new Set(boxes.map((b) => `p.${b.page}`))].join(', ')}
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Placed fields summary */}
        {boxes.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Placed Signature Fields</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {boxes.map((box, i) => (
                  <div
                    key={box.id}
                    className="flex items-center gap-3 rounded-lg border px-3 py-2 text-sm bg-muted/30"
                  >
                    <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{box.label}</p>
                      <p className="text-muted-foreground text-xs truncate">{box.signerEmail}</p>
                    </div>
                    <Badge variant="outline" className="text-xs shrink-0">
                      Page {box.page}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recipient form */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recipient</CardTitle>
            <CardDescription>
              This person will receive an email invitation with a link to sign the document.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="recipient-email">
                Email Address <span className="text-destructive">*</span>
              </Label>
              <Input
                id="recipient-email"
                type="email"
                placeholder="recipient@example.com"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !isSending && handleSend()}
                disabled={isSending}
              />
            </div>
          </CardContent>
        </Card>

        <Button
          size="lg"
          className="w-full gap-2"
          onClick={handleSend}
          disabled={isSending || !recipientEmail.trim()}
        >
          {isSending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Sending…
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Send Signing Invitation
            </>
          )}
        </Button>
      </div>
    )
  }

  // ══════════════════════════════════════════════════════════════════════════
  // Step: place — main PDF editor
  // ══════════════════════════════════════════════════════════════════════════
  const pageBoxes = boxes.filter((b) => b.page === currentPage)

  return (
    <div className="flex gap-5 overflow-hidden" style={{ height: 'calc(100vh - 180px)', minHeight: 620 }}>
      {/* ─── Left: PDF viewer ────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden rounded-xl border bg-muted/20 min-w-0">
        {/* Top bar: page navigation */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b bg-background shrink-0">
          <span className="text-sm font-semibold truncate text-foreground max-w-50">
            {docInfo?.title || docInfo?.fileName || 'Document'}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => p - 1)}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm text-muted-foreground min-w-24 text-center">
              Page {currentPage} of {numPages || '…'}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              disabled={currentPage >= numPages}
              onClick={() => setCurrentPage((p) => p + 1)}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          {isPlacingMode && (
            <Badge className="bg-amber-100 text-amber-800 border border-amber-300 gap-1">
              <MousePointer className="w-3 h-3" />
              Click to place
            </Badge>
          )}
        </div>

        {/* PDF canvas + overlay */}
        <div className="flex-1 overflow-auto flex justify-center bg-muted/30 p-4">
          {!pdfLoadError ? (
            <div
              ref={containerRef}
              className="relative select-none shadow-md"
              style={{ width: '100%', maxWidth: 800 }}
            >
              {pdfUrl && (
                <Document
                  file={pdfUrl}
                  onLoadSuccess={({ numPages: n }) => setNumPages(n)}
                  onLoadError={() => setPdfLoadError(true)}
                  loading={
                    <div className="flex items-center justify-center bg-white"
                      style={{ height: renderedHeight || 600 }}>
                      <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                    </div>
                  }
                >
                  <Page
                    pageNumber={currentPage}
                    width={containerWidth || 700}
                    onLoadSuccess={handlePageLoadSuccess}
                    renderAnnotationLayer={false}
                    renderTextLayer={false}
                  />
                </Document>
              )}

              {/* Transparent overlay — captures clicks in placing mode */}
              <div
                className="absolute inset-0"
                style={{
                  height: renderedHeight,
                  pointerEvents: isPlacingMode ? 'auto' : 'auto',
                  cursor: isPlacingMode ? 'crosshair' : 'default',
                }}
                onClick={handleOverlayClick}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
              >
                {pageBoxes.map((box) => {
                  const getTypeIcon = (type: string) => {
                    switch(type) {
                      case 'signature': return <PenLine className="w-3 h-3" />
                      case 'stamp': return <Star className="w-3 h-3" />
                      case 'date': return <Calendar className="w-3 h-3" />
                      default: return null
                    }
                  }
                  return (
                    <div
                      key={box.id}
                      className={`absolute group transition-opacity ${draggedBoxId === box.id || resizingBoxId === box.id ? 'opacity-75' : ''}`}
                      style={{
                        left: box.x * scale,
                        top: box.y * scale,
                        width: box.width * scale,
                        height: box.height * scale,
                        pointerEvents: isPlacingMode ? 'none' : 'auto',
                        cursor: draggedBoxId === box.id ? 'grabbing' : 'grab',
                      }}
                      onMouseDown={(e) => handleBoxMouseDown(e, box.id)}
                    >
                      <div className="w-full h-full border-2 border-blue-500 bg-blue-100/60 rounded-sm flex flex-col items-center justify-center relative overflow-hidden">
                        <div className="flex items-center gap-1 text-xs text-blue-800 font-medium text-center px-1">
                          {getTypeIcon(box.type)}
                          <span>{box.signerEmail || box.label}</span>
                        </div>
                        <span className="text-[10px] text-blue-600 mt-0.5">{box.type}</span>

                        {/* Delete button */}
                        {!isPlacingMode && (
                          <button
                            className="absolute -top-2 -right-2 w-5 h-5 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center shadow transition-opacity z-10"
                            onClick={(e) => {
                              e.stopPropagation()
                              removeBox(box.id)
                            }}
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        )}

                        {/* Edit button */}
                        {!isPlacingMode && (
                          <button
                            className="absolute -top-2 -left-2 w-5 h-5 bg-primary text-primary-foreground rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center shadow transition-opacity z-10"
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditingBoxId(box.id)
                            }}
                          >
                            <PenLine className="w-2.5 h-2.5" />
                          </button>
                        )}

                        {/* Resize handle */}
                        {!isPlacingMode && (
                          <div
                            className="absolute bottom-0 right-0 w-3 h-3 bg-blue-600 cursor-se-resize rounded-tl opacity-0 group-hover:opacity-100 transition-opacity"
                            onMouseDown={(e) => startResize(e, box.id)}
                          />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground space-y-3 text-sm">
              <AlertCircle className="w-10 h-10" />
              <p>Could not render the PDF preview.</p>
              <p className="text-xs text-center max-w-xs">
                You can still place signature fields and send — the recipient will see the
                actual PDF.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ─── Right: Sidebar ──────────────────────────────────────────────── */}
      <div className="w-80 shrink-0 flex flex-col gap-4 overflow-y-auto pr-1 pb-4">
        <div>
          <h1 className="text-xl font-bold">Place Signature Fields</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure a signer, then click "Place Field" and click on the PDF where they should sign.
          </p>
        </div>

        {/* Field settings */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Field Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">
                Signer Email <span className="text-destructive">*</span>
              </Label>
              <Input
                type="email"
                placeholder="signer@example.com"
                value={placingEmail}
                onChange={(e) => setPlacingEmail(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Label</Label>
              <Input
                placeholder="Signature"
                value={placingLabel}
                onChange={(e) => setPlacingLabel(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Field Type</Label>
              <Select value={placingType} onValueChange={(value: any) => setPlacingType(value)}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
              <SelectContent>
                  <SelectItem value="signature" className="flex items-center gap-2">
                    Signature
                  </SelectItem>
                  <SelectItem value="stamp" className="flex items-center gap-2">
                    Stamp/Seal
                  </SelectItem>
                  <SelectItem value="date" className="flex items-center gap-2">
                    Date
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              className="w-full gap-2"
              size="sm"
              variant={isPlacingMode ? 'destructive' : 'default'}
              onClick={() => {
                if (!placingEmail.trim() && !isPlacingMode) {
                  toast.error('Enter a signer email first')
                  return
                }
                setIsPlacingMode((v) => !v)
              }}
            >
              <MousePointer className="w-3.5 h-3.5" />
              {isPlacingMode ? 'Cancel' : 'Place Field on PDF'}
            </Button>

            {isPlacingMode && (
              <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                Click anywhere on <strong>page {currentPage}</strong> to place the signature field.
                Use the arrows above to navigate pages first.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Placed fields list */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center justify-between">
              Placed Fields
              <Badge variant="secondary" className="text-xs">{boxes.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {boxes.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">
                No fields placed yet.
                <br />
                Enter a signer email above and click "Place Field on PDF".
              </p>
            ) : (
              <div className="space-y-2">
                {boxes.map((box, i) => {
                  const getTypeIcon = (type: string) => {
                    switch(type) {
                      case 'signature': return <PenLine className="w-3 h-3" />
                      case 'stamp': return <Star className="w-3 h-3" />
                      case 'date': return <Calendar className="w-3 h-3" />
                      default: return null
                    }
                  }
                  const isEditing = editingBoxId === box.id
                  return (
                    <div
                      key={box.id}
                      className={`rounded-lg border text-xs transition-colors ${
                        isEditing ? 'border-primary' : box.page === currentPage ? 'bg-blue-50 border-blue-200' : 'bg-muted/30'
                      }`}
                    >
                      {/* Summary row */}
                      <div className="flex items-start gap-2 p-2">
                        <div className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold truncate flex items-center gap-1.5">
                            {getTypeIcon(box.type)}
                            <span>{box.label}</span>
                          </p>
                          <p className="text-muted-foreground truncate text-[11px]">{box.signerEmail}</p>
                          <p className="text-muted-foreground text-[10px]">
                            Page {box.page} • {Math.round(box.width)}×{Math.round(box.height)}px
                          </p>
                        </div>
                        <div className="flex gap-1 shrink-0 flex-col">
                          <Button
                            variant="ghost"
                            size="icon"
                            className={`h-6 w-6 p-0 ${isEditing ? 'text-primary bg-primary/10' : 'text-primary'}`}
                            onClick={() => setEditingBoxId(isEditing ? null : box.id)}
                          >
                            <PenLine className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-destructive hover:bg-destructive/10 p-0"
                            onClick={() => removeBox(box.id)}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>

                      {/* Inline edit panel — no absolute positioning, no clipping issues */}
                      {isEditing && (
                        <div className="border-t px-2.5 pb-2.5 pt-2 space-y-1.5 bg-primary/5 rounded-b-lg">
                          <div>
                            <label className="text-[10px] font-semibold text-muted-foreground">Email</label>
                            <Input
                              value={box.signerEmail}
                              onChange={(e) => updateBox(box.id, { signerEmail: e.target.value })}
                              className="h-7 text-xs mt-0.5"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <div>
                              <label className="text-[10px] font-semibold text-muted-foreground">Width</label>
                              <Input
                                type="number"
                                value={Math.round(box.width)}
                                onChange={(e) => updateBox(box.id, { width: parseInt(e.target.value) || 100 })}
                                className="h-7 text-xs mt-0.5"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-semibold text-muted-foreground">Height</label>
                              <Input
                                type="number"
                                value={Math.round(box.height)}
                                onChange={(e) => updateBox(box.id, { height: parseInt(e.target.value) || 60 })}
                                className="h-7 text-xs mt-0.5"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-[10px] font-semibold text-muted-foreground">Type</label>
                            <Select value={box.type} onValueChange={(value: any) => updateBox(box.id, { type: value })}>
                              <SelectTrigger className="h-7 text-xs mt-1">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="signature">Signature</SelectItem>
                                <SelectItem value="stamp">Stamp</SelectItem>
                                <SelectItem value="date">Date</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full h-7 text-xs"
                            onClick={() => setEditingBoxId(null)}
                          >
                            Done
                          </Button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Info hint */}
        <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg p-3">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            You can send without placing fields — the recipient can still sign from the
            signature panel at the bottom of the signing page.
          </span>
        </div>

        {/* Continue button */}
        <Button size="lg" className="w-full gap-2" onClick={handleContinueToSend}>
          Continue to Send
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}
