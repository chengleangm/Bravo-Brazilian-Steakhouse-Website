'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import {
  AdminLayout,
  btnPrimary,
  btnSecondary,
  Field,
  input,
  SectionCard,
} from '../components/AdminLayout'
import { fetchAdminJson, saveAdminJson } from '../components/adminStorage'
import {
  parseBusinessInformation,
  type BusinessInformation,
  type BusinessOpeningHours,
  type BusinessSocialLink,
} from '../../lib/businessInformation'

const API_URL = '/api/admin/contact-information'

type LogoField = 'headerLogoUrl' | 'footerLogoUrl'

export default function ContactInformationPage() {
  const [information, setInformation] = useState<BusinessInformation | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState<LogoField | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAdminJson<BusinessInformation>(API_URL)
      .then((loaded) => {
        const parsed = parseBusinessInformation(loaded)
        if (!parsed) throw new Error('Stored business information is invalid.')
        setInformation(parsed)
      })
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : 'Business information could not be loaded.')
      })
      .finally(() => setLoading(false))
  }, [])

  function update<K extends keyof BusinessInformation>(key: K, value: BusinessInformation[K]) {
    setInformation((current) => (current ? { ...current, [key]: value } : current))
    setMessage('')
  }

  function updatePhone(index: number, phoneNumber: string) {
    if (!information) return
    const phoneNumbers = [...information.phoneNumbers]
    phoneNumbers[index] = phoneNumber
    update('phoneNumbers', phoneNumbers)
  }

  function updateHours(index: number, key: keyof BusinessOpeningHours, value: string) {
    if (!information) return
    update(
      'openingHours',
      information.openingHours.map((hours, hoursIndex) =>
        hoursIndex === index ? { ...hours, [key]: value } : hours,
      ),
    )
  }

  function updateSocial(index: number, key: keyof BusinessSocialLink, value: string) {
    if (!information) return
    update(
      'socialLinks',
      information.socialLinks.map((link, linkIndex) =>
        linkIndex === index ? { ...link, [key]: value } : link,
      ),
    )
  }

  async function save(nextInformation = information) {
    if (!nextInformation || saving) return
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const response = await saveAdminJson(API_URL, {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextInformation),
      })
      const result: { ok?: boolean; data?: unknown; error?: string } =
        await response.json().catch(() => ({}))
      const persisted = parseBusinessInformation(result.data)
      if (!response.ok || result.ok !== true || !persisted) {
        throw new Error(result.error ?? 'Business information could not be confirmed in persistent storage.')
      }
      setInformation(persisted)
      setMessage('Business information saved and confirmed in persistent storage.')
      return true
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Business information could not be saved.')
      return false
    } finally {
      setSaving(false)
    }
  }

  async function uploadLogo(field: LogoField, file: File | undefined) {
    if (!file || !information || saving || uploadingLogo) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(file.type)) {
      setError('Choose a JPG, PNG, WebP, GIF, or AVIF image for the logo.')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('The logo image must be 8 MB or smaller.')
      return
    }

    setUploadingLogo(field)
    setError('')
    setMessage('')
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', 'brand')
      const response = await fetch('/api/admin/upload', { method: 'POST', body: formData })
      const result: { url?: unknown; error?: string } = await response.json()
      if (!response.ok || typeof result.url !== 'string') {
        throw new Error(result.error ?? 'Logo upload failed.')
      }

      const nextInformation = { ...information, [field]: result.url }
      setInformation(nextInformation)
      const saved = await save(nextInformation)
      if (saved) setMessage('Logo uploaded and published in persistent storage.')
      else setError((current) => `${current} The uploaded media remains stored but is not yet referenced by the saved settings.`)
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Logo upload failed.')
    } finally {
      setUploadingLogo(null)
    }
  }

  return (
    <AdminLayout
      title="Business Information"
      subtitle="Manage shared restaurant details used across the public website."
    >
      <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
        {loading && (
          <p role="status" className="text-sm text-[#C7B8A8]">
            Loading existing business information before enabling edits…
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-lg border border-red-500/30 bg-red-950/25 px-3 py-2 text-sm text-red-200">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="rounded-lg border border-green-500/30 bg-green-950/20 px-3 py-2 text-sm text-green-200">
            {message}
          </p>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
          className="space-y-4"
        >
          <fieldset disabled={!information || loading || saving || uploadingLogo !== null} className="contents">
            <SectionCard title="Restaurant and branding">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Restaurant name">
                  <input className={input} value={information?.restaurantName ?? ''} onChange={(event) => update('restaurantName', event.target.value)} />
                </Field>
                <Field label="Short description">
                  <input className={input} value={information?.description ?? ''} onChange={(event) => update('description', event.target.value)} />
                </Field>
              </div>
              {(['headerLogoUrl', 'footerLogoUrl'] as const).map((field) => (
                <div key={field} className="grid gap-3 rounded-lg border border-[#D4A373]/12 p-3 sm:grid-cols-[1fr_180px] sm:items-center">
                  <div className="space-y-3">
                    <Field label={field === 'headerLogoUrl' ? 'Header logo URL' : 'Footer logo URL'}>
                      <input className={input} value={information?.[field] ?? ''} onChange={(event) => update(field, event.target.value)} />
                    </Field>
                    <label className="block space-y-1.5">
                      <span className="block text-xs font-black uppercase tracking-wider text-[#C7B8A8]">
                        Upload {field === 'headerLogoUrl' ? 'header' : 'footer'} logo
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                        disabled={!information || saving || uploadingLogo !== null}
                        onChange={(event) => {
                          void uploadLogo(field, event.currentTarget.files?.[0])
                          event.currentTarget.value = ''
                        }}
                        className={`${input} file:mr-3 file:rounded file:border-0 file:bg-[#fd850b] file:px-3 file:py-1 file:text-xs file:font-bold file:text-black`}
                      />
                    </label>
                    <button
                      type="button"
                      className="text-xs font-bold text-[#fd850b] hover:underline"
                      onClick={() => update(field, '/logo.png')}
                    >
                      Use built-in logo
                    </button>
                  </div>
                  <div className="flex min-h-24 items-center justify-center rounded bg-black/30 p-3">
                    {information?.[field] && (
                      <Image src={information[field]} alt={`${field === 'headerLogoUrl' ? 'Header' : 'Footer'} logo preview`} width={240} height={166} unoptimized className="max-h-20 max-w-full object-contain" />
                    )}
                  </div>
                </div>
              ))}
              {uploadingLogo && <p role="status" className="text-xs text-[#C7B8A8]">Uploading and saving logo…</p>}
            </SectionCard>

            <SectionCard title="Contact and location">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Restaurant address or area">
                  <input className={input} value={information?.addressLabel ?? ''} onChange={(event) => update('addressLabel', event.target.value)} />
                </Field>
                <Field label="Neighborhood">
                  <input className={input} value={information?.neighborhood ?? ''} onChange={(event) => update('neighborhood', event.target.value)} />
                </Field>
                <Field label="Address link">
                  <input className={input} value={information?.addressHref ?? ''} onChange={(event) => update('addressHref', event.target.value)} />
                </Field>
                <Field label="Google Maps link">
                  <input className={input} value={information?.googleMapsUrl ?? ''} onChange={(event) => update('googleMapsUrl', event.target.value)} />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Google Maps embed URL">
                    <input className={input} value={information?.googleMapsEmbedUrl ?? ''} onChange={(event) => update('googleMapsEmbedUrl', event.target.value)} />
                  </Field>
                </div>
                <Field label="Email address">
                  <input type="email" className={input} value={information?.emailAddress ?? ''} onChange={(event) => update('emailAddress', event.target.value)} />
                </Field>
                <Field label="WhatsApp label">
                  <input className={input} value={information?.whatsappLabel ?? ''} onChange={(event) => update('whatsappLabel', event.target.value)} />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="WhatsApp link">
                    <input className={input} value={information?.whatsappHref ?? ''} onChange={(event) => update('whatsappHref', event.target.value)} />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="Reservation WhatsApp link">
                    <input className={input} value={information?.reservationWhatsappHref ?? ''} onChange={(event) => update('reservationWhatsappHref', event.target.value)} />
                  </Field>
                </div>
              </div>
              <div className="space-y-3">
                <p className="text-xs font-black uppercase tracking-wider text-[#C7B8A8]">Phone numbers</p>
                {information?.phoneNumbers.map((phoneNumber, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      type="tel"
                      className={input}
                      value={phoneNumber}
                      onChange={(event) => updatePhone(index, event.target.value)}
                      aria-label={`Phone number ${index + 1}`}
                    />
                    <button
                      type="button"
                      className="rounded-lg border border-red-500/30 px-3 text-xs text-red-200"
                      onClick={() => update('phoneNumbers', information.phoneNumbers.filter((_, phoneIndex) => phoneIndex !== index))}
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <button type="button" className="text-xs font-bold text-[#fd850b] hover:underline" onClick={() => update('phoneNumbers', [...(information?.phoneNumbers ?? []), ''])}>
                  Add phone number
                </button>
              </div>
            </SectionCard>

            <SectionCard title="Social media links">
              {information?.socialLinks.map((link, index) => (
                <div key={`${link.label}-${index}`} className="grid gap-3 rounded-lg border border-[#D4A373]/12 p-3 sm:grid-cols-2">
                  <Field label="Platform label">
                    <input className={input} value={link.label} onChange={(event) => updateSocial(index, 'label', event.target.value)} />
                  </Field>
                  <Field label="Display name">
                    <input className={input} value={link.value} onChange={(event) => updateSocial(index, 'value', event.target.value)} />
                  </Field>
                  <Field label="Profile URL">
                    <input className={input} value={link.href} onChange={(event) => updateSocial(index, 'href', event.target.value)} />
                  </Field>
                  <Field label="Font Awesome icon class">
                    <input className={input} value={link.icon} onChange={(event) => updateSocial(index, 'icon', event.target.value)} />
                  </Field>
                  <button type="button" className="justify-self-start text-xs font-bold text-red-300 hover:underline sm:col-span-2" onClick={() => update('socialLinks', information.socialLinks.filter((_, linkIndex) => linkIndex !== index))}>
                    Remove link
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="text-xs font-bold text-[#fd850b] hover:underline"
                onClick={() => update('socialLinks', [...(information?.socialLinks ?? []), { label: '', value: '', href: 'https://', icon: 'fa-brands fa-facebook-f' }])}
              >
                Add social link
              </button>
            </SectionCard>

            <SectionCard title="Opening hours">
              {information?.openingHours.map((hours, index) => (
                <div key={index} className="grid gap-3 rounded-lg border border-[#D4A373]/12 p-3 sm:grid-cols-2">
                  <Field label="Days">
                    <input className={input} value={hours.day} onChange={(event) => updateHours(index, 'day', event.target.value)} />
                  </Field>
                  <Field label="Hours">
                    <textarea rows={2} className={input} value={hours.time} onChange={(event) => updateHours(index, 'time', event.target.value)} />
                  </Field>
                  <Field label="Short note">
                    <input className={input} value={hours.note} onChange={(event) => updateHours(index, 'note', event.target.value)} />
                  </Field>
                  <button type="button" className="self-end justify-self-start text-xs font-bold text-red-300 hover:underline" onClick={() => update('openingHours', information.openingHours.filter((_, hoursIndex) => hoursIndex !== index))}>
                    Remove hours
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="text-xs font-bold text-[#fd850b] hover:underline"
                onClick={() => update('openingHours', [...(information?.openingHours ?? []), { day: '', time: '', note: '', icon: 'fa-calendar-day' }])}
              >
                Add opening hours
              </button>
            </SectionCard>
          </fieldset>

          <div className="flex flex-wrap gap-3">
            <button type="submit" className={btnPrimary} disabled={!information || loading || saving || uploadingLogo !== null}>
              {saving ? 'Saving…' : 'Save Business Information'}
            </button>
            <a href="/contact" target="_blank" rel="noreferrer" className={btnSecondary}>Preview contact page</a>
          </div>
        </form>
      </div>
    </AdminLayout>
  )
}
