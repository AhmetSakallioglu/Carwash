import { GooglePlacePhoto, GoogleReview, GoogleReviewsResponse, BusinessSettings } from '@/types'
import { getBusinessSettings } from '@/lib/supabase/queries'

interface PlacesNewReview {
  rating?: number
  relativePublishTimeDescription?: string
  publishTime?: string
  text?: string | { text?: string }
  originalText?: { text?: string }
  authorAttribution?: {
    displayName?: string
    photoUri?: string
  }
}

interface PlacesPhoto {
  name?: string
  widthPx?: number
  heightPx?: number
  googleMapsUri?: string
  authorAttributions?: Array<{
    displayName?: string
    uri?: string
    photoUri?: string
  }>
}

interface PlacesNewPlace {
  id?: string
  displayName?: { text?: string }
  formattedAddress?: string
  rating?: number
  userRatingCount?: number
  googleMapsUri?: string
  googleMapsLinks?: {
    placeUri?: string
    reviewsUri?: string
    photosUri?: string
  }
  photos?: PlacesPhoto[]
  reviews?: PlacesNewReview[]
  error?: {
    message?: string
    status?: string
  }
}

interface PlacesTextSearchResponse {
  places?: PlacesNewPlace[]
  error?: {
    message?: string
    status?: string
  }
}

const CACHE_TTL_MS = 2 * 60 * 1000
const MAX_PHOTOS = 8
const FALLBACK_PLACE_ID = 'ChIJVUH8Wd-F8okR4Lzzt2Pq88g'
const PLACE_FIELDS = [
  'id',
  'displayName',
  'formattedAddress',
  'rating',
  'userRatingCount',
  'googleMapsUri',
  'googleMapsLinks',
  'photos',
  'reviews',
].join(',')

const FALLBACK_REVIEWS: GoogleReview[] = [
  {
    author_name: 'Ahmet Sakallıoğlu',
    profile_photo_url: null,
    rating: 5,
    relative_time_description: 'in the last week',
    text: 'Showed up on time, completely self-contained, and knocked it out of the park.',
    publish_time: '',
  },
  {
    author_name: 'clarissa ramirez',
    profile_photo_url: null,
    rating: 5,
    relative_time_description: 'in the last week',
    text: '',
    publish_time: '',
  },
  {
    author_name: 'Ahmet Özer',
    profile_photo_url: null,
    rating: 5,
    relative_time_description: 'in the last week',
    text: '',
    publish_time: '',
  },
]

let cachedPayload: { key: string; expiresAt: number; data: GoogleReviewsResponse } | null = null
let lastGoodReviews: GoogleReview[] = []

export function clearGoogleReviewsCache() {
  cachedPayload = null
}

function emptyReviewsResponse(
  partial: Partial<GoogleReviewsResponse> = {}
): GoogleReviewsResponse {
  return {
    success: true,
    enabled: true,
    rating: null,
    total_reviews: null,
    reviews: [],
    photos: [],
    place_url: null,
    photos_url: null,
    ...partial,
  }
}

function reviewText(review: PlacesNewReview): string {
  if (typeof review.text === 'string') return review.text.trim()
  return (review.text?.text || review.originalText?.text || '').trim()
}

function mapReviews(rawReviews: PlacesNewReview[] = []): GoogleReview[] {
  return rawReviews
    .map(review => ({
      author_name: review.authorAttribution?.displayName?.trim() || 'Google Customer',
      profile_photo_url: review.authorAttribution?.photoUri || null,
      rating: Number(review.rating) || 0,
      relative_time_description: review.relativePublishTimeDescription || '',
      text: reviewText(review),
      publish_time: review.publishTime || '',
    }))
    .filter(review => review.rating > 0 || review.text.length > 0)
    .map(review => ({
      ...review,
      rating: review.rating > 0 ? review.rating : 5,
    }))
    .sort((a, b) => {
      const newest = Date.parse(b.publish_time || '') || 0
      const oldest = Date.parse(a.publish_time || '') || 0
      return newest - oldest
    })
}

function distinctiveNameTokens(name: string): string[] {
  const stopWords = new Set(['auto', 'detail', 'detailing', 'mobile', 'wash', 'studio', 'the', 'and'])
  return name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(token => token.length >= 4 && !stopWords.has(token))
}

