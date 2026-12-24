REVOKE EXECUTE ON FUNCTION public.redeem_access_key(text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.access_key_duration(public.access_key_type) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_access_key(text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.access_key_duration(public.access_key_type) TO service_role;