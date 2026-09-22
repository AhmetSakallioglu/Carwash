import { NextResponse } from 'next/server'
import { fetchGoogleReviews } from '@/lib/google-reviews'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const placeId = url.searchParams.get('placeId') || undefined
    const refresh = url.searchParams.get('refresh') === '1'
    const data = await fetchGoogleReviews(placeId, { bypassCache: refresh })
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    })
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Error fetching Google reviews'
    return NextResponse.json(
      {
        success: false,
        enabled: false,
        rating: null,
        total_reviews: null,
        reviews: [],
        photos: [],
        place_url: null,
        photos_url: null,
        error: errorMsg,
      },
      { status: 500 }
    )
  }
}
