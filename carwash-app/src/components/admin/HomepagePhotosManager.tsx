'use client'

import React, { useState } from 'react'
import { GalleryItem } from '@/types'
import {
  saveHomepagePhotoAction,
  deleteHomepagePhotoAction,
  reorderHomepagePhotoAction,
} from '@/app/actions/admin'
import { ImageDropzone } from './ImageDropzone'
import { Plus, Trash2, Camera, X, Loader2, ArrowUp, ArrowDown } from 'lucide-react'

interface HomepagePhotosManagerProps {
  initialItems: GalleryItem[]
}

export function HomepagePhotosManager({ initialItems }: HomepagePhotosManagerProps) {
  const [items, setItems] = useState(initialItems)
  const [isEditing, setIsEditing] = useState(false)
  const [currentItem, setCurrentItem] = useState<Partial<GalleryItem> | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleOpenNew = () => {
    setCurrentItem({
      title: '',
      image_url: '',
      sort_order: items.length + 1,
      is_active: true,
    })
    setErrorMessage(null)
    setIsEditing(true)
  }

  const handleOpenEdit = (item: GalleryItem) => {
    setCurrentItem(item)
    setErrorMessage(null)
    setIsEditing(true)
  }

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!currentItem?.image_url) {
      setErrorMessage('Upload a photo first.')
      return
    }

    setIsLoading(true)
    setErrorMessage(null)
    try {
      const result = await saveHomepagePhotoAction({
        id: currentItem.id,
        title: currentItem.title,
        image_url: currentItem.image_url,
        sort_order: currentItem.sort_order,
        is_active: currentItem.is_active,
      })
      if (!result.success || !result.data) {
        setErrorMessage(result.error || 'Failed to save photo')
        return
      }
      setItems(current => {
        const without = current.filter(item => item.id !== result.data!.id)
        return [...without, result.data!].sort((a, b) => a.sort_order - b.sort_order)
      })
      setIsEditing(false)
    } catch {
      setErrorMessage('Could not save the photo.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this photo from the homepage?')) return
    const result = await deleteHomepagePhotoAction(id)
    if (result.success) {
      setItems(current => current.filter(item => item.id !== id))
    } else {
      alert(result.error || 'Failed to delete photo')
    }
  }

  const handleReorder = async (id: string, direction: 'up' | 'down') => {
    const result = await reorderHomepagePhotoAction(id, direction)
    if (result.success && result.data) setItems(result.data)
  }

  const handleToggle = async (item: GalleryItem) => {
    const result = await saveHomepagePhotoAction({
      ...item,
      is_active: !item.is_active,
    })
    if (result.success && result.data) {
      setItems(current => current.map(entry => (entry.id === result.data!.id ? result.data! : entry)))
    }
  }

  return (
    <div className="glassmorphism rounded-2xl border border-slate-800 p-4 sm:p-6 shadow-xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Camera className="w-5 h-5 text-brand-neon" /> Our Vehicles
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Upload photos of your van or cars. They appear on the homepage and open full-size when clicked.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenNew}
          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-brand-neon hover:bg-cyan-300 text-black font-bold text-xs rounded-xl transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Vehicle Photo
        </button>
      </div>

      {items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">
          No vehicle photos yet. Add the first one to show it on the homepage.
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...items].sort((a, b) => a.sort_order - b.sort_order).map((item, index) => (
          <div
            key={item.id}
            className={`rounded-2xl border overflow-hidden ${
              item.is_active ? 'border-slate-800' : 'border-slate-800/40 opacity-60'
            }`}
          >
            <img src={item.image_url} alt={item.title} className="w-full aspect-4/3 object-cover" />
            <div className="p-3 space-y-2">
              <p className="text-sm font-semibold text-white truncate">{item.title || 'Our vehicle'}</p>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => handleToggle(item)}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-800 text-slate-300 cursor-pointer"
                >
                  {item.is_active ? 'Hide' : 'Publish'}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleReorder(item.id, 'up')}
                    disabled={index === 0}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReorder(item.id, 'down')}
                    disabled={index === items.length - 1}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-300 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(item)}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {isEditing && currentItem && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 modal-backdrop">
          <div className="relative w-full sm:max-w-lg glassmorphism bg-slate-900 border border-slate-700 rounded-t-3xl sm:rounded-3xl p-5 sm:p-8 shadow-2xl">
            <div className="flex items-start justify-between pb-4 border-b border-slate-800 mb-4">
              <h3 className="font-display text-xl font-bold text-white">
                {currentItem.id ? 'Edit Vehicle Photo' : 'Add Vehicle Photo'}
              </h3>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-slate-400 hover:text-white p-1.5 rounded-full bg-slate-800/80 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              {errorMessage && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
                  {errorMessage}
                </div>
              )}
              <ImageDropzone
                label="Vehicle photo"
                value={currentItem.image_url}
                onChange={url => setCurrentItem({ ...currentItem, image_url: url })}
                required
              />
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Caption (optional)</label>
                <input
                  type="text"
                  value={currentItem.title === 'Our vehicle' ? '' : currentItem.title || ''}
                  onChange={e => setCurrentItem({ ...currentItem, title: e.target.value })}
                  placeholder="e.g. Detailing van"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-brand-cyan"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-neon text-black font-bold rounded-xl cursor-pointer"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Photo'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
