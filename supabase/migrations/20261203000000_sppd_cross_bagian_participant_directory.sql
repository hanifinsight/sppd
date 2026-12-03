-- Provide a narrow, activity-scoped employee directory for cross-section SPPD participants.
-- The function intentionally bypasses the table's section-scoped SELECT policy,
-- but only exposes the fields needed for participant selection and only to users
-- who can access the selected activity.

create or replace function public.sppd_daftar_pegawai_peserta(p_kegiatan_id uuid)
returns table (
  id uuid,
  bagian_id uuid,
  nama text,
  nip varchar,
  status_kepegawaian text,
  pangkat_golongan text,
  jabatan text,
  nama_bagian text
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

  if p_kegiatan_id is null or not app_private.can_access_kegiatan(p_kegiatan_id) then
    raise exception 'Tidak berhak mengakses subkegiatan ini';
  end if;

  return query
  select
    pg.id,
    pg.bagian_id,
    pg.nama,
    pg.nip,
    pg.status_kepegawaian,
    pg.pangkat_golongan,
    pg.jabatan,
    b.nama_bagian
  from public.pegawai pg
  left join public.bagian b on b.id = pg.bagian_id
  where pg.aktif = true
  order by b.nama_bagian nulls last, pg.nama;
end;
$function$;

revoke all on function public.sppd_daftar_pegawai_peserta(uuid) from public;
grant execute on function public.sppd_daftar_pegawai_peserta(uuid) to authenticated;
