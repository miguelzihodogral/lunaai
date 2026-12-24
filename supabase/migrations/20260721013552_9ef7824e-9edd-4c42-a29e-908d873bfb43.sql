
-- Enum tipos de key
CREATE TYPE public.access_key_type AS ENUM ('test','weekly','monthly','quarterly','lifetime','admin');

-- Tabela de keys de acesso
CREATE TABLE public.access_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  key_type public.access_key_type NOT NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  redeemed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  redeemed_at timestamptz,
  access_expires_at timestamptz,
  note text
);

CREATE INDEX access_keys_code_idx ON public.access_keys (code);
CREATE INDEX access_keys_redeemed_by_idx ON public.access_keys (redeemed_by);

GRANT SELECT ON public.access_keys TO authenticated;
GRANT ALL ON public.access_keys TO service_role;
ALTER TABLE public.access_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage keys" ON public.access_keys FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Users view own redeemed key" ON public.access_keys FOR SELECT TO authenticated
  USING (redeemed_by = auth.uid());

-- Adiciona campos de acesso ao profile
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS access_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS access_key_type public.access_key_type;

-- Duração por tipo
CREATE OR REPLACE FUNCTION public.access_key_duration(_type public.access_key_type)
RETURNS interval LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE _type
    WHEN 'test' THEN interval '5 minutes'
    WHEN 'weekly' THEN interval '7 days'
    WHEN 'monthly' THEN interval '30 days'
    WHEN 'quarterly' THEN interval '90 days'
    ELSE NULL
  END
$$;

-- Redeem key: valida e aplica ao usuário atual
CREATE OR REPLACE FUNCTION public.redeem_access_key(_code text, _user_id uuid)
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
  SELECT * INTO k FROM public.access_keys WHERE code = _code FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Key inválida');
  END IF;
  IF k.redeemed_by IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Key já utilizada');
  END IF;
  -- Test key expira 5 minutos após criação, mesmo sem uso
  IF k.key_type = 'test' AND k.created_at < now() - interval '5 minutes' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Key de teste expirada');
  END IF;

  dur := public.access_key_duration(k.key_type);
  expires := CASE WHEN dur IS NULL THEN NULL ELSE now() + dur END;

  UPDATE public.access_keys
    SET redeemed_by = _user_id, redeemed_at = now(), access_expires_at = expires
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

REVOKE EXECUTE ON FUNCTION public.redeem_access_key(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_access_key(text, uuid) TO service_role;

-- Feedback (bugs e sugestões)
CREATE TABLE public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('bug','suggestion')),
  message text NOT NULL CHECK (char_length(message) BETWEEN 3 AND 4000),
  page text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved boolean NOT NULL DEFAULT false
);

GRANT SELECT, INSERT ON public.feedback TO authenticated;
GRANT ALL ON public.feedback TO service_role;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can insert feedback" ON public.feedback FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users view own feedback" ON public.feedback FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Admins view all feedback" ON public.feedback FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins update feedback" ON public.feedback FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
