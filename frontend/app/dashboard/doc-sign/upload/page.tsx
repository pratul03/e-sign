'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Upload, FileInput, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/lib/stores/authStore'

export default function UploadPdfPage() {
  const router = useRouter()
  const { userWithRole } = useAuthStore()
  const organizationId = userWithRole?.currentOrganization?.id

  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      if (selectedFile.type !== 'application/pdf') {
        setError('Please select a PDF file')
        return
      }
      if (selectedFile.size > 50 * 1024 * 1024) {
        // 50MB limit
        setError('File size exceeds 50MB limit')
        return
      }
      setFile(selectedFile)
      setError(null)
    }
  }

  const handleUpload = async () => {
    if (!file || !organizationId) return
    if (!title.trim()) {
      setError('Please enter a document title')
      return
    }

    setUploading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('title', title.trim())

      const response = await fetch(`/api/v1/documents/upload?organizationId=${organizationId}`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      })

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.message || 'Failed to upload document')
      }

      const doc = await response.json()
      router.push(`/dashboard/doc-sign/send/${doc.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload document')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Upload & Sign PDF</h1>
        <p className="text-muted-foreground mt-2">
          Upload a PDF document, add signature placeholders, and sign it
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload PDF Document</CardTitle>
          <CardDescription>
            Select a PDF file to upload (maximum 50MB)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 text-destructive">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label htmlFor="doc-title">Document Title <span className="text-destructive">*</span></Label>
              <Input
                id="doc-title"
                placeholder="e.g. Service Agreement 2026"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1"
                disabled={uploading}
              />
            </div>

            <div className="border-2 border-dashed border-input rounded-lg p-8 text-center hover:bg-accent/50 transition-colors">
              <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <label className="cursor-pointer">
                <span className="text-sm font-medium">
                  Click to select or drag a PDF file
                </span>
                <Input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            </div>

            {file && (
              <div className="bg-accent/50 rounded-lg p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileInput className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">{file.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setFile(null)}
                  className="text-sm text-destructive hover:underline"
                >
                  Remove
                </button>
              </div>
            )}

            <Button
              onClick={handleUpload}
              disabled={!file || !title.trim() || uploading}
              className="w-full"
              size="lg"
            >
              {uploading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload PDF
                  <ArrowRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card>
        <CardHeader>
          <CardTitle>Next Steps</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2 text-sm">
            <li>
              <span className="font-medium">1. Upload PDF</span> - Select your PDF file from your
              computer
            </li>
            <li>
              <span className="font-medium">2. Place Placeholders</span> - Click on the document to
              add signature placeholders
            </li>
            <li>
              <span className="font-medium">3. Add Signatures</span> - Draw or type your signature
              in each placeholder
            </li>
            <li>
              <span className="font-medium">4. Send or Download</span> - Download the signed PDF
              or send to others for signature
            </li>
          </ol>
        </CardContent>
      </Card>
    </div>
  )
}
