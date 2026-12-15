-- Narrow, authenticated directory for active Eselon II SP signers across all OPD sections.
-- Mirrors the security-definer pattern used by sppd_daftar_pegawai_peserta:
-- only the minimum fields required by the SP signer dropdown are returned.

create or replace function public.sppd_daftar_penandatangan_sp()
returns table (
  id uuid,
  pegawai_id uuid,
  nama text,
  jabatan_dokumen text,
  bagian_id uuid,
  eselon text
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or not app_private.current_user_is_active() then
    raise exception 'Autentikasi aktif diperlukan';
  end if;

  if not exists (
    select 1
    from public.user_akun ua
    where ua.id = auth.uid()
      and ua.aktif = true
      and coalesce(ua.must_change_password, false) = false
      and ua.role in ('admin', 'operator')
  ) then
    raise exception 'Tidak berhak mengakses daftar penandatangan SP';
  end if;

  return query
  select
    pd.id,
    pg.id,
    pg.nama,
    pd.jabatan_dokumen,
    pg.bagian_id,
    mj.eselon
  from public.pejabat_dokumen pd
  join public.pegawai pg on pg.id = pd.pegawai_id
  join public.master_jabatan mj
    on lower(trim(mj.nama)) = lower(trim(pg.jabatan))
  where pd.jenis_peran = 'penandatangan_sp'
    and pd.aktif = true
    and pg.aktif = true
    and mj.aktif = true
    and trim(coalesce(mj.eselon, '')) ~* '^II([.]|$)'
  order by pg.nama;
end;
$function$;

revoke all on function public.sppd_daftar_penandatangan_sp() from public;
grant execute on function public.sppd_daftar_penandatangan_sp() to authenticated;
