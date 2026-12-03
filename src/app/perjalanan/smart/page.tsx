import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PerjalananShell from "@/components/perjalanan-shell";
import SmartSppdClient, { type ActivityOption, type EmployeeOption } from "./smart-sppd-client";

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

  const [activityResult, employeeResult] = await Promise.all([
    supabase.from("kegiatan")
      .select("id,bagian_id,kode_subkegiatan,nama_subkegiatan,tahun_anggaran,aktif")
      .eq("aktif", true)
      .order("tahun_anggaran", { ascending: false })
      .order("nama_subkegiatan", { ascending: true }),
    supabase.from("pegawai")
      .select("id,bagian_id,nama,nip,status_kepegawaian,pangkat_golongan,jabatan,aktif")
      .eq("aktif", true)
      .order("nama", { ascending: true }),
  ]);

  const activities: ActivityOption[] = (activityResult.data ?? []).map((row) => ({
    id: row.id,
    bagian_id: row.bagian_id,
    kode: row.kode_subkegiatan ?? "",
    nama: row.nama_subkegiatan ?? "",
    tahun: Number(row.tahun_anggaran),
  }));
  const employees: EmployeeOption[] = (employeeResult.data ?? []).map((row) => ({
    id: row.id,
    nama: row.nama ?? "",
    nip: row.nip ?? "",
    jabatan: row.jabatan ?? "",
    pangkat_golongan: row.pangkat_golongan ?? "",
    status_kepegawaian: row.status_kepegawaian ?? "",
    bagian_id: row.bagian_id,
  }));
  const dataError = activityResult.error || employeeResult.error
    ? "Data master belum dapat dimuat seluruhnya. Periksa izin akses atau muat ulang halaman."
    : "";

  return (
    <PerjalananShell username={profile.username ?? "Pengguna"} role={profile.role} active="smart">
      <SmartSppdClient activities={activities} employees={employees} dataError={dataError} />
    </PerjalananShell>
  );
}
