'use client'

import { useEffect, useState } from 'react'
import { AdminLayout, btnPrimary } from '../components/AdminLayout'
import { fetchAdminJson, saveAdminJson } from '../components/adminStorage'
import {
  parseFooterSettings,
  type FooterSettings,
} from '../../lib/footerSettings'

const input =
  'w-full rounded-lg border border-[#D4A373]/25 bg-[#0d0905] px-3 py-2 text-sm text-[#FFF7ED] placeholder-[#C7B8A8]/40 transition-colors focus:border-[#fd850b] focus:outline-none focus:ring-1 focus:ring-[#fd850b]/20'

function Field({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  placeholder?: string
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-black uppercase tracking-wider text-[#C7B8A8]/80">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={input}
      />
    </label>
  )
}

function Group({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border border-[#D4A373]/15 bg-[#130c08] p-4 sm:p-6">
      <h2 className="mb-4 text-sm font-black uppercase tracking-wider text-[#fd850b]">
        {title}
      </h2>
      <div className="grid gap-4">{children}</div>
    </section>
  )
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<FooterSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAdminJson<FooterSettings>('/api/admin/footer-settings')
      .then((loadedSettings) => {
        const validated = parseFooterSettings(loadedSettings)
        if (!validated) throw new Error('Saved footer settings are invalid.')
        setSettings(validated)
      })
      .catch(() => setError('Could not load footer settings safely. No changes were made.'))
      .finally(() => setLoading(false))
  }, [])

  function update<K extends keyof FooterSettings>(key: K, value: FooterSettings[K]) {
    setSettings((current) => (current ? { ...current, [key]: value } : current))
    setMessage('')
  }

  function updateSectionTitle(
    key: keyof FooterSettings['sectionTitles'],
    value: string,
  ) {
    setSettings((current) =>
      current
        ? { ...current, sectionTitles: { ...current.sectionTitles, [key]: value } }
        : current,
    )
    setMessage('')
  }

  async function uploadLogo(file: File | undefined) {
    if (!file || !settings) return
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file for the footer logo.')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('The logo image must be 8 MB or smaller.')
      return
    }

    setUploadingLogo(true)
    setError('')
    setMessage('')
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', 'footer')
      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      })
      const result: { url?: unknown; error?: string } = await response.json()
      if (!response.ok || typeof result.url !== 'string') {
        throw new Error(result.error ?? 'Footer logo upload failed.')
      }
      update('logoUrl', result.url)
      setMessage('Logo uploaded. Click Save Changes to publish it in the footer.')
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : 'Footer logo upload failed.',
      )
    } finally {
      setUploadingLogo(false)
    }
  }

  async function saveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!settings || loading || saving || uploadingLogo) return

    setSaving(true)
    setError('')
    setMessage('')
    try {
      const response = await saveAdminJson('/api/admin/footer-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
      const result: { ok?: boolean; settings?: unknown; error?: string } =
        await response.json().catch(() => ({}))
      const persisted = parseFooterSettings(result.settings)
      if (!response.ok || result.ok !== true || !persisted) {
        throw new Error(result.error ?? 'Footer settings could not be confirmed in storage.')
      }

      setSettings(persisted)
      setMessage('Footer settings saved and confirmed in persistent storage.')
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Footer settings could not be saved.',
      )
    } finally {
      setSaving(false)
    }
  }

  function updatePhone(index: number, value: string) {
    if (!settings) return
    const phoneNumbers = [...settings.phoneNumbers]
    phoneNumbers[index] = value
    update('phoneNumbers', phoneNumbers)
  }

  function updateHour(index: number, key: 'day' | 'time', value: string) {
    if (!settings) return
    const openingHours = settings.openingHours.map((hour, hourIndex) =>
      hourIndex === index ? { ...hour, [key]: value } : hour,
    )
    update('openingHours', openingHours)
  }

  function updateSocial(index: number, key: 'label' | 'href', value: string) {
    if (!settings) return
    const socialLinks = settings.socialLinks.map((social, socialIndex) =>
      socialIndex === index ? { ...social, [key]: value } : social,
    )
    update('socialLinks', socialLinks)
  }

  function updateNavigation(index: number, key: 'label' | 'href', value: string) {
    if (!settings) return
    const navigationLinks = settings.navigationLinks.map((link, linkIndex) =>
      linkIndex === index ? { ...link, [key]: value } : link,
    )
    update('navigationLinks', navigationLinks)
  }

  function moveNavigation(index: number, direction: -1 | 1) {
    if (!settings) return
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= settings.navigationLinks.length) return
    const navigationLinks = [...settings.navigationLinks]
    ;[navigationLinks[index], navigationLinks[nextIndex]] = [
      navigationLinks[nextIndex],
      navigationLinks[index],
    ]
    update('navigationLinks', navigationLinks)
  }

  return (
    <AdminLayout
      title="Footer Management"
      subtitle="Manage the content shown in the existing website footer."
    >
      <div className="mx-auto max-w-4xl p-4 sm:p-6">
        {loading && (
          <p role="status" className="mb-4 text-sm text-[#C7B8A8]">
            Loading existing footer settings before enabling edits…
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-red-500/30 bg-red-950/25 px-3 py-2 text-sm text-red-200"
          >
            {error}
          </p>
        )}
        {message && (
          <p
            role="status"
            className="mb-4 rounded-lg border border-green-500/30 bg-green-950/20 px-3 py-2 text-sm text-green-200"
          >
            {message}
          </p>
        )}

        <form onSubmit={saveSettings} className="space-y-4">
          <fieldset
            disabled={!settings || loading || saving || uploadingLogo}
            className="contents"
          >
          <Group title="Restaurant Information">
            <Field
              label="Restaurant name"
              value={settings?.restaurantName ?? ''}
              onChange={(value) => update('restaurantName', value)}
            />
            <label className="block space-y-1.5">
              <span className="block text-xs font-black uppercase tracking-wider text-[#C7B8A8]/80">
                Footer description
              </span>
              <textarea
                value={settings?.description ?? ''}
                onChange={(event) => update('description', event.target.value)}
                rows={3}
                className={input}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Logo image URL"
                value={settings?.logoUrl ?? ''}
                onChange={(value) => update('logoUrl', value)}
              />
              <label className="block space-y-1.5">
                <span className="block text-xs font-black uppercase tracking-wider text-[#C7B8A8]/80">
                  Upload replacement logo
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={!settings || uploadingLogo}
                  onChange={(event) => {
                    void uploadLogo(event.target.files?.[0])
                    event.currentTarget.value = ''
                  }}
                  className={`${input} file:mr-3 file:rounded file:border-0 file:bg-[#fd850b] file:px-3 file:py-1 file:text-xs file:font-bold file:text-black`}
                />
              </label>
            </div>
            {uploadingLogo && (
              <p role="status" className="text-xs text-[#C7B8A8]">
                Uploading logo…
              </p>
            )}
          </Group>

          <Group title="Contact Information">
            <div className="space-y-3">
              <p className="text-xs font-black uppercase tracking-wider text-[#C7B8A8]/80">
                Footer phone numbers
              </p>
              {settings?.phoneNumbers.map((phoneNumber, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(event) => updatePhone(index, event.target.value)}
                    className={input}
                    aria-label={`Footer phone number ${index + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      update(
                        'phoneNumbers',
                        settings.phoneNumbers.filter((_, phoneIndex) => phoneIndex !== index),
                      )
                    }
                    className="shrink-0 rounded-lg border border-red-500/30 px-3 text-xs text-red-200"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => update('phoneNumbers', [...(settings?.phoneNumbers ?? []), ''])}
                className="text-xs font-bold text-[#fd850b] hover:underline"
              >
                Add phone number
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Email address (optional)"
                type="email"
                value={settings?.emailAddress ?? ''}
                onChange={(value) => update('emailAddress', value)}
              />
              <Field
                label="Address"
                value={settings?.addressLabel ?? ''}
                onChange={(value) => update('addressLabel', value)}
              />
              <Field
                label="Address link"
                value={settings?.addressHref ?? ''}
                placeholder="/contact or https://…"
                onChange={(value) => update('addressHref', value)}
              />
              <Field
                label="WhatsApp footer link label"
                value={settings?.whatsappLabel ?? ''}
                onChange={(value) => update('whatsappLabel', value)}
              />
              <Field
                label="WhatsApp footer destination"
                value={settings?.whatsappHref ?? ''}
                placeholder="https://wa.me/…"
                onChange={(value) => update('whatsappHref', value)}
              />
              <Field
                label="Telegram link label"
                value={settings?.telegramLabel ?? ''}
                onChange={(value) => update('telegramLabel', value)}
              />
              <Field
                label="Telegram destination"
                value={settings?.telegramHref ?? ''}
                placeholder="https://t.me/…"
                onChange={(value) => update('telegramHref', value)}
              />
            </div>
          </Group>

          <Group title="Opening Hours">
            {settings?.openingHours.map((hour, index) => (
              <div key={index} className="grid gap-3 sm:grid-cols-[1fr_2fr_auto]">
                <Field
                  label="Days"
                  value={hour.day}
                  onChange={(value) => updateHour(index, 'day', value)}
                />
                <label className="block space-y-1.5">
                  <span className="block text-xs font-black uppercase tracking-wider text-[#C7B8A8]/80">
                    Hours
                  </span>
                  <textarea
                    rows={2}
                    value={hour.time}
                    onChange={(event) => updateHour(index, 'time', event.target.value)}
                    className={input}
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    update(
                      'openingHours',
                      settings.openingHours.filter((_, hourIndex) => hourIndex !== index),
                    )
                  }
                  className="self-end rounded-lg border border-red-500/30 px-3 py-2 text-xs text-red-200"
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                update('openingHours', [...(settings?.openingHours ?? []), { day: '', time: '' }])
              }
              className="text-xs font-bold text-[#fd850b] hover:underline"
            >
              Add opening hours
            </button>
          </Group>

          <Group title="Social Media">
            {settings?.socialLinks.map((social, index) => (
              <div key={index} className="grid gap-3 sm:grid-cols-2">
                <Field
                  label={`${social.label} label`}
                  value={social.label}
                  onChange={(value) => updateSocial(index, 'label', value)}
                />
                <Field
                  label={`${social.label} URL`}
                  value={social.href}
                  placeholder="https://…"
                  onChange={(value) => updateSocial(index, 'href', value)}
                />
              </div>
            ))}
            <p className="text-xs text-[#C7B8A8]">
              Existing social icons are preserved. The WhatsApp and Telegram contact links are
              managed separately above; reservation WhatsApp links do not use these settings.
            </p>
          </Group>

          <Group title="Footer Navigation">
            {settings?.navigationLinks.map((link, index) => (
              <div key={index} className="grid gap-3 sm:grid-cols-[1fr_2fr_auto_auto_auto]">
                <Field
                  label="Link label"
                  value={link.label}
                  onChange={(value) => updateNavigation(index, 'label', value)}
                />
                <Field
                  label="Destination"
                  value={link.href}
                  placeholder="/menu or https://…"
                  onChange={(value) => updateNavigation(index, 'href', value)}
                />
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moveNavigation(index, -1)}
                  className="self-end rounded-lg border border-[#D4A373]/25 px-3 py-2 text-xs text-[#FFF7ED] disabled:opacity-40"
                  aria-label={`Move ${link.label} up`}
                >
                  Up
                </button>
                <button
                  type="button"
                  disabled={index === settings.navigationLinks.length - 1}
                  onClick={() => moveNavigation(index, 1)}
                  className="self-end rounded-lg border border-[#D4A373]/25 px-3 py-2 text-xs text-[#FFF7ED] disabled:opacity-40"
                  aria-label={`Move ${link.label} down`}
                >
                  Down
                </button>
                <button
                  type="button"
                  onClick={() =>
                    update(
                      'navigationLinks',
                      settings.navigationLinks.filter((_, linkIndex) => linkIndex !== index),
                    )
                  }
                  className="self-end rounded-lg border border-red-500/30 px-3 py-2 text-xs text-red-200"
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                update('navigationLinks', [
                  ...(settings?.navigationLinks ?? []),
                  { label: '', href: '/' },
                ])
              }
              className="text-xs font-bold text-[#fd850b] hover:underline"
            >
              Add navigation link
            </button>
          </Group>

          <Group title="Section Titles and Footer Text">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Contact section title"
                value={settings?.sectionTitles.contact ?? ''}
                onChange={(value) => updateSectionTitle('contact', value)}
              />
              <Field
                label="Social section title"
                value={settings?.sectionTitles.social ?? ''}
                onChange={(value) => updateSectionTitle('social', value)}
              />
              <Field
                label="Hours section title"
                value={settings?.sectionTitles.hours ?? ''}
                onChange={(value) => updateSectionTitle('hours', value)}
              />
              <Field
                label="Navigation section title"
                value={settings?.sectionTitles.navigation ?? ''}
                onChange={(value) => updateSectionTitle('navigation', value)}
              />
              <Field
                label="Copyright text"
                value={settings?.copyrightText ?? ''}
                onChange={(value) => update('copyrightText', value)}
              />
              <Field
                label="Copyright year override (optional)"
                value={settings?.copyrightYearOverride ?? ''}
                placeholder={`Automatic: ${new Date().getFullYear()}`}
                onChange={(value) => update('copyrightYearOverride', value)}
              />
              <Field
                label="Reservation link label"
                value={settings?.reserveLabel ?? ''}
                onChange={(value) => update('reserveLabel', value)}
              />
              <Field
                label="Reservation link destination"
                value={settings?.reserveHref ?? ''}
                placeholder="/contact#reservation"
                onChange={(value) => update('reserveHref', value)}
              />
              <Field
                label="Call link label"
                value={settings?.callLabel ?? ''}
                onChange={(value) => update('callLabel', value)}
              />
            </div>
          </Group>
          </fieldset>

          <button
            type="submit"
            disabled={!settings || loading || saving || uploadingLogo}
            className={btnPrimary}
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </form>
      </div>
    </AdminLayout>
  )
}
