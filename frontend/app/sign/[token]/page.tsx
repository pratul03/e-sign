'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams } from 'next/navigation'
import {
  CheckCircle, XCircle, FileText, AlertCircle,
  RotateCcw, PenLine, Type, Download, Shield, Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const API_URL = '/api/v1'

interface SignaturePlaceholder {
  id: string
  page: number
  x: number
  y: number
  width: number
  height: number
  label?: string
  isSigned: boolean
}

interface SigningRequestData {
  id: string
  recipientEmail: string
  status: string
  expiresAt: string
  documentUrl: string | null
  placeholders: SignaturePlaceholder[]
  document: {
    id: string
    title: string
    fileName: string
  }
  sentByUser: {
    firstName: string
    lastName: string
    email: string
  }
  organization: {
    name: string
  }
}

type PageState = 'loading' | 'ready' | 'signed' | 'declined' | 'error' | 'already_signed' | 'expired'

// ─── Canvas helpers ───────────────────────────────────────────────────────────
function initCanvasCtx(canvas: HTMLCanvasElement) {
  const dpr = window.devicePixelRatio || 1
  const w = canvas.offsetWidth || 600
  const h = 180
  canvas.width = w * dpr
  canvas.height = h * dpr
  const ctx = canvas.getContext('2d')!
  ctx.scale(dpr, dpr)

  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, 0, w, h)

  // Baseline
  ctx.strokeStyle = '#cbd5e1'
  ctx.lineWidth = 1
  ctx.setLineDash([6, 4])
  ctx.beginPath()
  ctx.moveTo(24, h * 0.72)
  ctx.lineTo(w - 24, h * 0.72)
  ctx.stroke()
  ctx.setLineDash([])

  // Hint
  ctx.font = '13px system-ui, sans-serif'
  ctx.fillStyle = '#94a3b8'
  ctx.textAlign = 'center'
  ctx.fillText('Sign here', w / 2, h * 0.88)
}

