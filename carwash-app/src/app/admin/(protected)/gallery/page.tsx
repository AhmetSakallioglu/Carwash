import { getGalleryItems, getHomepagePhotos } from '@/lib/supabase/queries'
import { GalleryManager } from '@/components/admin/GalleryManager'
import { HomepagePhotosManager } from '@/components/admin/HomepagePhotosManager'

export const dynamic = 'force-dynamic'

export default async function AdminGalleryPage() {
  const [items, homepagePhotos] = await Promise.all([getGalleryItems(), getHomepagePhotos()])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl sm:text-2xl font-bold text-white">Photos</h1>
        <p className="text-xs text-slate-400 mt-1">
          Add vehicle photos for the homepage, plus project images for the gallery grid.
        </p>
      </div>

      <HomepagePhotosManager initialItems={homepagePhotos} />
      <div>
        <h2 className="font-display text-lg font-bold text-white mb-3">Project Gallery</h2>
        <GalleryManager initialItems={items} />
      </div>
    </div>
  )
}
