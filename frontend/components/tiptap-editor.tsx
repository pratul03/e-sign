'use client'

import { useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import {
  Bold,
  Italic,
  Strikethrough,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  Redo,
  Undo,
  ImageIcon,
  Loader2,
  X,
  Maximize2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { api } from '@/lib/api/client'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface TiptapEditorProps {
  content?: string
  onChange?: (content: string) => void
  placeholder?: string
}

interface ImageResizeState {
  src: string
  width: string
  height: string
  isOpen: boolean
}

export function TiptapEditor({ content = '', onChange, placeholder = 'Start writing...' }: TiptapEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [resizeImage, setResizeImage] = useState<ImageResizeState>({
    src: '',
    width: '',
    height: '',
    isOpen: false,
  })

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({
        allowBase64: true,
        HTMLAttributes: {
          class: 'max-w-full h-auto rounded-lg cursor-pointer hover:opacity-80 transition-opacity',
        },
      }).extend({
        addAttributes() {
          return {
            ...this.parent?.(),
            width: {
              default: null,
              parseHTML: (element) => element.getAttribute('width') || element.style.width || null,
              renderHTML: (attributes) => {
                if (!attributes.width) return {}
                return {
                  width: attributes.width,
                  style: `width: ${attributes.width}${isNaN(attributes.width) ? '' : 'px'}`,
                }
              },
            },
            height: {
              default: null,
              parseHTML: (element) => element.getAttribute('height') || element.style.height || null,
              renderHTML: (attributes) => {
                if (!attributes.height) return {}
                return {
                  height: attributes.height,
                  style: `height: ${attributes.height}${isNaN(attributes.height) ? '' : 'px'}`,
                }
              },
            },
          }
        },
      }),
      Link.configure({
        openOnClick: false,
      }),
    ],
    content,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML())
    },
  })

  if (!editor) {
    return null
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      setUploadingImage(true)

      // Check file type
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file')
        return
      }

      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image must be less than 5MB')
        return
      }

      // Read file as base64 for embedding in editor
      const reader = new FileReader()
      reader.onload = (event) => {
        const base64String = event.target?.result as string
        editor.chain().focus().setImage({ src: base64String }).run()
        console.log('✅ Image embedded in editor')
      }
      reader.readAsDataURL(file)

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (err) {
      console.error('❌ Image upload failed:', err)
      toast.error('Failed to upload image')
    } finally {
      setUploadingImage(false)
    }
  }

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement
    if (target.tagName === 'IMG') {
      const img = target as HTMLImageElement
      const width = img.getAttribute('width') || String(img.offsetWidth) || '300'
      const height = img.getAttribute('height') || String(img.offsetHeight) || 'auto'
      
      setResizeImage({
        src: img.src,
        width,
        height,
        isOpen: true,
      })
    }
  }

  const applyImageResize = () => {
    if (!editor) return

    const width = resizeImage.width.trim() ? resizeImage.width.trim() : null
    const height = resizeImage.height.trim() ? resizeImage.height.trim() : null

    // Find and update the image in the editor
    editor
      .chain()
      .focus()
      .updateAttributes('image', {
        width,
        height,
      })
      .run()

    setResizeImage({ src: '', width: '', height: '', isOpen: false })
    console.log('✅ Image resized')
  }

  const ToolbarButton = ({ icon: Icon, onClick, isActive, title, disabled }: any) => (
    <Button
      variant={isActive ? 'default' : 'outline'}
      size="sm"
      onClick={onClick}
      title={title}
      disabled={disabled}
      className="px-2"
    >
      {disabled && Icon === Loader2 ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Icon className="h-4 w-4" />
      )}
    </Button>
  )

  return (
    <div className="border border-border rounded-lg overflow-hidden bg-background">
      {/* Toolbar */}
      <div className="bg-secondary/30 border-b border-border p-3 flex flex-wrap gap-2">
        <div className="flex gap-1 border-r border-border pr-2">
          <ToolbarButton
            icon={Bold}
            onClick={() => editor.chain().focus().toggleBold().run()}
            isActive={editor.isActive('bold')}
            title="Bold"
          />
          <ToolbarButton
            icon={Italic}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            isActive={editor.isActive('italic')}
            title="Italic"
          />
          <ToolbarButton
            icon={Strikethrough}
            onClick={() => editor.chain().focus().toggleStrike().run()}
            isActive={editor.isActive('strike')}
            title="Strikethrough"
          />
        </div>

        <div className="flex gap-1 border-r border-border pr-2">
          <ToolbarButton
            icon={Heading2}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            isActive={editor.isActive('heading', { level: 2 })}
            title="Heading 2"
          />
          <ToolbarButton
            icon={Heading3}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            isActive={editor.isActive('heading', { level: 3 })}
            title="Heading 3"
          />
        </div>

        <div className="flex gap-1 border-r border-border pr-2">
          <ToolbarButton
            icon={List}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            isActive={editor.isActive('bulletList')}
            title="Bullet List"
          />
          <ToolbarButton
            icon={ListOrdered}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            isActive={editor.isActive('orderedList')}
            title="Ordered List"
          />
          <ToolbarButton
            icon={Quote}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            isActive={editor.isActive('blockquote')}
            title="Blockquote"
          />
        </div>

        <div className="flex gap-1 border-r border-border pr-2">
          <ToolbarButton
            icon={Code}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            isActive={editor.isActive('codeBlock')}
            title="Code Block"
          />
        </div>

        <div className="flex gap-1 border-r border-border pr-2">
          <ToolbarButton
            icon={ImageIcon}
            onClick={() => fileInputRef.current?.click()}
            title="Insert Image"
            disabled={uploadingImage}
          />
          <ToolbarButton
            icon={Maximize2}
            onClick={() => {
              const { view } = editor
              const { $anchor } = view.state.selection
              let img: HTMLImageElement | null = null

              view.domAtPos($anchor.pos).node.querySelectorAll?.('img').forEach((element) => {
                img = element as HTMLImageElement
              })

              if (!img && view.dom.querySelector('img')) {
                img = view.dom.querySelector('img') as HTMLImageElement
              }

              if (img) {
                const width = img.getAttribute('width') || String(img.offsetWidth) || '300'
                const height = img.getAttribute('height') || String(img.offsetHeight) || 'auto'
                setResizeImage({
                  src: img.src,
                  width,
                  height,
                  isOpen: true,
                })
              } else {
                toast.error('Please select an image first by clicking on it')
              }
            }}
            title="Resize Image"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
            disabled={uploadingImage}
          />
        </div>

        <div className="flex gap-1">
          <ToolbarButton
            icon={Undo}
            onClick={() => editor.chain().focus().undo().run()}
            title="Undo"
          />
          <ToolbarButton
            icon={Redo}
            onClick={() => editor.chain().focus().redo().run()}
            title="Redo"
          />
        </div>
      </div>

      {/* Editor */}
      <EditorContent
        editor={editor}
        onClick={handleImageClick}
        className="prose prose-sm dark:prose-invert max-w-none p-6 min-h-96 focus:outline-none [&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-lg [&_img]:cursor-pointer [&_img]:hover:opacity-80 [&_img]:transition-opacity"
      />

      {/* Image Resize Dialog */}
      <Dialog open={resizeImage.isOpen} onOpenChange={(isOpen) => {
        if (!isOpen) {
          setResizeImage({ src: '', width: '', height: '', isOpen: false })
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Resize Image</DialogTitle>
            <DialogDescription>
              Set custom width and height for the image. Leave empty for auto.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Image Preview */}
            {resizeImage.src && (
              <div className="flex justify-center">
                <img
                  src={resizeImage.src}
                  alt="preview"
                  style={{
                    width: resizeImage.width ? `${resizeImage.width}${isNaN(Number(resizeImage.width)) ? '' : 'px'}` : 'auto',
                    height: resizeImage.height ? `${resizeImage.height}${isNaN(Number(resizeImage.height)) ? '' : 'px'}` : 'auto',
                    maxWidth: '200px',
                    maxHeight: '200px',
                  }}
                  className="rounded-lg"
                />
              </div>
            )}

            {/* Width Input */}
            <div className="space-y-2">
              <Label htmlFor="img-width">Width (px or %)</Label>
              <Input
                id="img-width"
                placeholder="e.g., 300 or 100%"
                value={resizeImage.width}
                onChange={(e) =>
                  setResizeImage({
                    ...resizeImage,
                    width: e.target.value,
                  })
                }
              />
            </div>

            {/* Height Input */}
            <div className="space-y-2">
              <Label htmlFor="img-height">Height (px or auto)</Label>
              <Input
                id="img-height"
                placeholder="e.g., 200 or auto"
                value={resizeImage.height}
                onChange={(e) =>
                  setResizeImage({
                    ...resizeImage,
                    height: e.target.value,
                  })
                }
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() =>
                setResizeImage({ src: '', width: '', height: '', isOpen: false })
              }
            >
              Cancel
            </Button>
            <Button onClick={applyImageResize}>Apply Resize</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
