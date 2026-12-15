-- Resolve structural echelon rank: lower numeric values mean a more senior position.
-- Supports I, II, III, IV and the a/b subdivisions commonly used in Eselon II.
create or replace function app_private.sppd_eselon_rank(p_eselon text)
returns integer
language plpgsql
immutable
set search_path = ''
as $function$
declare
  v_match text[];
  v_base integer;
begin
  v_match := regexp_match(
    upper(regexp_replace(coalesce(p_eselon, ''), '\s+', '', 'g')),
    '^(IV|III|II|I)\.?([AB])?$'
  );
  if v_match is null then
    return null;
  end if;

  v_base := case v_match[1]
    when 'I' then 100
    when 'II' then 200
    when 'III' then 300
    when 'IV' then 400
    else null
  end;

  return v_base + case v_match[2]
    when 'A' then 1
    when 'B' then 2
    else 0
  end;
end;
$function$;

-- Enforce the same hierarchy in the database, not only in the dropdown.
-- The SP signer must be at least as senior as the most senior echelon among trip participants.
do $$
declare
  v_def text;
  v_anchor text;
  v_replacement text;
  v_rule text;
begin
  select pg_get_functiondef('app_private.sppd_terbitkan(uuid,text,text,date,uuid)'::regprocedure)
    into v_def;

  v_anchor :=
    '    RAISE EXCEPTION ''Penandatangan SP tidak boleh menjadi peserta perjalanan dinas, kecuali pejabat Eselon II'';' || E'\n' ||
    '  END IF;';

  v_rule := E'\n\n' ||
    '  IF EXISTS (' || E'\n' ||
    '    WITH participant_ranks AS (' || E'\n' ||
    '      SELECT app_private.sppd_eselon_rank(mj.eselon) AS rank' || E'\n' ||
    '      FROM public.perjalanan_peserta pp' || E'\n' ||
    '      JOIN public.pegawai p ON p.id = pp.pegawai_id' || E'\n' ||
    '      JOIN public.master_jabatan mj' || E'\n' ||
    '        ON lower(trim(mj.nama)) = lower(trim(coalesce(nullif(p.nomenklatur_jabatan, ''''), p.jabatan)))' || E'\n' ||
    '      WHERE pp.perjalanan_id = p_perjalanan_id' || E'\n' ||
    '        AND mj.aktif = true' || E'\n' ||
    '    ), highest_participant AS (' || E'\n' ||
    '      SELECT min(rank) AS rank FROM participant_ranks WHERE rank IS NOT NULL' || E'\n' ||
    '    ), signer_rank AS (' || E'\n' ||
    '      SELECT app_private.sppd_eselon_rank(mj.eselon) AS rank' || E'\n' ||
    '      FROM public.master_jabatan mj' || E'\n' ||
    '      WHERE lower(trim(mj.nama)) = lower(trim(coalesce(nullif(v_sp_pegawai.nomenklatur_jabatan, ''''), v_sp_pegawai.jabatan)))' || E'\n' ||
    '        AND mj.aktif = true' || E'\n' ||
    '      LIMIT 1' || E'\n' ||
    '    )' || E'\n' ||
    '    SELECT 1' || E'\n' ||
    '    FROM highest_participant hp CROSS JOIN signer_rank sr' || E'\n' ||
    '    WHERE hp.rank IS NOT NULL' || E'\n' ||
    '      AND (sr.rank IS NULL OR sr.rank > hp.rank)' || E'\n' ||
    '  ) THEN' || E'\n' ||
    '    RAISE EXCEPTION ''Jabatan penandatangan SP harus setara atau lebih tinggi daripada peserta dengan eselon tertinggi'';' || E'\n' ||
    '  END IF;';

  if position(v_anchor in v_def) = 0 then
    raise exception 'Titik penyisipan validasi penandatangan tidak ditemukan pada app_private.sppd_terbitkan';
  end if;

  if position('app_private.sppd_eselon_rank(mj.eselon)' in v_def) = 0 then
    v_def := replace(v_def, v_anchor, v_anchor || v_rule);
    execute v_def;
  end if;
end
$$;
