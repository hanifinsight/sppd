import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PerjalananShell from "@/components/perjalanan-shell";
import SmartSppdClient, { type ActivityOption } from "./smart-sppd-client";

export const dynamic = "force-dynamic";

export default async function SmartSppdPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: profile } = await supabase.from("user_akun")
    .select("username,role,pegawai_id,aktif,must_change_password")
    .eq("id", userId)
    .maybeSingle();

  if (!profile || !profile.aktif || profile.must_change_password) redirect("/login");
  if (profile.role !== "admin" && profile.role !== "operator") redirect("/dashboard");
  if (profile.role === "admin" && profile.pegawai_id !== null) redirect("/dashboard");
  if (profile.role === "operator" && !profile.pegawai_id) redirect("/dashboard");

  const [activityResult, budgetResult, draftResult, participantResult, rateResult, costResult] = await Promise.all([supabase.from("kegiatan")
      .select("id,bagian_id,kode_subkegiatan,nama_subkegiatan,tahun_anggaran,aktif")
      .eq("aktif", true)
      .order("tahun_anggaran", { ascending: false })
      .order("nama_subkegiatan", { ascending: true }),
    supabase.from("anggaran").select("id,kegiatan_id,rekening_id,pagu_awal,aktif").eq("aktif", true),
    supabase.from("perjalanan_dinas").select("id,kegiatan_id,anggaran_id,jenis_perjalanan,tanggal_acara_mulai,tanggal_acara_selesai,lokasi_acara,maksud_perjalanan,tempat_berangkat,tempat_tujuan,provinsi_tujuan,tanggal_berangkat,tanggal_kembali,alat_angkut,created_at").eq("status","draft").order("created_at",{ascending:false}),
    supabase.from("perjalanan_peserta").select("perjalanan_id,pegawai_id"),
    supabase.from("tarif_uang_harian").select("tahun_anggaran,kelompok_pegawai,provinsi,nominal,satuan").eq("aktif", true),
    supabase.from("perjalanan_biaya_lain").select("perjalanan_id,jenis_biaya,nominal").in("jenis_biaya", ["bbm","tol","penginapan"])
  ]);

  const activities: ActivityOption[] = (activityResult.data ?? []).map((row) => ({
    id: row.id,
    bagian_id: row.bagian_id,
    kode: row.kode_subkegiatan ?? "",
    nama: row.nama_subkegiatan ?? "",
    tahun: Number(row.tahun_anggaran),
  }));
  const rekeningResult = await supabase.from("rekening_belanja").select("id,kode_rekening,nama_rekening,aktif").eq("aktif", true);
  const rekeningMap = new Map((rekeningResult.data ?? []).map((row) => [row.id, row]));
  const budgets = (budgetResult.data ?? []).map((row) => ({ id: row.id, kegiatan_id: row.kegiatan_id, pagu_awal: Number(row.pagu_awal ?? 0), kode_rekening: rekeningMap.get(row.rekening_id)?.kode_rekening ?? "", nama_rekening: rekeningMap.get(row.rekening_id)?.nama_rekening ?? "Rekening belanja" }));
  const participantMap = new Map<string,string[]>();
  (participantResult.data ?? []).forEach((row) => participantMap.set(row.perjalanan_id,[...(participantMap.get(row.perjalanan_id) ?? []),row.pegawai_id]));
  const costMap = new Map<string, {bbm:number;tol:number;penginapan:number}>();
  const costRows = (costResult.data ?? []) as { perjalanan_id: string; jenis_biaya: string; nominal: number | string | null }[];
  costRows.forEach((row) => {
    const current = costMap.get(row.perjalanan_id) ?? {bbm:0,tol:0,penginapan:0};
    const amount = Number(row.nominal ?? 0);
    if (row.jenis_biaya === "bbm") current.bbm += amount;
    else if (row.jenis_biaya === "tol") current.tol += amount;
    else if (row.jenis_biaya === "penginapan") current.penginapan += amount;
    costMap.set(row.perjalanan_id,current);
  });
  const drafts = (draftResult.data ?? []).map((row) => ({ ...row, peserta_ids: participantMap.get(row.id) ?? [], ...(costMap.get(row.id) ?? {bbm:0,tol:0,penginapan:0}) }));
  const rates = (rateResult.data ?? []).map((row) => ({ tahun: Number(row.tahun_anggaran), kelompok: row.kelompok_pegawai, provinsi: row.provinsi, nominal: Number(row.nominal), satuan: row.satuan ?? "OH" }));
  const dataError = activityResult.error
    ? "Daftar subkegiatan belum dapat dimuat. Periksa izin akses atau muat ulang halaman."
    : "";

  return (
    <PerjalananShell username={profile.username ?? "Pengguna"} role={profile.role} active="perjalanan">
      <SmartSppdClient activities={activities} budgets={budgets} rates={rates} initialDrafts={drafts} dataError={dataError} />
    </PerjalananShell>
  );
}

