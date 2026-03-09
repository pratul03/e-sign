'use client'

import { useRef, useState, useEffect } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { RotateCcw, Download } from 'lucide-react'
import { toast } from 'sonner'

interface SignatureCanvasProps {
  onSignatureCapture: (signatureData: string, type: 'drawn' | 'typed') => void
  disabled?: boolean
}

export function SignatureCanvas({ onSignatureCapture, disabled = false }: SignatureCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [typedSignature, setTypedSignature] = useState('')
  const [fontSize, setFontSize] = useState(48)

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Set canvas size
    canvas.width = canvas.offsetWidth
    canvas.height = canvas.offsetHeight

    // White background
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Gray border
    ctx.strokeStyle = '#e0e0e0'
    ctx.lineWidth = 2
    ctx.strokeRect(0, 0, canvas.width, canvas.height)
  }, [])

  // Handle canvas drawing
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (disabled) return
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    setIsDrawing(true)
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || disabled) return
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#000'
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const stopDrawing = () => {
    setIsDrawing(false)
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#e0e0e0'
    ctx.lineWidth = 2
    ctx.strokeRect(0, 0, canvas.width, canvas.height)
  }

  const saveDrawnSignature = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const signatureData = canvas.toDataURL('image/png')
    onSignatureCapture(signatureData, 'drawn')
  }

  const saveTypedSignature = () => {
    if (!typedSignature.trim()) {
      toast.error('Please enter your name')
      return
    }

    // Create a canvas for the typed signature
    const signatureCanvas = document.createElement('canvas')
    signatureCanvas.width = 300
    signatureCanvas.height = 100

    const ctx = signatureCanvas.getContext('2d')
    if (!ctx) return

    // White background
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, signatureCanvas.width, signatureCanvas.height)

    // Draw text
    ctx.font = `italic ${fontSize}px cursive`
    ctx.fillStyle = '#000'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(typedSignature, signatureCanvas.width / 2, signatureCanvas.height / 2)

    const signatureData = signatureCanvas.toDataURL('image/png')
    onSignatureCapture(signatureData, 'typed')
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-4">
      <Tabs defaultValue="draw" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="draw">Draw Signature</TabsTrigger>
          <TabsTrigger value="type">Type Signature</TabsTrigger>
        </TabsList>

        {/* Draw Signature Tab */}
        <TabsContent value="draw" className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Draw your signature below:</label>
            <canvas
              ref={canvasRef}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              className={`w-full h-48 border-2 border-dashed border-input rounded-lg bg-white cursor-crosshair ${
                disabled ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            />
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={clearCanvas}
              disabled={disabled}
              className="w-full"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Clear
            </Button>
            <Button
              onClick={saveDrawnSignature}
              disabled={disabled}
              className="w-full"
            >
              <Download className="w-4 h-4 mr-2" />
              Save Signature
            </Button>
          </div>
        </TabsContent>

        {/* Type Signature Tab */}
        <TabsContent value="type" className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Type your name:</label>
            <Input
              type="text"
              value={typedSignature}
              onChange={(e) => setTypedSignature(e.target.value)}
              placeholder="Enter your full name"
              disabled={disabled}
              className="text-lg"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Font Size: {fontSize}px</label>
            <input
              type="range"
              min="24"
              max="72"
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              disabled={disabled}
              className="w-full"
            />
          </div>

          {/* Preview */}
          <div className="p-4 border-2 border-dashed border-input rounded-lg bg-white min-h-32 flex items-center justify-center">
            <span
              style={{
                fontSize: `${fontSize}px`,
                fontStyle: 'italic',
                fontFamily: 'cursive',
              }}
            >
              {typedSignature || 'Your signature preview'}
            </span>
          </div>

          <Button
            onClick={saveTypedSignature}
            disabled={disabled}
            className="w-full"
          >
            <Download className="w-4 h-4 mr-2" />
            Save Signature
          </Button>
        </TabsContent>
      </Tabs>
    </div>
  )
}