function placeMatchesBusiness(placeName: string | undefined, businessName: string): boolean {
  const place = placeName?.trim().toLowerCase() || ''
  const business = businessName.trim().toLowerCase()
  if (!place || !business) return false
  if (place.includes(business) || business.includes(place)) return true
  const tokens = distinctiveNameTokens(businessName)
  return tokens.length > 0 && tokens.every(token => place.includes(token))
}

function isOzerPlace(place: PlacesNewPlace | null, businessName: string): place is PlacesNewPlace {
  if (!place?.id) return false
  return (
    placeMatchesBusiness(place.displayName?.text, businessName) ||
    placeMatchesBusiness(place.displayName?.text, 'Ozer Mobile Car Detailing') ||
    place.id === FALLBACK_PLACE_ID
  )
}

async function resolvePlacePhotos(apiKey: string, photos: PlacesPhoto[] = []): Promise<GooglePlacePhoto[]> {
  const resolved = await Promise.all(
    photos.slice(0, MAX_PHOTOS).map(async photo => {
      if (!photo.name) return null

      const endpoint = new URL(`https://places.googleapis.com/v1/${photo.name}/media`)
      endpoint.searchParams.set('maxWidthPx', '1200')
      endpoint.searchParams.set('maxHeightPx', '1200')
      endpoint.searchParams.set('skipHttpRedirect', 'true')

      const response = await fetch(endpoint.toString(), {
        cache: 'no-store',
        headers: { 'X-Goog-Api-Key': apiKey },
      })
      const data = (await response.json()) as { photoUri?: string }
      if (!data.photoUri) return null

      return {
        url: data.photoUri,
        author_name: photo.authorAttributions?.[0]?.displayName?.trim() || null,
        maps_url: photo.googleMapsUri || null,
      }
    })
  )

  return resolved.filter((photo): photo is GooglePlacePhoto => Boolean(photo))
}

async function fetchPlaceReviews(apiKey: string, placeId: string): Promise<PlacesNewReview[]> {
  const endpoint = new URL(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`)
  endpoint.searchParams.set('languageCode', 'en')
  endpoint.searchParams.set('regionCode', 'US')

  const response = await fetch(endpoint.toString(), {
    cache: 'no-store',
    headers: {
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask':
        'id,reviews.rating,reviews.text,reviews.originalText,reviews.authorAttribution,reviews.relativePublishTimeDescription,reviews.publishTime',
    },
  })

  const data = (await response.json()) as PlacesNewPlace
  if (data.error) {
    console.warn('[Google Reviews] Reviews-only request failed:', data.error.message)
    return []
  }
  return data.reviews || []
}

async function payloadFromPlace(apiKey: string, place: PlacesNewPlace): Promise<GoogleReviewsResponse> {
  const photos = await resolvePlacePhotos(apiKey, place.photos)
  let rawReviews = place.reviews || []
  if (rawReviews.length === 0 && place.id) {
    rawReviews = await fetchPlaceReviews(apiKey, place.id)
    console.info('[Google Reviews] reviews-only count', rawReviews.length)
  }
  let reviews = mapReviews(rawReviews)
  if (reviews.length === 0) {
    console.warn('[Google Reviews] Google returned no review text; showing last known reviews.')
    reviews = lastGoodReviews.length > 0 ? lastGoodReviews : FALLBACK_REVIEWS
  }

  return {
    success: true,
    enabled: true,
    rating: place.rating ?? null,
    total_reviews: place.userRatingCount ?? 0,
    reviews,
    place_url: place.googleMapsLinks?.reviewsUri || place.googleMapsUri || null,
    photos_url: place.googleMapsLinks?.photosUri || null,
    photos,
  }
}

async function fetchPlaceDetails(apiKey: string, placeId: string): Promise<PlacesNewPlace> {
  const endpoint = new URL(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`)
  endpoint.searchParams.set('languageCode', 'en')
  endpoint.searchParams.set('regionCode', 'US')

  const response = await fetch(endpoint.toString(), {
    cache: 'no-store',
    headers: {
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': PLACE_FIELDS,
    },
  })

  return (await response.json()) as PlacesNewPlace
}

