'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ArrowLeft, Plus, Trash2, AlertCircle, Save, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { api } from '@/lib/api/client'
import { useAuthStore } from '@/lib/stores/authStore'

interface Template {
  id: string
  name: string
  description?: string
  content?: string
  createdAt: string
  updatedAt: string
}

interface SignaturePlaceholder {
  id?: string
  name: string
  email: string
  type: 'signature' | 'initials' | 'date'
  required: boolean
}

export default function PlaceholderEditorPage() {
  const router = useRouter()
  const params = useParams()
  const templateId = params.id as string
  const { userWithRole } = useAuthStore()
  const organizationId = userWithRole?.currentOrganization?.id

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [template, setTemplate] = useState<Template | null>(null)
  const [placeholders, setPlaceholders] = useState<SignaturePlaceholder[]>([])
  const [newPlaceholder, setNewPlaceholder] = useState<SignaturePlaceholder>({
    name: '',
    email: '',
    type: 'signature',
    required: true,
  })

  useEffect(() => {
    if (organizationId && templateId) {
      fetchTemplate()
    }
  }, [templateId, organizationId])

  const fetchTemplate = async () => {
    if (!organizationId || !templateId) return

    try {
      setLoading(true)
      setError(null)
      const response = await api.get(`/templates/${templateId}`, {
        params: { organizationId },
      })

      setTemplate(response.data)
      // Load existing placeholders saved on this template
      try {
        const phRes = await api.get(`/templates/${templateId}/placeholders`, {
          params: { organizationId },
        })
        setPlaceholders(phRes.data?.placeholders || [])
      } catch {
        setPlaceholders([])
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to load template'
      setError(errorMsg)
      console.error('❌ Failed to load template:', errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const handleAddPlaceholder = () => {
    if (!newPlaceholder.name.trim()) {
      setError('Placeholder name is required')
      return
    }

    if (!newPlaceholder.email.trim()) {
      setError('Signer email is required')
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(newPlaceholder.email)) {
      setError('Invalid email address')
      return
    }

    setPlaceholders([
      ...placeholders,
      {
        ...newPlaceholder,
        id: Date.now().toString(),
      },
    ])

    setNewPlaceholder({
      name: '',
      email: '',
      type: 'signature',
      required: true,
    })

    setError(null)
  }

  const handleRemovePlaceholder = (id: string | undefined) => {
    if (!id) return
    setPlaceholders(placeholders.filter((p) => p.id !== id))
  }

  const handleSavePlaceholders = async () => {
    if (!organizationId || !template) {
      setError('Template not found')
      return
    }

    if (placeholders.length === 0) {
      setError('Add at least one signature placeholder')
      return
    }

    try {
      setSaving(true)
      setError(null)

      // Save placeholders to the backend
      await api.post(
        `/templates/${templateId}/placeholders`,
        { placeholders },
        {
          params: { organizationId },
        }
      )

      console.log('✅ Signature placeholders saved')
      router.push('/dashboard/doc-sign/templates')
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to save placeholders'
      setError(errorMsg)
      console.error('❌ Failed to save placeholders:', errorMsg)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent"></div>
      </div>
    )
  }

  if (!template) {
    return (
      <div className="space-y-4">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <h3 className="text-lg font-semibold mb-2">Template Not Found</h3>
            <p className="text-muted-foreground">The template you're looking for doesn't exist.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-border bg-secondary/30 p-4 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            disabled={saving}
            className="h-9 w-9"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Add Signature Placeholders</h1>
            <p className="text-sm text-muted-foreground">
              Configure where signatories need to sign the document
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {error && (
          <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p className="font-medium">{error}</p>
          </div>
        )}

        {/* Template Info */}
        <Card>
          <CardHeader>
            <CardTitle>{template.name}</CardTitle>
            {template.description && (
              <CardDescription>{template.description}</CardDescription>
            )}
          </CardHeader>
        </Card>

        {/* Template Preview */}
        {template.content && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Template Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className="border rounded-lg p-6 bg-white max-h-96 overflow-y-auto prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: template.content }}
              />
            </CardContent>
          </Card>
        )}

        {/* Add New Placeholder */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Signature Placeholder</CardTitle>
            <CardDescription>
              Define who needs to sign and where
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Signer Name</label>
                <input
                  type="text"
                  value={newPlaceholder.name}
                  onChange={(e) =>
                    setNewPlaceholder({ ...newPlaceholder, name: e.target.value })
                  }
                  placeholder="e.g., Client"
                  className="w-full px-3 py-2 border border-input rounded-md text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Signer Email</label>
                <input
                  type="email"
                  value={newPlaceholder.email}
                  onChange={(e) =>
                    setNewPlaceholder({ ...newPlaceholder, email: e.target.value })
                  }
                  placeholder="signer@example.com"
                  className="w-full px-3 py-2 border border-input rounded-md text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Placeholder Type</label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="w-full justify-between">
                      {newPlaceholder.type.charAt(0).toUpperCase() + newPlaceholder.type.slice(1)}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-48">
                    <DropdownMenuItem
                      onClick={() =>
                        setNewPlaceholder({ ...newPlaceholder, type: 'signature' })
                      }
                    >
                      {newPlaceholder.type === 'signature' && <Check className="w-4 h-4 mr-2" />}
                      Signature
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        setNewPlaceholder({ ...newPlaceholder, type: 'initials' })
                      }
                    >
                      {newPlaceholder.type === 'initials' && <Check className="w-4 h-4 mr-2" />}
                      Initials
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        setNewPlaceholder({ ...newPlaceholder, type: 'date' })
                      }
                    >
                      {newPlaceholder.type === 'date' && <Check className="w-4 h-4 mr-2" />}
                      Date
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="space-y-2 flex items-end">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newPlaceholder.required}
                    onChange={(e) =>
                      setNewPlaceholder({
                        ...newPlaceholder,
                        required: e.target.checked,
                      })
                    }
                    className="w-4 h-4"
                  />
                  <span className="text-sm font-medium">Required</span>
                </label>
              </div>
            </div>

            <Button onClick={handleAddPlaceholder} className="w-full gap-2">
              <Plus className="w-4 h-4" />
              Add Placeholder
            </Button>
          </CardContent>
        </Card>

        {/* Placeholders List */}
        {placeholders.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Signature Placeholders ({placeholders.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {placeholders.map((placeholder) => (
                <div
                  key={placeholder.id}
                  className="flex items-center justify-between p-4 border rounded-lg bg-muted/30"
                >
                  <div className="flex-1">
                    <h4 className="font-medium">{placeholder.name}</h4>
                    <p className="text-sm text-muted-foreground">{placeholder.email}</p>
                    <div className="flex gap-2 mt-2">
                      <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                        {placeholder.type}
                      </span>
                      {placeholder.required && (
                        <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">
                          Required
                        </span>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemovePlaceholder(placeholder.id)}
                    className="text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 justify-end sticky bottom-0 bg-background p-4 border-t">
          <Button variant="outline" onClick={() => router.back()} disabled={saving}>
            Cancel
          </Button>
          <Button
            onClick={handleSavePlaceholders}
            disabled={saving || placeholders.length === 0}
            className="gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Placeholders'}
          </Button>
        </div>
      </div>
    </div>
  )
}
