
-- ============================================================
-- 1) FIX: trigger was blocking redeem_access_key from setting expiration
-- ============================================================
CREATE OR REPLACE FUNCTION public.protect_profile_access_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only trusted contexts may change access columns: either the caller is
  -- service_role, or a SECURITY DEFINER function set the local guard flag.
  IF current_setting('app.allow_access_update', true) IS DISTINCT FROM 'on'
     AND session_user IS DISTINCT FROM 'service_role' THEN
    NEW.access_key_type := OLD.access_key_type;
    NEW.access_expires_at := OLD.access_expires_at;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.protect_profile_access_columns() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.redeem_access_key(_code text, _user_id uuid, _ip text DEFAULT NULL::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  k public.access_keys%ROWTYPE;
  dur interval;
  expires timestamptz;
BEGIN
  -- Allow the protect_profile_access_columns trigger to accept our update
  PERFORM set_config('app.allow_access_update', 'on', true);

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
$$;
REVOKE EXECUTE ON FUNCTION public.redeem_access_key(text, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_access_key(text, uuid, text) TO service_role;

-- ============================================================
-- 2) TICKETS
-- ============================================================
DO $$ BEGIN
  CREATE TYPE public.ticket_status AS ENUM ('open', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject text NOT NULL,
  status public.ticket_status NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  closed_by uuid
);
GRANT SELECT, INSERT, UPDATE ON public.tickets TO authenticated;
GRANT ALL ON public.tickets TO service_role;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tickets_select_own_or_admin" ON public.tickets
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "tickets_insert_own" ON public.tickets
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Only admins can update tickets (close them, change status).
CREATE POLICY "tickets_admin_update" ON public.tickets
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE INDEX IF NOT EXISTS tickets_last_message_at_idx ON public.tickets(last_message_at);
CREATE INDEX IF NOT EXISTS tickets_status_idx ON public.tickets(status);

CREATE TABLE IF NOT EXISTS public.ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  is_admin boolean NOT NULL DEFAULT false,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 5000),
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.ticket_messages TO authenticated;
GRANT ALL ON public.ticket_messages TO service_role;
ALTER TABLE public.ticket_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ticket_msgs_select" ON public.ticket_messages
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.tickets t
      WHERE t.id = ticket_id
        AND (t.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
    )
  );

CREATE POLICY "ticket_msgs_insert" ON public.ticket_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.tickets t
      WHERE t.id = ticket_id
        AND t.status = 'open'
        AND (t.user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
    )
  );

CREATE INDEX IF NOT EXISTS ticket_messages_ticket_created_idx
  ON public.ticket_messages(ticket_id, created_at);

-- Trigger: bump ticket last_message_at on new message
CREATE OR REPLACE FUNCTION public.bump_ticket_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.tickets
    SET last_message_at = now(), updated_at = now()
    WHERE id = NEW.ticket_id;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.bump_ticket_activity() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS ticket_msg_bump ON public.ticket_messages;
CREATE TRIGGER ticket_msg_bump
AFTER INSERT ON public.ticket_messages
FOR EACH ROW EXECUTE FUNCTION public.bump_ticket_activity();

-- Realtime
ALTER TABLE public.tickets REPLICA IDENTITY FULL;
ALTER TABLE public.ticket_messages REPLICA IDENTITY FULL;
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.tickets;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.ticket_messages;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
