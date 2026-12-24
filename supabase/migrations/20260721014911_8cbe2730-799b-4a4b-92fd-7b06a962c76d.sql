
-- Track redemption IP
ALTER TABLE public.access_keys ADD COLUMN IF NOT EXISTS redeemed_ip text;

-- Redeem with IP
CREATE OR REPLACE FUNCTION public.redeem_access_key(_code text, _user_id uuid, _ip text DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  k public.access_keys%ROWTYPE;
  dur interval;
  expires timestamptz;
BEGIN
  SELECT * INTO k FROM public.access_keys WHERE code = _code FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Key inválida');
  END IF;
  IF k.redeemed_by IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Key já utilizada');
  END IF;
  IF k.key_type = 'test' AND k.created_at < now() - interval '5 minutes' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Key de teste expirada');
  END IF;

  dur := public.access_key_duration(k.key_type);
  expires := CASE WHEN dur IS NULL THEN NULL ELSE now() + dur END;

  UPDATE public.access_keys
    SET redeemed_by = _user_id, redeemed_at = now(), access_expires_at = expires, redeemed_ip = _ip
    WHERE id = k.id;

  UPDATE public.profiles
    SET access_expires_at = expires, access_key_type = k.key_type, updated_at = now()
    WHERE id = _user_id;

  IF k.key_type = 'admin' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, 'admin') ON CONFLICT DO NOTHING;
  END IF;

  RETURN jsonb_build_object('ok', true, 'key_type', k.key_type, 'access_expires_at', expires);
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.redeem_access_key(text, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_access_key(text, uuid, text) TO service_role;
