
CREATE OR REPLACE FUNCTION public.access_key_duration(_type public.access_key_type)
RETURNS interval LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _type
    WHEN 'test' THEN interval '5 minutes'
    WHEN 'weekly' THEN interval '7 days'
    WHEN 'monthly' THEN interval '30 days'
    WHEN 'quarterly' THEN interval '90 days'
    ELSE NULL
  END
$$;
REVOKE EXECUTE ON FUNCTION public.access_key_duration(public.access_key_type) FROM PUBLIC, anon, authenticated;
