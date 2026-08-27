-- FinTrack: impedir o cadastro de mais de uma conta com o mesmo CPF.
-- Execute este arquivo no Supabase SQL Editor UMA VEZ.
--
-- Se já existirem CPFs formatados (123.456.789-00), a atualização abaixo
-- normaliza os registros antes de criar a restrição UNIQUE.

UPDATE public.profiles
SET cpf = regexp_replace(cpf, '\D', '', 'g')
WHERE cpf IS NOT NULL
  AND cpf <> '';

-- Índice único: cada CPF só pode aparecer uma vez.
CREATE UNIQUE INDEX IF NOT EXISTS profiles_cpf_unique_idx
ON public.profiles (cpf)
WHERE cpf IS NOT NULL AND btrim(cpf) <> '';

-- Função usada pelo formulário antes de criar a conta.
-- Ela não retorna dados pessoais, apenas se o CPF está disponível.
CREATE OR REPLACE FUNCTION public.cpf_disponivel(p_cpf text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE cpf IS NOT NULL
      AND regexp_replace(cpf, '\D', '', 'g') = regexp_replace(COALESCE(p_cpf, ''), '\D', '', 'g')
  );
$$;

REVOKE ALL ON FUNCTION public.cpf_disponivel(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cpf_disponivel(text) TO anon, authenticated;
