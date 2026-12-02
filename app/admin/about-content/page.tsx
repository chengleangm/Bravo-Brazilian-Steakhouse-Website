'use client'

import { useEffect, useState } from 'react'
import {
  AdminLayout,
  btnPrimary,
  Field,
  input,
  SectionCard,
} from '../components/AdminLayout'
import { fetchAdminJson, saveAdminJson } from '../components/adminStorage'
import {
  parseAboutContent,
  type AboutCard,
  type AboutContent,
} from '../../lib/aboutContent'

const API_URL = '/api/admin/about-content'

type ParagraphKey = 'storyParagraphs' | 'churrascariaParagraphs' | 'teamParagraphs'
type CardKey = 'values' | 'reasons'

export default function AboutContentPage() {
  const [content, setContent] = useState<AboutContent | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAdminJson<AboutContent>(API_URL)
      .then((loaded) => {
        const parsed = parseAboutContent(loaded)
        if (!parsed) throw new Error('Stored About content is invalid.')
        setContent(parsed)
      })
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : 'About content could not be loaded.')
      })
      .finally(() => setLoading(false))
  }, [])

  function update<K extends keyof AboutContent>(key: K, value: AboutContent[K]) {
    setContent((current) => (current ? { ...current, [key]: value } : current))
    setMessage('')
  }

  function updateParagraph(key: ParagraphKey, index: number, value: string) {
    if (!content) return
    update(
      key,
      content[key].map((paragraph, paragraphIndex) =>
        paragraphIndex === index ? value : paragraph,
      ),
    )
  }

  function updateCard(key: CardKey, index: number, field: keyof AboutCard, value: string) {
    if (!content) return
    update(
      key,
      content[key].map((card, cardIndex) =>
        cardIndex === index ? { ...card, [field]: value } : card,
      ),
    )
  }

  async function saveContent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!content || loading || saving) return

    setSaving(true)
    setError('')
    setMessage('')
    try {
      const response = await saveAdminJson(API_URL, {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(content),
      })
      const result: { ok?: boolean; content?: unknown; error?: string } =
        await response.json().catch(() => ({}))
      const persisted = parseAboutContent(result.content)
      if (!response.ok || result.ok !== true || !persisted) {
        throw new Error(result.error ?? 'About content could not be confirmed in persistent storage.')
      }

      setContent(persisted)
      setMessage('About page content saved and confirmed in persistent storage.')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'About content could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminLayout
      title="About Us Content"
      subtitle="Edit the public About page story, values, team introduction, and calls to action."
    >
      <div className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
        {loading && (
          <p role="status" className="text-sm text-[#C7B8A8]">
            Loading existing About content before enabling edits…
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

        <form onSubmit={saveContent} className="space-y-4">
          <fieldset disabled={!content || loading || saving} className="contents">
            <SectionCard title="About page hero">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Location and establishment line">
                  <input className={input} value={content?.heroLocation ?? ''} onChange={(event) => update('heroLocation', event.target.value)} />
                </Field>
                <Field label="Hero title">
                  <input className={input} value={content?.heroTitle ?? ''} onChange={(event) => update('heroTitle', event.target.value)} />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Hero subtitle">
                    <input className={input} value={content?.heroSubtitle ?? ''} onChange={(event) => update('heroSubtitle', event.target.value)} />
                  </Field>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Our story">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Section label">
                  <input className={input} value={content?.storyEyebrow ?? ''} onChange={(event) => update('storyEyebrow', event.target.value)} />
                </Field>
                <Field label="Section title">
                  <input className={input} value={content?.storyTitle ?? ''} onChange={(event) => update('storyTitle', event.target.value)} />
                </Field>
              </div>
              {content?.storyParagraphs.map((paragraph, index) => (
                <Field key={index} label={`Story paragraph ${index + 1}`}>
                  <textarea rows={3} className={input} value={paragraph} onChange={(event) => updateParagraph('storyParagraphs', index, event.target.value)} />
                </Field>
              ))}
              <button type="button" className="text-xs font-bold text-[#fd850b] hover:underline" onClick={() => update('storyParagraphs', [...(content?.storyParagraphs ?? []), ''])}>
                Add story paragraph
              </button>
            </SectionCard>

            <SectionCard title="What is churrascaria?">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Section label">
                  <input className={input} value={content?.churrascariaEyebrow ?? ''} onChange={(event) => update('churrascariaEyebrow', event.target.value)} />
                </Field>
                <Field label="Section title">
                  <input className={input} value={content?.churrascariaTitle ?? ''} onChange={(event) => update('churrascariaTitle', event.target.value)} />
                </Field>
              </div>
              {content?.churrascariaParagraphs.map((paragraph, index) => (
                <Field key={index} label={`Churrascaria paragraph ${index + 1}`}>
                  <textarea rows={3} className={input} value={paragraph} onChange={(event) => updateParagraph('churrascariaParagraphs', index, event.target.value)} />
                </Field>
              ))}
              <button type="button" className="text-xs font-bold text-[#fd850b] hover:underline" onClick={() => update('churrascariaParagraphs', [...(content?.churrascariaParagraphs ?? []), ''])}>
                Add paragraph
              </button>
            </SectionCard>

            <SectionCard title="Mission and values">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Section label">
                  <input className={input} value={content?.valuesEyebrow ?? ''} onChange={(event) => update('valuesEyebrow', event.target.value)} />
                </Field>
                <Field label="Section title">
                  <input className={input} value={content?.valuesTitle ?? ''} onChange={(event) => update('valuesTitle', event.target.value)} />
                </Field>
              </div>
              {content?.values.map((card, index) => (
                <CardEditor key={`value-${index}`} card={card} index={index} canRemove={content.values.length > 1} onChange={(field, value) => updateCard('values', index, field, value)} onRemove={() => update('values', content.values.filter((_, cardIndex) => cardIndex !== index))} />
              ))}
              <button type="button" className="text-xs font-bold text-[#fd850b] hover:underline" onClick={() => update('values', [...(content?.values ?? []), { icon: 'fa-circle-check', title: '', body: '' }])}>
                Add value
              </button>
            </SectionCard>

            <SectionCard title="Why choose Bravo">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Section label">
                  <input className={input} value={content?.whyUsEyebrow ?? ''} onChange={(event) => update('whyUsEyebrow', event.target.value)} />
                </Field>
                <Field label="Section title">
                  <input className={input} value={content?.whyUsTitle ?? ''} onChange={(event) => update('whyUsTitle', event.target.value)} />
                </Field>
              </div>
              {content?.reasons.map((card, index) => (
                <CardEditor key={`reason-${index}`} card={card} index={index} canRemove={content.reasons.length > 1} onChange={(field, value) => updateCard('reasons', index, field, value)} onRemove={() => update('reasons', content.reasons.filter((_, cardIndex) => cardIndex !== index))} />
              ))}
              <button type="button" className="text-xs font-bold text-[#fd850b] hover:underline" onClick={() => update('reasons', [...(content?.reasons ?? []), { icon: 'fa-circle-check', title: '', body: '' }])}>
                Add reason
              </button>
            </SectionCard>

            <SectionCard title="Meet the team">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Section label">
                  <input className={input} value={content?.teamEyebrow ?? ''} onChange={(event) => update('teamEyebrow', event.target.value)} />
                </Field>
                <Field label="Section title">
                  <input className={input} value={content?.teamTitle ?? ''} onChange={(event) => update('teamTitle', event.target.value)} />
                </Field>
              </div>
              {content?.teamParagraphs.map((paragraph, index) => (
                <Field key={index} label={`Team introduction paragraph ${index + 1}`}>
                  <textarea rows={3} className={input} value={paragraph} onChange={(event) => updateParagraph('teamParagraphs', index, event.target.value)} />
                </Field>
              ))}
              <button type="button" className="text-xs font-bold text-[#fd850b] hover:underline" onClick={() => update('teamParagraphs', [...(content?.teamParagraphs ?? []), ''])}>
                Add paragraph
              </button>
              <p className="text-xs leading-5 text-[#C7B8A8]">
                The team member profile and photos remain managed in Menu and Photos.
              </p>
            </SectionCard>

            <SectionCard title="About page call to action">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Section label">
                  <input className={input} value={content?.ctaEyebrow ?? ''} onChange={(event) => update('ctaEyebrow', event.target.value)} />
                </Field>
                <Field label="Section title">
                  <input className={input} value={content?.ctaTitle ?? ''} onChange={(event) => update('ctaTitle', event.target.value)} />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Description">
                    <textarea rows={3} className={input} value={content?.ctaBody ?? ''} onChange={(event) => update('ctaBody', event.target.value)} />
                  </Field>
                </div>
                <Field label="Primary button label">
                  <input className={input} value={content?.ctaPrimaryLabel ?? ''} onChange={(event) => update('ctaPrimaryLabel', event.target.value)} />
                </Field>
                <Field label="Secondary button label">
                  <input className={input} value={content?.ctaSecondaryLabel ?? ''} onChange={(event) => update('ctaSecondaryLabel', event.target.value)} />
                </Field>
              </div>
              {content?.ctaHighlights.map((highlight, index) => (
                <div key={index} className="flex gap-2">
                  <input className={input} aria-label={`Call to action highlight ${index + 1}`} value={highlight} onChange={(event) => update('ctaHighlights', content.ctaHighlights.map((item, itemIndex) => itemIndex === index ? event.target.value : item))} />
                  <button type="button" className="rounded-lg border border-red-500/30 px-3 text-xs text-red-200 disabled:opacity-40" disabled={content.ctaHighlights.length === 1} onClick={() => update('ctaHighlights', content.ctaHighlights.filter((_, itemIndex) => itemIndex !== index))}>
                    Remove
                  </button>
                </div>
              ))}
              <button type="button" className="text-xs font-bold text-[#fd850b] hover:underline" onClick={() => update('ctaHighlights', [...(content?.ctaHighlights ?? []), ''])}>
                Add highlight
              </button>
            </SectionCard>
          </fieldset>

          <div className="flex flex-wrap gap-3">
            <button type="submit" className={btnPrimary} disabled={!content || loading || saving}>
              {saving ? 'Saving…' : 'Save About Content'}
            </button>
            <a href="/about" target="_blank" rel="noreferrer" className="inline-flex items-center justify-center rounded-lg border border-[#D4A373]/30 px-4 py-2.5 text-sm font-bold text-[#C7B8A8] transition-colors hover:border-[#fd850b] hover:text-[#fd850b]">
              Preview About page
            </a>
          </div>
        </form>
      </div>
    </AdminLayout>
  )
}

function CardEditor({
  card,
  index,
  canRemove,
  onChange,
  onRemove,
}: {
  card: AboutCard
  index: number
  canRemove: boolean
  onChange: (field: keyof AboutCard, value: string) => void
  onRemove: () => void
}) {
  return (
    <div className="grid gap-3 rounded-lg border border-[#D4A373]/12 p-3 sm:grid-cols-2">
      <Field label={`Icon class ${index + 1}`}>
        <input className={input} value={card.icon} onChange={(event) => onChange('icon', event.target.value)} />
      </Field>
      <Field label={`Card title ${index + 1}`}>
        <input className={input} value={card.title} onChange={(event) => onChange('title', event.target.value)} />
      </Field>
      <div className="sm:col-span-2">
        <Field label={`Card description ${index + 1}`}>
          <textarea rows={3} className={input} value={card.body} onChange={(event) => onChange('body', event.target.value)} />
        </Field>
      </div>
      <button type="button" disabled={!canRemove} className="justify-self-start text-xs font-bold text-red-300 hover:underline disabled:opacity-40" onClick={onRemove}>
        Remove card
      </button>
    </div>
  )
}