export default function PublicSigningPage() {
  const params = useParams()
  const token = params.token as string

  const [pageState, setPageState] = useState<PageState>('loading')
  const [requestData, setRequestData] = useState<SigningRequestData | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [signerName, setSignerName] = useState('')
  const [declineReason, setDeclineReason] = useState('')
  const [showDeclineDialog, setShowDeclineDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [activeTab, setActiveTab] = useState<'draw' | 'type'>('draw')
  const [capturedSignature, setCapturedSignature] = useState<string | null>(null)
  const [signatureConfirmed, setSignatureConfirmed] = useState(false)

  // Load signing request on mount
  useEffect(() => {
    if (!token) return
    fetchSigningRequest()
  }, [token])

  const fetchSigningRequest = async () => {
    try {
      setPageState('loading')
      const res = await fetch(`${API_URL}/signing-requests/token/${token}`)
      const data = await res.json()
      if (!res.ok) {
        const msg: string = data?.message || ''
        if (msg.toLowerCase().includes('already been signed')) {
          setPageState('already_signed')
        } else if (msg.toLowerCase().includes('expired')) {
          setPageState('expired')
        } else if (msg.toLowerCase().includes('declined')) {
          setPageState('declined')
        } else {
          setErrorMessage(msg || 'This signing link is invalid or has expired.')
          setPageState('error')
        }
        return
      }
      setRequestData(data)
      setPageState('ready')
    } catch {
      setErrorMessage('Failed to load signing request. Please check your internet connection.')
      setPageState('error')
    }
  }

  // Canvas initialization — wait one frame so offsetWidth is accurate
  useEffect(() => {
    if (pageState !== 'ready' || activeTab !== 'draw') return
    const canvas = canvasRef.current
    if (!canvas) return
    requestAnimationFrame(() => initCanvasCtx(canvas))
  }, [pageState, activeTab])

  const getPos = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>,
    rect: DOMRect,
  ) => {
    if ('touches' in e) return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top }
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const startDraw = useCallback((e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const { x, y } = getPos(e, rect)
    ctx.beginPath()
    ctx.moveTo(x, y)
    setIsDrawing(true)
  }, [])

  const draw = useCallback((e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const rect = canvas.getBoundingClientRect()
    const { x, y } = getPos(e, rect)
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#1e293b'
    ctx.lineTo(x, y)
    ctx.stroke()
  }, [isDrawing])

  const stopDraw = useCallback(() => setIsDrawing(false), [])

  const clearCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    initCanvasCtx(canvas)
    setCapturedSignature(null)
    setSignatureConfirmed(false)
  }

  const captureDrawnSignature = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    setCapturedSignature(canvas.toDataURL('image/png'))
    setSignatureConfirmed(true)
  }

  // Typed signature — uses signerName directly, no separate input needed
  const captureTypedSignature = () => {
    const name = signerName.trim()
    if (!name) return
    const offscreen = document.createElement('canvas')
    offscreen.width = 500
    offscreen.height = 130
    const ctx = offscreen.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 500, 130)
    ctx.font = 'italic 58px Georgia, serif'
    ctx.fillStyle = '#1e293b'
    ctx.textBaseline = 'middle'
    ctx.fillText(name, 20, 65)
    setCapturedSignature(offscreen.toDataURL('image/png'))
    setSignatureConfirmed(true)
  }

  const handleSubmitSignature = async () => {
    if (!capturedSignature || !signerName.trim()) return
    if (!requestData) return

    setIsSubmitting(true)
    try {
      const res = await fetch(`${API_URL}/signing-requests/token/${token}/sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          signatureData: capturedSignature,
          signerName: signerName.trim(),
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        setErrorMessage(err.message || 'Failed to submit signature.')
        setPageState('error')
        return
      }

      setPageState('signed')

      // Try to get the download URL
      try {
        const dlRes = await fetch(`${API_URL}/signing-requests/token/${token}/download`)
        if (dlRes.ok) {
          const dlData = await dlRes.json()
          setDownloadUrl(dlData.downloadUrl)
        }
      } catch {
        // Download URL is optional
      }
    } catch {
      setErrorMessage('Network error. Please try again.')
      setPageState('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDecline = async () => {
    setIsSubmitting(true)
    try {
      await fetch(`${API_URL}/signing-requests/token/${token}/decline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: declineReason }),
      })
      setPageState('declined')
    } catch {
      setErrorMessage('Failed to decline. Please try again.')
    } finally {
      setIsSubmitting(false)
      setShowDeclineDialog(false)
    }
  }

  // ─── Static states ───────────────────────────────────────────────────────
  if (pageState === 'loading') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-slate-600 font-medium">Loading your document…</p>
        </div>
      </div>
    )
  }

  if (pageState === 'error') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center space-y-4">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
            <XCircle className="w-8 h-8 text-red-500" />
          </div>
          <h1 className="text-xl font-bold text-slate-800">Unable to Load Document</h1>
          <p className="text-slate-600 text-sm">{errorMessage}</p>
          <p className="text-xs text-slate-400">If you believe this is an error, please contact the sender.</p>
        </div>
      </div>
    )
  }

  if (pageState === 'already_signed') {
    return (
      <div className="min-h-screen bg-linear-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center space-y-4">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="w-10 h-10 text-green-500" />
          </div>
          <h1 className="text-xl font-bold text-slate-800">Already Signed</h1>
          <p className="text-slate-600 text-sm">This document has already been signed. Thank you!</p>
          <p className="text-xs text-slate-400 pt-2 border-t border-slate-100">Powered by E-Sign Platform</p>
        </div>
      </div>
    )
  }

  if (pageState === 'expired') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center space-y-4">
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto">
            <Clock className="w-8 h-8 text-amber-500" />
          </div>
          <h1 className="text-xl font-bold text-slate-800">Link Expired</h1>
          <p className="text-slate-600 text-sm">This signing link has expired. Please contact the sender to resend it.</p>
          <p className="text-xs text-slate-400 pt-2 border-t border-slate-100">Powered by E-Sign Platform</p>
        </div>
      </div>
    )
  }

  if (pageState === 'signed') {
    return (
      <div className="min-h-screen bg-linear-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center space-y-5">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Document Signed!</h1>
            <p className="text-slate-600 mt-2 text-sm">
              You have successfully signed{' '}
              <span className="font-semibold text-slate-800">{requestData?.document.title}</span>.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              A confirmation has been sent to {requestData?.recipientEmail}.
            </p>
          </div>
          {downloadUrl && (
            <a
              href={downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-green-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-green-700 transition-colors text-sm"
            >
              <Download className="w-4 h-4" />
              Download Signed Document
            </a>
          )}
          <p className="text-xs text-slate-400 pt-2 border-t border-slate-100">Powered by E-Sign Platform</p>
        </div>
      </div>
    )
  }

  if (pageState === 'declined') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center space-y-4">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
            <XCircle className="w-8 h-8 text-slate-400" />
          </div>
          <h1 className="text-xl font-bold text-slate-800">Signing Declined</h1>
          <p className="text-slate-600 text-sm">You have declined to sign this document. The sender has been notified.</p>
          <p className="text-xs text-slate-400 pt-2 border-t border-slate-100">Powered by E-Sign Platform</p>
        </div>
      </div>
    )
  }

  if (!requestData) return null

  const senderName = `${requestData.sentByUser.firstName} ${requestData.sentByUser.lastName}`

  // ─── Ready state ─────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center shadow-sm">
              <PenLine className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800 leading-none">E-Sign</p>
              <p className="text-xs text-slate-400 mt-0.5">Secure Document Signing</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-slate-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200"
            onClick={() => setShowDeclineDialog(true)}
          >
            Decline to Sign
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5 pb-12">

        {/* Request info */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3 shadow-sm">
          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
            <FileText className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-sm min-w-0">
            <p className="text-slate-500">
              <span className="font-semibold text-slate-800">{senderName}</span>
              {' '}from{' '}
              <span className="font-semibold text-slate-800">{requestData.organization.name}</span>
              {' '}has requested your signature on:
            </p>
            <p className="font-bold text-slate-900 text-base mt-0.5 truncate">{requestData.document.title}</p>
            <p className="text-slate-400 text-xs mt-0.5">Recipient: {requestData.recipientEmail}</p>
          </div>
        </div>

        {/* Document Preview */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-slate-50">
            <FileText className="w-4 h-4 text-slate-400" />
            <span className="text-sm font-medium text-slate-700 truncate">{requestData.document.title}</span>
            {(requestData.placeholders?.length ?? 0) > 0 && (
              <span className="ml-auto text-xs bg-amber-100 text-amber-700 rounded-full px-2 py-0.5 font-medium shrink-0">
                {requestData.placeholders.filter(p => !p.isSigned).length} field(s) to sign
              </span>
            )}
          </div>
          <div className="p-4">
            {requestData.documentUrl ? (
              <div className="w-full rounded-lg overflow-hidden border border-slate-200">
                <object
                  data={`${requestData.documentUrl}#toolbar=1&navpanes=0`}
                  type="application/pdf"
                  className="w-full"
                  style={{ height: '580px' }}
                >
                  <div className="flex flex-col items-center justify-center py-16 text-slate-400 space-y-3 bg-slate-50">
                    <FileText className="w-12 h-12" />
                    <p className="text-sm font-medium">PDF preview not available in this browser</p>
                    <a
                      href={requestData.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
                    >
                      <Download className="w-4 h-4" />
                      Download PDF to view
                    </a>
                  </div>
                </object>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400 space-y-2 bg-slate-50 rounded-lg border border-slate-200">
                <FileText className="w-12 h-12" />
                <p className="text-sm">Document preview not available</p>
                <p className="text-xs">You can still sign the document below</p>
              </div>
            )}
          </div>
        </div>

        {/* ─── Signature Section ─────────────────────────────────────────── */}
        {pageState === 'ready' && !signatureConfirmed && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
              <PenLine className="w-4 h-4 text-slate-500" />
              <h2 className="text-base font-semibold text-slate-800">Add Your Signature</h2>
            </div>

            <div className="p-5 space-y-5">
              {/* Full name */}
              <div className="max-w-sm space-y-1.5">
                <label className="block text-sm font-medium text-slate-700">
                  Your Full Name <span className="text-red-500">*</span>
                </label>
                <Input
                  placeholder="e.g. Jane Smith"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  className="h-10"
                />
                <p className="text-xs text-slate-400">This name will appear on the signed document.</p>
              </div>

              <Tabs
                value={activeTab}
                onValueChange={(v) => {
                  setActiveTab(v as 'draw' | 'type')
                  setCapturedSignature(null)
                  setSignatureConfirmed(false)
                }}
              >
                <TabsList className="h-9">
                  <TabsTrigger value="draw" className="gap-1.5 text-xs px-4">
                    <PenLine className="w-3.5 h-3.5" /> Draw
                  </TabsTrigger>
                  <TabsTrigger value="type" className="gap-1.5 text-xs px-4">
                    <Type className="w-3.5 h-3.5" /> Type
                  </TabsTrigger>
                </TabsList>

                {/* Draw tab */}
                <TabsContent value="draw" className="mt-4 space-y-3">
                  <p className="text-sm text-slate-500">
                    Draw your signature in the box below using your mouse or finger.
                  </p>
                  <div className="relative rounded-xl overflow-hidden border border-slate-200 shadow-inner">
                    <canvas
                      ref={canvasRef}
                      className="w-full block touch-none cursor-crosshair"
                      style={{ height: '180px' }}
                      onMouseDown={startDraw}
                      onMouseMove={draw}
                      onMouseUp={stopDraw}
                      onMouseLeave={stopDraw}
                      onTouchStart={startDraw}
                      onTouchMove={draw}
                      onTouchEnd={stopDraw}
                    />
                    <button
                      onClick={clearCanvas}
                      title="Clear"
                      className="absolute top-2 right-2 w-8 h-8 bg-white/90 hover:bg-white border border-slate-200 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 shadow-sm transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <Button onClick={captureDrawnSignature} disabled={!signerName.trim()} className="gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Use This Signature
                  </Button>
                  {!signerName.trim() && (
                    <p className="text-xs text-amber-600">Enter your full name above to continue.</p>
                  )}
                </TabsContent>

                {/* Type tab — uses signerName, no duplicate input */}
                <TabsContent value="type" className="mt-4 space-y-3">
                  <p className="text-sm text-slate-500">
                    Your name will be rendered as a handwritten-style signature.
                  </p>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                    <p className="text-xs text-slate-400 font-medium uppercase tracking-wide px-4 pt-3">Preview</p>
                    <div className="px-6 pb-5 pt-2 min-h-22 flex items-end border-b border-dashed border-slate-300 mx-4 mb-4">
                      {signerName.trim() ? (
                        <span
                          style={{
                            fontFamily: 'Georgia, "Times New Roman", serif',
                            fontStyle: 'italic',
                            fontSize: 'clamp(1.6rem, 5vw, 2.4rem)',
                            lineHeight: 1,
                            color: '#0f172a',
                            letterSpacing: '-0.01em',
                          }}
                        >
                          {signerName}
                        </span>
                      ) : (
                        <span className="text-slate-300 text-sm italic">
                          Enter your full name above to see preview
                        </span>
                      )}
                    </div>
                  </div>
                  <Button onClick={captureTypedSignature} disabled={!signerName.trim()} className="gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Use This Signature
                  </Button>
                  {!signerName.trim() && (
                    <p className="text-xs text-amber-600">Enter your full name above to continue.</p>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </div>
        )}

        {/* ─── Confirmation ──────────────────────────────────────────────── */}
        {signatureConfirmed && capturedSignature && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-green-50 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-600" />
              <h2 className="text-base font-semibold text-green-800">Signature Captured</h2>
            </div>
            <div className="p-5 space-y-5">
              <div className="flex items-center gap-4 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="bg-white border border-slate-200 rounded-lg px-4 py-2 shrink-0 shadow-inner">
                  <img src={capturedSignature} alt="Your signature" className="h-14 object-contain max-w-50" />
                </div>
                <div className="text-sm min-w-0">
                  <p className="font-semibold text-slate-800 truncate">{signerName}</p>
                  <p className="text-slate-400 text-xs truncate">{requestData.recipientEmail}</p>
                  <button
                    className="text-xs text-blue-600 hover:text-blue-700 mt-1 underline underline-offset-2"
                    onClick={() => { setSignatureConfirmed(false); setCapturedSignature(null) }}
                  >
                    Change signature
                  </button>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <Shield className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-500 space-y-1">
                  <p className="font-semibold text-slate-700">By clicking "Sign Document" you confirm:</p>
                  <ul className="space-y-0.5 list-disc list-inside">
                    <li>Your electronic signature is legally binding</li>
                    <li>You have read and understood this document</li>
                    <li>This signature represents your intent to sign</li>
                  </ul>
                </div>
              </div>

              <div className="flex gap-3 flex-wrap">
                <Button
                  onClick={handleSubmitSignature}
                  disabled={isSubmitting}
                  className="bg-green-600 hover:bg-green-700 text-white gap-2 px-6"
                  size="lg"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Signing…
                    </>
                  ) : (
                    <>
                      <PenLine className="w-4 h-4" />
                      Sign Document
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => { setSignatureConfirmed(false); setCapturedSignature(null) }}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Decline Dialog */}
      {showDeclineDialog && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-md w-full space-y-4">
            <h2 className="text-lg font-bold text-slate-800">Decline Signing Request</h2>
            <p className="text-slate-500 text-sm">
              Are you sure you want to decline signing{' '}
              <span className="font-semibold text-slate-700">{requestData.document.title}</span>?
              The sender will be notified.
            </p>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">Reason (optional)</label>
              <textarea
                className="w-full border border-slate-200 rounded-lg p-2.5 text-sm text-slate-700 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
                placeholder="Let the sender know why…"
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
              />
            </div>
            <div className="flex gap-3 pt-1">
              <Button variant="destructive" onClick={handleDecline} disabled={isSubmitting} className="flex-1">
                {isSubmitting ? 'Declining…' : 'Confirm Decline'}
              </Button>
              <Button variant="outline" onClick={() => setShowDeclineDialog(false)} disabled={isSubmitting} className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      <footer className="text-center py-8 text-xs text-slate-400 border-t border-slate-200 bg-white">
        <Shield className="w-3.5 h-3.5 inline mr-1.5 text-slate-300" />
        Powered by E-Sign Platform · This is a legally binding electronic signature
      </footer>
    </div>
  )
}
