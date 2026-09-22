'use client'

import React, { useEffect, useState } from 'react'
import { BusinessSettings, GoogleReviewsResponse } from '@/types'
import { saveSettingsAction } from '@/app/actions/admin'
import { Save, Check, Loader2, Building, Phone, Mail, MapPin, Clock, Star, BarChart3, ChevronsLeftRight, LayoutGrid, RefreshCw } from 'lucide-react'
import { ImageDropzone } from './ImageDropzone'
import { ResponsiveSelect } from '@/components/ResponsiveSelect'

interface BusinessSettingsManagerProps {
  initialSettings: BusinessSettings
}

export function BusinessSettingsManager({ initialSettings }: BusinessSettingsManagerProps) {
  const [settings, setSettings] = useState<BusinessSettings>(initialSettings)
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [liveGoogle, setLiveGoogle] = useState<GoogleReviewsResponse | null>(null)
  const [isRefreshingGoogle, setIsRefreshingGoogle] = useState(false)

  const loadLiveGoogle = async (refresh = false) => {
    setIsRefreshingGoogle(true)
    try {
      const response = await fetch(`/api/google-reviews${refresh ? '?refresh=1' : ''}`, { cache: 'no-store' })
      const data = (await response.json()) as GoogleReviewsResponse
      setLiveGoogle(data)
    } catch {
      setLiveGoogle({
        success: false,
        enabled: true,
        rating: null,
        total_reviews: null,
        reviews: [],
        photos: [],
        place_url: null,
        photos_url: null,
        error: 'Could not load live Google reviews.',
      })
    } finally {
      setIsRefreshingGoogle(false)
    }
  }

  useEffect(() => {
    loadLiveGoogle(true)
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setErrorMessage(null)
    setSaveSuccess(false)

    try {
      const result = await saveSettingsAction(settings)
      if (result.success && result.data) {
        setSettings(result.data)
        setSaveSuccess(true)
        setTimeout(() => setSaveSuccess(false), 3000)
      } else {
        setErrorMessage(result.error || 'Failed to update business settings')
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not save settings. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="glassmorphism rounded-2xl border border-slate-800 p-4 sm:p-6 shadow-xl max-w-3xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Building className="w-5 h-5 text-brand-neon shrink-0" /> Austin Business Settings
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure business details, homepage info boxes, hero metrics, Google reviews, before/after images, and calendar booking intervals.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          type="button"
          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-brand-neon hover:bg-cyan-300 text-black font-bold text-xs rounded-xl transition cursor-pointer shadow-lg shadow-cyan-500/10 active:scale-95 w-full sm:w-auto shrink-0"
        >
          {isSaving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : saveSuccess ? (
            <Check className="w-4 h-4 text-emerald-950 stroke-[3]" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{saveSuccess ? 'Saved!' : 'Save Settings'}</span>
        </button>
      </div>

      {errorMessage && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4 text-xs">
        <div>
          <label className="block font-semibold text-slate-300 mb-1">
            Business Name *
          </label>
          <input
            type="text"
            required
            value={settings.business_name}
            onChange={e => setSettings({ ...settings, business_name: e.target.value })}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-300 mb-1 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-brand-cyan" /> Service Address *
          </label>
          <input
            type="text"
            required
            value={settings.address}
            onChange={e => setSettings({ ...settings, address: e.target.value })}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-300 mb-1 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-brand-cyan" /> Phone Number (US) *
            </label>
            <input
              type="text"
              required
              value={settings.phone}
              onChange={e => setSettings({ ...settings, phone: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1 flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-brand-cyan" /> Contact Email *
            </label>
            <input
              type="email"
              required
              value={settings.email}
              onChange={e => setSettings({ ...settings, email: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block font-semibold text-slate-300 mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-brand-cyan" /> Operating Timezone
            </label>
            <input
              type="text"
              value={settings.timezone}
              onChange={e => setSettings({ ...settings, timezone: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">Default: America/Chicago</span>
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">
              Slot Granularity Interval
            </label>
            <ResponsiveSelect
              value={String(settings.slot_interval_minutes)}
              onChange={next =>
                setSettings({ ...settings, slot_interval_minutes: Number(next) })
              }
              title="Slot Granularity Interval"
              ariaLabel="Slot granularity interval"
              triggerClassName="bg-slate-950"
              options={[
                { value: '15', label: '15 Minutes' },
                { value: '30', label: '30 Minutes (Recommended)' },
                { value: '45', label: '45 Minutes' },
                { value: '60', label: '60 Minutes' },
              ]}
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Interval between generated start times
            </span>
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-300 mb-1">Public Tagline *</label>
          <input
            type="text"
            required
            value={settings.tagline || ''}
            onChange={e => setSettings({ ...settings, tagline: e.target.value })}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
          />
          <span className="text-[10px] text-slate-500 mt-1 block">
            Shown in the hero badge, footer, and metadata. Example: Premium Auto Detailing & Mobile Wash
          </span>
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-4">
          <h4 className="font-display text-sm font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-brand-neon" /> Hero Stats
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Vehicles Detailed</label>
              <input
                type="number"
                min={0}
                value={settings.hero_vehicles_count ?? 0}
                onChange={e =>
                  setSettings({ ...settings, hero_vehicles_count: Number(e.target.value) })
                }
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Stat 3 Value</label>
              <input
                type="text"
                value={settings.hero_stat_3_value || ''}
                onChange={e => setSettings({ ...settings, hero_stat_3_value: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Stat 3 Label</label>
              <input
                type="text"
                value={settings.hero_stat_3_label || ''}
                onChange={e => setSettings({ ...settings, hero_stat_3_label: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Stat 4 Value</label>
              <input
                type="text"
                value={settings.hero_stat_4_value || ''}
                onChange={e => setSettings({ ...settings, hero_stat_4_value: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Stat 4 Label</label>
              <input
                type="text"
                value={settings.hero_stat_4_label || ''}
                onChange={e => setSettings({ ...settings, hero_stat_4_label: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-4">
          <h4 className="font-display text-sm font-bold text-white flex items-center gap-2">
            <Star className="w-4 h-4 text-brand-neon" /> Google Reviews
          </h4>
          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div>
              <span className="block font-semibold text-slate-200">Show Google reviews on homepage</span>
              <span className="text-[10px] text-slate-500">
                Off hides the reviews slider and shows verified badges instead.
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(settings.show_google_reviews)}
              onClick={() =>
                setSettings({ ...settings, show_google_reviews: !settings.show_google_reviews })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
                settings.show_google_reviews ? 'bg-brand-cyan' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-black transition ${
                  settings.show_google_reviews ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </label>
          <div>
            <label className="block font-semibold text-slate-300 mb-1">Google Place ID</label>
            <input
              type="text"
              value={settings.google_place_id || ''}
              onChange={e => setSettings({ ...settings, google_place_id: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
              placeholder="ChIJ..."
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Used with GOOGLE_PLACES_API_KEY from environment variables. Falls back to GOOGLE_PLACE_ID if this is empty.
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold text-slate-200">Live Google data</p>
              <button
                type="button"
                onClick={() => loadLiveGoogle(true)}
                disabled={isRefreshingGoogle}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 text-[10px] font-bold text-slate-200 cursor-pointer disabled:opacity-50"
              >
                {isRefreshingGoogle ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                Refresh
              </button>
            </div>
            {liveGoogle?.error ? (
              <p className="text-[11px] text-amber-300">{liveGoogle.error}</p>
            ) : liveGoogle ? (
              <p className="text-[11px] text-slate-400">
                Google currently shows{' '}
                <span className="text-white font-semibold">
                  {liveGoogle.rating != null ? liveGoogle.rating.toFixed(1) : '—'}
                </span>
                {liveGoogle.total_reviews != null ? ` from ${liveGoogle.total_reviews} review${liveGoogle.total_reviews === 1 ? '' : 's'}` : ''}
                . Rating, count, and written reviews update on the homepage automatically.
              </p>
            ) : (
              <p className="text-[11px] text-slate-500">Loading live Google reviews…</p>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-4">
          <h4 className="font-display text-sm font-bold text-white flex items-center gap-2">
            <ChevronsLeftRight className="w-4 h-4 text-brand-neon" /> Before / After Section
          </h4>
          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div>
              <span className="block font-semibold text-slate-200">Show on homepage</span>
              <span className="text-[10px] text-slate-500">
                Off hides the Unmatched Craftsmanship slider, the Results nav link, and the hero button.
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(settings.show_before_after)}
              onClick={() =>
                setSettings({ ...settings, show_before_after: !settings.show_before_after })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
                settings.show_before_after ? 'bg-brand-cyan' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-black transition ${
                  settings.show_before_after ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ImageDropzone
              label="Before Image"
              required
              value={settings.before_after_before_image_url}
              onChange={url => setSettings({ ...settings, before_after_before_image_url: url })}
            />
            <ImageDropzone
              label="After Image"
              required
              value={settings.before_after_after_image_url}
              onChange={url => setSettings({ ...settings, before_after_after_image_url: url })}
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-4">
          <h4 className="font-display text-sm font-bold text-white flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-brand-neon" /> Homepage Info Boxes
          </h4>
          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
            <div>
              <span className="block font-semibold text-slate-200">Show 3 info boxes on homepage</span>
              <span className="text-[10px] text-slate-500">
                Each box needs a short title and a short sentence.
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(settings.show_highlights)}
              onClick={() => setSettings({ ...settings, show_highlights: !settings.show_highlights })}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition cursor-pointer ${
                settings.show_highlights ? 'bg-brand-cyan' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-black transition ${
                  settings.show_highlights ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </label>
          {[
            { titleKey: 'highlight_1_title' as const, bodyKey: 'highlight_1_body' as const },
            { titleKey: 'highlight_2_title' as const, bodyKey: 'highlight_2_body' as const },
            { titleKey: 'highlight_3_title' as const, bodyKey: 'highlight_3_body' as const },
          ].map((field, index) => (
              <div key={field.titleKey} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-brand-neon">Box {index + 1}</p>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Title</label>
                  <input
                    type="text"
                    value={settings[field.titleKey] || ''}
                    onChange={e => setSettings({ ...settings, [field.titleKey]: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Text</label>
                  <textarea
                    rows={2}
                    value={settings[field.bodyKey] || ''}
                    onChange={e => setSettings({ ...settings, [field.bodyKey]: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan resize-none"
                  />
                </div>
              </div>
            ))}
        </div>
      </form>
    </div>
  )
}
