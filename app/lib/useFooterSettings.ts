'use client'

import { useEffect, useState } from 'react'
import {
  createDefaultFooterSettings,
  parseFooterSettings,
} from './footerSettings'

export function useFooterSettings() {
  const [settings, setSettings] = useState(createDefaultFooterSettings)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    fetch('/api/admin/footer-settings', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Footer settings could not be loaded')
        const settings = parseFooterSettings(await response.json())
        if (!settings) throw new Error('Footer settings are invalid')
        setSettings(settings)
      })
      .catch(() => setLoadFailed(true))
  }, [])

  return { settings, loadFailed }
}
