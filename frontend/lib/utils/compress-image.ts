/**
 * Image compression utility for client-side image compression
 * Uses Canvas API for lossless/lossy compression
 * Reduces file size before uploading to backend
 */

export interface CompressionOptions {
  maxWidth?: number
  maxHeight?: number
  quality?: number // 0-1, default 0.8 (80%)
  format?: 'image/jpeg' | 'image/webp' | 'image/png'
}

export interface CompressionResult {
  originalSize: number
  compressedSize: number
  originalSizeKB: string
  compressedSizeKB: string
  compressionRatio: string
  base64: string
  mimeType: string
}

/**
 * Compress an image file using Canvas API
 * @param file - The image file to compress
 * @param options - Compression options
 * @returns Promise with compression result including base64 and metrics
 */
export async function compressImage(
  file: File,
  options: CompressionOptions = {}
): Promise<CompressionResult> {
  const {
    maxWidth = 1200,
    maxHeight = 1200,
    quality = 0.8,
    format = 'image/webp',
  } = options

  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (event) => {
      try {
        const img = new Image()

        img.onload = () => {
          // Calculate new dimensions maintaining aspect ratio
          let width = img.width
          let height = img.height

          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width)
              width = maxWidth
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height)
              height = maxHeight
            }
          }

          // Create canvas and compress
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height

          const ctx = canvas.getContext('2d')
          if (!ctx) {
            reject(new Error('Failed to get canvas context'))
            return
          }

          // Draw image on canvas
          ctx.drawImage(img, 0, 0, width, height)

          // Convert to blob with compression
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Failed to compress image'))
                return
              }

              // Convert to base64
              const compressedReader = new FileReader()
              compressedReader.onload = () => {
                const base64 = compressedReader.result as string

                const result: CompressionResult = {
                  originalSize: file.size,
                  compressedSize: blob.size,
                  originalSizeKB: formatBytes(file.size),
                  compressedSizeKB: formatBytes(blob.size),
                  compressionRatio: `${((blob.size / file.size) * 100).toFixed(1)}%`,
                  base64,
                  mimeType: format,
                }

                resolve(result)
              }
              compressedReader.onerror = () => {
                reject(new Error('Failed to read compressed image'))
              }
              compressedReader.readAsDataURL(blob)
            },
            format,
            quality
          )
        }

        img.onerror = () => {
          reject(new Error('Failed to load image'))
        }

        img.src = event.target?.result as string
      } catch (error) {
        reject(error)
      }
    }

    reader.onerror = () => {
      reject(new Error('Failed to read file'))
    }

    reader.readAsDataURL(file)
  })
}

/**
 * Format bytes to human-readable format
 * @param bytes - Number of bytes
 * @returns Formatted string (e.g., "2.5 MB")
 */
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'

  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * Validate image file before compression
 * @param file - The file to validate
 * @param maxSizeMB - Maximum file size in MB (before compression)
 * @returns Error message if invalid, null if valid
 */
export function validateImageFile(file: File, maxSizeMB: number = 10): string | null {
  if (!file.type.startsWith('image/')) {
    return 'Please upload an image file (JPG, PNG, GIF, WebP, etc.)'
  }

  const maxSizeInBytes = maxSizeMB * 1024 * 1024
  if (file.size > maxSizeInBytes) {
    return `File size must be less than ${maxSizeMB}MB before compression`
  }

  return null
}