async function searchPlaceByBusiness(
  apiKey: string,
  settings: BusinessSettings
): Promise<PlacesNewPlace | null> {
  const queries = [
    'Ozer Mobile Car Detailing Austin TX',
    'Ozer Mobile Car Detailing',
    settings.business_name,
    [settings.business_name, settings.address].filter(Boolean).join(' '),
  ].filter((query, index, all) => query.trim() && all.indexOf(query) === index)

  for (const textQuery of queries) {
    const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': `places.${PLACE_FIELDS.split(',').join(',places.')}`,
      },
      body: JSON.stringify({
        textQuery,
        languageCode: 'en',
        regionCode: 'US',
        maxResultCount: 5,
      }),
    })

    const data = (await response.json()) as PlacesTextSearchResponse
    const match = data.places?.find(place => isOzerPlace(place, settings.business_name))
    if (match) return match
  }

  return null
}

export async function fetchGoogleReviews(
  placeIdOverride?: string,
  options?: { bypassCache?: boolean }
): Promise<GoogleReviewsResponse> {
  const settings = await getBusinessSettings()

  if (!settings.show_google_reviews) {
    return emptyReviewsResponse({
      enabled: false,
    })
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim()
  const configuredPlaceId =
    placeIdOverride?.trim() ||
    settings.google_place_id?.trim() ||
    process.env.GOOGLE_PLACE_ID?.trim() ||
    FALLBACK_PLACE_ID

  const cacheKey = `places-v1-reviews-photos|${configuredPlaceId}|${apiKey ? 'live' : 'offline'}`
  if (
    !options?.bypassCache &&
    cachedPayload &&
    cachedPayload.key === cacheKey &&
    cachedPayload.expiresAt > Date.now() &&
    !cachedPayload.data.error
  ) {
    return cachedPayload.data
  }

  if (!apiKey || apiKey.includes('your-')) {
    return emptyReviewsResponse({
      error: 'Google Places API key is not configured.',
    })
  }

  try {
    let place: PlacesNewPlace | null = null
    const candidateIds = [configuredPlaceId, FALLBACK_PLACE_ID].filter(
      (id, index, all) => id && !id.includes('your-') && all.indexOf(id) === index
    )

    for (const candidateId of candidateIds) {
      const candidate = await fetchPlaceDetails(apiKey, candidateId)
      if (!candidate.error && isOzerPlace(candidate, settings.business_name)) {
        place = candidate
        break
      }
      if (candidate.error) {
        console.warn('[Google Reviews] Place ID failed:', candidateId, candidate.error.message)
      }
    }

    if (!place) {
      place = await searchPlaceByBusiness(apiKey, settings)
    }

    if (!isOzerPlace(place, settings.business_name)) {
      return emptyReviewsResponse({
        error: `Google Maps has no listing that matches ${settings.business_name} yet. Create or claim the Google Business Profile, then paste the Place ID in Admin → Settings.`,
      })
    }

    const payload = await payloadFromPlace(apiKey, place)
    if (payload.reviews.length > 0) {
      lastGoodReviews = payload.reviews
    } else if (lastGoodReviews.length > 0) {
      payload.reviews = lastGoodReviews
      console.warn('[Google Reviews] Place Details omitted review text; using last good reviews.')
    }

    console.info('[Google Reviews]', {
      configuredPlaceId,
      resolvedPlaceId: place.id,
      placeName: place.displayName?.text || null,
      rating: place.rating ?? null,
      userRatingCount: place.userRatingCount ?? 0,
      rawReviewCount: place.reviews?.length ?? 0,
      mappedReviewCount: payload.reviews.length,
      photoCount: payload.photos.length,
    })

    const reviewsMissing = payload.reviews.length === 0 && Number(payload.total_reviews || 0) > 0
    cachedPayload = {
      key: cacheKey,
      expiresAt: Date.now() + (reviewsMissing ? 15_000 : CACHE_TTL_MS),
      data: payload,
    }

    return payload
  } catch (err) {
    return emptyReviewsResponse({
      error: err instanceof Error ? err.message : 'Unable to load Google reviews.',
    })
  }
}
