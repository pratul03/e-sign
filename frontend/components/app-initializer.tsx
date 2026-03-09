'use client'

import { useAppInit } from '@/lib/hooks'

/**
 * Client-side wrapper for initializing application state
 * This component handles:
 * - Restoring authentication session
 * - Loading theme preferences
 * - Fetching organizations
 */
export function AppInitializer() {
  useAppInit()
  return null
}
