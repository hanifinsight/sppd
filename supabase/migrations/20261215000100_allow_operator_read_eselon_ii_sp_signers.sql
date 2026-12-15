-- Allow operational staff to select the complete OPD-wide Eselon II SP signer directory.
-- The policy exposes only active SP signer rows; the frontend selects only the required columns.
do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'pejabat_dokumen'
      and policyname = 'operator_read_active_eselon_ii_sp_signers'
  ) then
    create policy operator_read_active_eselon_ii_sp_signers
      on public.pejabat_dokumen
      for select
      to authenticated
      using (
        jenis_peran = 'penandatangan_sp'
        and aktif = true
        and exists (
          select 1
          from public.user_akun ua
          where ua.id = (select auth.uid())
            and ua.role = 'operator'
            and ua.aktif = true
            and ua.must_change_password = false
            and ua.pegawai_id is not null
        )
        and exists (
          select 1
          from public.pegawai p
          join public.master_jabatan mj
            on lower(trim(mj.nama)) = lower(trim(p.jabatan))
          where p.id = pejabat_dokumen.pegawai_id
            and p.aktif = true
            and mj.aktif = true
            and trim(coalesce(mj.eselon, '')) ~* '^II([.]|$)'
        )
      );
  end if;
end
$$;
