'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import {
  createDefaultBusinessInformation,
  parseBusinessInformation,
  type BusinessInformation,
} from './businessInformation'

type BusinessInformationState = {
  information: BusinessInformation
  loadFailed: boolean
}

const BusinessInformationContext = createContext<BusinessInformationState | null>(null)

export function BusinessInformationProvider({ children }: { children: React.ReactNode }) {
  const [information, setInformation] = useState(createDefaultBusinessInformation)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/admin/contact-information', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Business information could not be loaded (${response.status})`)
        const parsed = parseBusinessInformation(await response.json())
        if (!parsed) throw new Error('Business information response is invalid')
        setInformation(parsed)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.error(
          '[business information] Public settings could not be loaded:',
          error instanceof Error ? error.message : 'UnknownError',
        )
        setLoadFailed(true)
      })
    return () => controller.abort()
  }, [])

  return (
    <BusinessInformationContext.Provider value={{ information, loadFailed }}>
      {children}
    </BusinessInformationContext.Provider>
  )
}

export function useBusinessInformation() {
  const context = useContext(BusinessInformationContext)
  if (!context) throw new Error('useBusinessInformation must be used inside BusinessInformationProvider')
  return context
}
