-- Expand Greater Austin ZIP coverage on existing travel zones.
-- Matches live zone names; does not change fees or create new zones.

UPDATE public.location_zones
SET zip_codes = ARRAY(
  SELECT lpad(zip::text, 5, '0')
  FROM generate_series(78701, 78799) AS zip
  WHERE lpad(zip::text, 5, '0') NOT IN (
    '78717', '78726', '78727', '78728', '78729', '78730', '78732', '78733',
    '78734', '78735', '78736', '78738', '78746', '78750', '78753', '78754',
    '78758', '78759'
  )
)
WHERE zone_name ILIKE '%Central Austin%' OR zone_name ILIKE '%Downtown%';

UPDATE public.location_zones
SET zip_codes = ARRAY[
  '78613', '78630', '78634', '78641', '78642', '78646', '78660', '78664',
  '78665', '78680', '78681', '78682', '78683',
  '78717', '78726', '78727', '78728', '78729', '78750', '78753', '78754',
  '78758', '78759'
]::text[]
WHERE zone_name ILIKE '%Round Rock%'
   OR zone_name ILIKE '%Cedar Park%'
   OR zone_name ILIKE '%Pflugerville%'
   OR zone_name ILIKE '%Domain%';

UPDATE public.location_zones
SET zip_codes = ARRAY[
  '78626', '78627', '78628', '78633', '78645', '78669',
  '78730', '78732', '78733', '78734', '78735', '78736', '78738', '78746'
]::text[]
WHERE zone_name ILIKE '%West Lake%'
   OR zone_name ILIKE '%Lakeway%'
   OR zone_name ILIKE '%Lago Vista%'
   OR zone_name ILIKE '%Georgetown%';

UPDATE public.location_zones
SET zip_codes = ARRAY[
  '78602', '78610', '78612', '78615', '78616', '78617', '78619', '78620',
  '78621', '78640', '78644', '78648', '78652', '78653', '78655', '78656',
  '78659', '78662', '78666', '78676'
]::text[]
WHERE zone_name ILIKE '%Outer%'
   OR zone_name ILIKE '%Kyle%'
   OR zone_name ILIKE '%Buda%'
   OR zone_name ILIKE '%San Marcos%';
