CREATE OR REPLACE FUNCTION public.protect_profile_access_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only the service_role (used by SECURITY DEFINER RPCs like redeem_access_key
  -- and by admin/webhook code) may change access_key_type / access_expires_at.
  -- Any other role attempting to change these columns silently keeps the old value.
  IF current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role'
     AND current_user IS DISTINCT FROM 'service_role' THEN
    NEW.access_key_type := OLD.access_key_type;
    NEW.access_expires_at := OLD.access_expires_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_protect_access_columns ON public.profiles;
CREATE TRIGGER profiles_protect_access_columns
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_profile_access_columns();