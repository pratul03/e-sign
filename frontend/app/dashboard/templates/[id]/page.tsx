'use client'

import { useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'

export default function TemplateDetailPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  useEffect(() => {
    router.replace(`/dashboard/templates/${id}/edit`)
  }, [id, router])

  return (
    <div className="flex items-center justify-center py-12">
      <div className="animate-spin rounded-full h-8 w-8 border-4 border-primary border-t-transparent" />
    </div>
  )
}
