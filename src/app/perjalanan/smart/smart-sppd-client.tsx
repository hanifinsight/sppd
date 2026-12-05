"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, ClipboardList, FileText,
  MapPin, Sparkles, Users, Wallet, WandSparkles, Info, CalendarDays
} from "lucide-react";

const templates = [
  { label: "Koordinasi", text: "Melaksanakan koordinasi terkait pelaksanaan program dan kegiatan perangkat daerah." },
  { label: "Monitoring", text: "Melaksanakan monitoring dan evaluasi terhadap pelaksanaan program dan kegiatan di wilayah tujuan." },
  { label: "Verifikasi", text: "Melaksanakan verifikasi dan klarifikasi data serta dokumen pendukung pelaksanaan kegiatan." },
  { label: "Rapat", text: "Menghadiri rapat koordinasi dan membahas tindak lanjut pelaksanaan kegiatan." },
  { label: "Konsultasi", text: "Melaksanakan konsultasi dan koordinasi teknis terkait pelaksanaan tugas kedinasan." },
];
function formatCurrency(value: number) { return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value); }
function shiftDate(value: string, days: number) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export type ActivityOption = { id: string; bagian_id: string; kode: string; nama: string; tahun: number };
export type EmployeeOption = { id: string; bagian_id: string | null; nama: string; jabatan: string; pangkat_golongan: string; status_kepegawaian: string; nama_bagian: string | null };
type BudgetOption = { id: string; kegiatan_id: string; pagu_awal: number; kode_rekening: string; nama_rekening: string };
type RateOption = { tahun: number; kelompok: string; provinsi: string; nominal: number; satuan: string };
type DraftOption = { id: string; kegiatan_id: string; anggaran_id: string; jenis_perjalanan: string; tanggal_acara_mulai: string; tanggal_acara_selesai: string; lokasi_acara: string; maksud_perjalanan: string; tempat_berangkat: string; tempat_tujuan: string; provinsi_tujuan: string; tanggal_berangkat: string; tanggal_kembali: string; alat_angkut: string; peserta_ids: string[]; bbm: number; tol: number; penginapan: number; created_at: string };

export default function SmartSppdClient({ activities, budgets, rates, initialDrafts, dataError }: { activities: ActivityOption[]; budgets: BudgetOption[]; rates: RateOption[]; initialDrafts: DraftOption[]; dataError: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [activity, setActivity] = useState("");
  const [budgetId, setBudgetId] = useState("");
  const [drafts, setDrafts] = useState(initialDrafts);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [destination, setDestination] = useState("");
  const [province, setProvince] = useState("Jawa Tengah");
  const [location, setLocation] = useState("");
  const [eventStart, setEventStart] = useState("");
  const [eventEnd, setEventEnd] = useState("");
  const [departureMode, setDepartureMode] = useState<"same" | "different">("same");
  const [returnMode, setReturnMode] = useState<"same" | "different">("same");
  const [customDeparture, setCustomDeparture] = useState("");
  const [customReturn, setCustomReturn] = useState("");
  const [template, setTemplate] = useState("Koordinasi");
  const [purpose, setPurpose] = useState(templates[0].text);
  const [query, setQuery] = useState("");
  const [participants, setParticipants] = useState<string[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [employeeLoading, setEmployeeLoading] = useState(false);
  const [employeeError, setEmployeeError] = useState("");
  const [scheduleConflicts, setScheduleConflicts] = useState<Record<string, { start: string; end: string }>>({});
  const [conflictLoading, setConflictLoading] = useState(false);
  const [conflictError, setConflictError] = useState("");
  const [transport, setTransport] = useState("Kendaraan dinas");
  const [bbm, setBbm] = useState("0");
  const [tol, setTol] = useState("0");
  const [penginapan, setPenginapan] = useState("0");
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    let active = true;
    setParticipants([]);
    setEmployees([]);
    setEmployeeError("");
    if (!activity) {
      setEmployeeLoading(false);
      return () => { active = false; };
    }
    setEmployeeLoading(true);
    const supabase = createClient();
    const loadEmployees = async () => {
      try {
        const { data, error } = await supabase.rpc("sppd_daftar_pegawai_peserta", { p_kegiatan_id: activity });
        if (!active) return;
        if (error) {
          setEmployeeError("Daftar pegawai lintas Bagian belum tersedia. Pastikan migrasi direktori peserta sudah diterapkan.");
          return;
        }
        setEmployees((data ?? []) as EmployeeOption[]);
      } catch {
        if (active) setEmployeeError("Daftar pegawai belum dapat dimuat. Coba pilih kembali subkegiatan.");
      } finally {
        if (active) setEmployeeLoading(false);
      }
    };
    void loadEmployees();
    return () => { active = false; };
  }, [activity]);

  const filteredPeople = useMemo(() => employees.filter((person) =>
    (person.nama + " " + person.jabatan + " " + (person.nama_bagian ?? "")).toLowerCase().includes(query.toLowerCase())
  ), [employees, query]);
  const selectedPeople = employees.filter((person) => participants.includes(person.id));
  const selectedActivity = activities.find((item) => item.id === activity);
  const activityBudgets = budgets.filter((item) => item.kegiatan_id === activity);
  const selectedBudget = activityBudgets.find((item) => item.id === budgetId) ?? activityBudgets[0];
  const isInCity = selectedBudget?.kode_rekening === "5.1.02.04.001.00003";
  const yearRates = rates.filter((item) => item.tahun === (selectedActivity?.tahun ?? 0));
  const provinceOptions = [...new Set(yearRates.map((item) => item.provinsi).filter((item) => isInCity ? item === "Dalam Kota" : item !== "Dalam Kota"))].sort((a,b) => a.localeCompare(b,"id"));
  const selectedRates = yearRates.filter((item) => item.provinsi === province);
  useEffect(() => {
    if (isInCity && province !== "Dalam Kota") setProvince("Dalam Kota");
    else if (!isInCity && province === "Dalam Kota") setProvince("Jawa Tengah");
  }, [isInCity, province]);

  const departure = departureMode === "same" ? eventStart : customDeparture;
  const returnDate = returnMode === "same" ? eventEnd : customReturn;
  const invalidEventRange = Boolean(eventStart && eventEnd && eventEnd < eventStart);
  const invalidDeparture = Boolean(departureMode === "different" && eventStart && customDeparture && customDeparture > eventStart);
  const invalidReturn = Boolean(returnMode === "different" && eventEnd && customReturn && customReturn < eventEnd);
  const invalidDateRange = invalidEventRange || invalidDeparture || invalidReturn || Boolean(departure && returnDate && returnDate < departure);
  const scheduleMissing = [!destination.trim() && "Tempat tujuan", !provinceOptions.includes(province) && "Kategori UH/provinsi tujuan", !location.trim() && "Lokasi/tempat acara", !eventStart && "Tanggal acara mulai", !eventEnd && "Tanggal acara selesai", !departure && "Tanggal berangkat", !returnDate && "Tanggal kembali", invalidDateRange && "Urutan tanggal"].filter(Boolean) as string[];
  const scheduleReady = scheduleMissing.length === 0;
  useEffect(() => {
    let active = true;
    setScheduleConflicts({});
    setConflictError("");
    if (!activity || !departure || !returnDate || invalidDateRange) {
      setConflictLoading(false);
      return () => { active = false; };
    }
    setConflictLoading(true);
    const check = async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.rpc("sppd_cek_ketersediaan_pegawai", {
          p_kegiatan_id: activity,
          p_tanggal_berangkat: departure,
          p_tanggal_kembali: returnDate,
          p_perjalanan_id: editingDraftId
        });
        if (error) throw error;
        if (!active) return;
        const conflicts: Record<string, { start: string; end: string }> = {};
        for (const row of (data ?? []) as { pegawai_id: string; tanggal_berangkat: string; tanggal_kembali: string }[]) {
          conflicts[row.pegawai_id] = { start: row.tanggal_berangkat, end: row.tanggal_kembali };
        }
        setScheduleConflicts(conflicts);
      } catch (error) {
        if (active) setConflictError(error instanceof Error ? error.message : "Pemeriksaan benturan jadwal gagal.");
      } finally {
        if (active) setConflictLoading(false);
      }
    };
    void check();
    return () => { active = false; };
  }, [activity, departure, returnDate, editingDraftId, invalidDateRange]);

  const availablePeople = filteredPeople.filter((person) => !scheduleConflicts[person.id] || participants.includes(person.id));

  const steps = [
    { title: "Kegiatan", description: "Subkegiatan dan tujuan" },
    { title: "Jadwal", description: "Tanggal dan lokasi" },
    { title: "Peserta", description: "Pilih pegawai" },
    { title: "Pemeriksaan", description: "Tinjau ringkasan" },
  ];

  function openDraft(draft: DraftOption) {
    setEditingDraftId(draft.id); setActivity(draft.kegiatan_id); setBudgetId(draft.anggaran_id);
    setDestination(draft.tempat_tujuan ?? ""); setLocation(draft.lokasi_acara ?? ""); setProvince(draft.provinsi_tujuan ?? "Jawa Tengah");
    setEventStart(draft.tanggal_acara_mulai ?? ""); setEventEnd(draft.tanggal_acara_selesai ?? "");
    setDepartureMode(draft.tanggal_berangkat === draft.tanggal_acara_mulai ? "same" : "different");
    setReturnMode(draft.tanggal_kembali === draft.tanggal_acara_selesai ? "same" : "different");
    setCustomDeparture(draft.tanggal_berangkat ?? ""); setCustomReturn(draft.tanggal_kembali ?? "");
    setPurpose(draft.maksud_perjalanan ?? ""); setTransport(draft.alat_angkut ?? "Kendaraan dinas");
    setParticipants(draft.peserta_ids ?? []); setBbm(String(draft.bbm ?? 0)); setTol(String(draft.tol ?? 0)); setPenginapan(String(draft.penginapan ?? 0)); setStep(0); setSaveMessage(""); setSaveError("");
  }
  function chooseTemplate(value: string) {
    setTemplate(value);
    setPurpose(templates.find((item) => item.label === value)?.text ?? "");
  }
  function togglePerson(id: string) {
    setParticipants((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }
  async function saveDraft() {
    setSaveError(""); setSaveMessage("");
    if (!selectedActivity) return setSaveError("Pilih subkegiatan terlebih dahulu.");
    if (!selectedBudget) return setSaveError("Subkegiatan ini belum memiliki alokasi anggaran aktif.");
    if (!provinceOptions.includes(province)) return setSaveError("Pilih kategori provinsi sesuai standar uang harian tahun anggaran.");
    if (!purpose.trim()) return setSaveError("Maksud perjalanan wajib diisi.");
    if ([bbm,tol,penginapan].some((value) => !Number.isFinite(Number(value)) || Number(value) < 0)) return setSaveError("Biaya BBM, tol, dan penginapan harus berupa angka nol atau lebih.");
    if (!eventStart || !eventEnd || !departure || !returnDate || !scheduleReady) return setSaveError("Lengkapi jadwal, asal, tujuan, lokasi acara, dan provinsi tujuan.");
    if (departure > eventStart || returnDate < eventEnd || returnDate < departure) return setSaveError("Rentang tanggal perjalanan tidak sesuai dengan tanggal acara.");
    if (participants.length === 0) return setSaveError("Pilih minimal satu peserta.");
    const travelYear = Number(departure.slice(0,4));
    if (Number(returnDate.slice(0,4)) !== travelYear) return setSaveError("Perjalanan dinas tidak boleh melintasi tahun anggaran.");
    if (selectedActivity.tahun !== travelYear) return setSaveError(`Tahun anggaran subkegiatan (${selectedActivity.tahun}) tidak sesuai dengan tahun perjalanan (${travelYear}).`);
    if (employeeLoading || employeeError) return setSaveError("Daftar pegawai belum siap. Muat ulang atau pilih kembali subkegiatan.");
    if (participants.some((id) => !employees.some((person) => person.id === id))) return setSaveError("Ada peserta yang tidak lagi aktif atau tidak ditemukan di master pegawai.");
    setSaveBusy(true);
    try {
      const supabase = createClient();
      const { data: conflicts, error: conflictError } = await supabase.rpc("sppd_cek_ketersediaan_pegawai", { p_kegiatan_id: activity, p_tanggal_berangkat: departure, p_tanggal_kembali: returnDate, p_perjalanan_id: editingDraftId });
      if (conflictError) throw new Error("Pemeriksaan jadwal gagal: " + conflictError.message);
      const conflict = (conflicts ?? []).find((row: {pegawai_id:string}) => participants.includes(row.pegawai_id));
      if (conflict) {
        const person = employees.find((row) => row.id === conflict.pegawai_id);
        throw new Error(`${person?.nama ?? "Peserta"} sudah memiliki perjalanan dinas yang bertumpang tindih (${conflict.tanggal_berangkat} s.d. ${conflict.tanggal_kembali}).`);
      }
      const payload = {
        perjalanan: { kegiatan_id: activity, anggaran_id: selectedBudget.id,
          jenis_perjalanan: selectedBudget.kode_rekening === "5.1.02.04.001.00003" ? "dalam_kota" : "luar_kota",
          nomor_undangan: "", tanggal_undangan: "", tanggal_acara_mulai: eventStart, tanggal_acara_selesai: eventEnd,
          lokasi_acara: location.trim(), maksud_perjalanan: purpose.trim(), tempat_berangkat: "Kajen, Kabupaten Pekalongan",
          tempat_tujuan: destination.trim(), provinsi_tujuan: province, tanggal_berangkat: departure,
          tanggal_kembali: returnDate, alat_angkut: transport },
        peserta: participants.map((pegawai_id) => ({pegawai_id})), pengikut: [], biaya: {bbm:Number(bbm || 0),tol:Number(tol || 0),penginapan:Number(penginapan || 0)}
      };
      const { data, error } = await supabase.rpc("sppd_simpan_draft", { p_payload: payload, p_perjalanan_id: editingDraftId });
      if (error) throw new Error(error.message);
      const id = String(data);
      const { data: validation, error: validationError } = await supabase.rpc("sppd_validasi_draft", { p_perjalanan_id: id });
      if (validationError) throw new Error("Draf tersimpan, tetapi pemeriksaan resmi gagal dijalankan: " + validationError.message);
      const saved: DraftOption = { id, kegiatan_id:activity, anggaran_id:selectedBudget.id, jenis_perjalanan:payload.perjalanan.jenis_perjalanan,
        tanggal_acara_mulai:eventStart,tanggal_acara_selesai:eventEnd,lokasi_acara:location,maksud_perjalanan:purpose,
        tempat_berangkat:"Kajen, Kabupaten Pekalongan",tempat_tujuan:destination,provinsi_tujuan:province,
        tanggal_berangkat:departure,tanggal_kembali:returnDate,alat_angkut:transport,peserta_ids:participants,bbm:Number(bbm || 0),tol:Number(tol || 0),penginapan:Number(penginapan || 0),created_at:new Date().toISOString() };
      setDrafts((current) => [saved,...current.filter((item) => item.id !== id)]);
      setEditingDraftId(id);
      const validationErrors = Array.isArray(validation?.errors) ? validation.errors as string[] : [];
      const validationWarnings = Array.isArray(validation?.warnings) ? validation.warnings as string[] : [];
      if (validation?.valid === true) setSaveMessage("Draf berhasil disimpan dan lolos validasi resmi. Mengarahkan kembali ke daftar pengajuan...");
      else setSaveMessage("Draf berhasil disimpan. Catatan validasi: " + (validationErrors.join("; ") || "Periksa kembali data perjalanan.") + (validationWarnings.length ? " Peringatan: " + validationWarnings.join("; ") : "") + " Mengarahkan kembali ke daftar pengajuan.");
      router.push("/perjalanan");
    } catch (error) { setSaveError(error instanceof Error ? error.message : "Draf gagal disimpan."); }
    finally { setSaveBusy(false); }
  }
  function next() {
    if (step === 0 && !activity) return;
    if (step === 1 && !scheduleReady) return;
    if (step === 2 && participants.length === 0) return;
    setStep((current) => Math.min(3, current + 1));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            <Sparkles size={15} /> Asisten perjalanan dinas
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Smart SPPD</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">Buat rancangan perjalanan dinas melalui langkah yang lebih ringkas dan terarah.</p>
        </div>
        <div className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">Master subkegiatan terhubung · Baca saja</div>
      </div>

      <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-900">
        <div className="flex gap-3"><Info size={18} className="mt-0.5 shrink-0" /><div><b>Smart SPPD.</b> Rancangan disimpan melalui RPC resmi aplikasi dengan status draft. Penyimpanan tidak menerbitkan SP atau SPPD.</div></div>{dataError && <p role="alert" className="mt-2 text-xs text-rose-700">{dataError}</p>}
      </div>

      {drafts.length > 0 && <section className="rounded-xl border border-slate-200 bg-white p-4"><div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold text-slate-800">Draf tersimpan</h2><span className="text-xs text-slate-500">{drafts.length} rancangan</span></div><div className="grid gap-2 sm:grid-cols-2">{drafts.map((draft) => <button type="button" key={draft.id} onClick={() => openDraft(draft)} className={`rounded-lg border p-3 text-left hover:border-emerald-400 ${editingDraftId === draft.id ? "border-emerald-500 bg-emerald-50" : "border-slate-200"}`}><b className="block text-sm text-slate-800">{draft.tempat_tujuan || "Tujuan belum diisi"}</b><span className="mt-1 block text-xs text-slate-500">{draft.tanggal_berangkat} s.d. {draft.tanggal_kembali} · {draft.peserta_ids.length} peserta</span><span className="mt-2 block text-[11px] font-semibold text-emerald-700">Buka dan edit draf</span></button>)}</div></section>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-7 grid grid-cols-4 gap-2">
            {steps.map((item, index) => (
              <button key={item.title} type="button" onClick={() => index < step && setStep(index)} className="group text-left disabled:cursor-default" disabled={index > step}>
                <div className={`mb-2 h-1.5 rounded-full ${index <= step ? "bg-emerald-600" : "bg-slate-100"}`} />
                <div className={`text-xs font-semibold ${index === step ? "text-emerald-700" : index < step ? "text-slate-700" : "text-slate-400"}`}>{index + 1}. {item.title}</div>
                <div className="mt-1 hidden text-[11px] text-slate-400 sm:block">{item.description}</div>
              </button>
            ))}
          </div>

          {step === 0 && <div className="space-y-5">
            <div><div className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-800"><ClipboardList size={17} /> Informasi kegiatan</div><p className="text-xs text-slate-500">Tentukan kegiatan yang menjadi sumber pembiayaan perjalanan.</p></div>
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Subkegiatan <span className="text-rose-500">*</span></span><select value={activity} onChange={(e) => { setActivity(e.target.value); setBudgetId(""); setProvince("Jawa Tengah"); }} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"><option value="">Pilih subkegiatan...</option>{activities.map((item) => <option key={item.id} value={item.id}>{item.tahun} · {item.kode} · {item.nama}</option>)}</select>{activities.length === 0 && <span className="text-xs text-amber-700">Belum ada subkegiatan aktif yang dapat diakses.</span>}</label>
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Tahun anggaran</span><input readOnly value={selectedActivity?.tahun ?? ""} placeholder="Otomatis dari subkegiatan" className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm" /></label>
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Rekening / alokasi anggaran <span className="text-rose-500">*</span></span><select value={budgetId || selectedBudget?.id || ""} onChange={(e) => setBudgetId(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm"><option value="">Pilih anggaran...</option>{activityBudgets.map((item) => <option key={item.id} value={item.id}>{item.nama_rekening} · Pagu awal Rp{item.pagu_awal.toLocaleString("id-ID")}</option>)}</select>{activity && activityBudgets.length === 0 && <span className="text-xs text-rose-700">Belum ada anggaran aktif untuk subkegiatan ini.</span>}</label>
          </div>}

          {step === 1 && <div className="space-y-5">
            <div><div className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-800"><MapPin size={17} /> Jadwal dan tujuan</div><p className="text-xs text-slate-500">Masukkan informasi pokok perjalanan dinas.</p></div>
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Tempat tujuan <span className="text-rose-500">*</span></span><input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Contoh: Semarang" className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label>
            <div className="space-y-2"><label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Kategori UH / provinsi tujuan <span className="text-rose-500">*</span></span><select value={provinceOptions.includes(province) ? province : ""} disabled={isInCity} onChange={(e) => setProvince(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm"><option value="">Pilih kategori sesuai standar UH...</option>{provinceOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select><span className="text-[11px] text-slate-500">{isInCity ? "Kategori Dalam Kota mengikuti rekening perjalanan dinas dalam kota." : "Pilih provinsi tujuan sesuai daftar tarif uang harian tahun anggaran."}</span></label>{selectedRates.length > 0 && <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 p-3"><div className="mb-2 text-xs font-semibold text-emerald-900">Standar uang harian · {province} · TA {selectedActivity?.tahun}</div><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{["I","II","III","IV"].map((group) => { const rate = selectedRates.find((item) => item.kelompok.toUpperCase() === group); return <div key={group} className="rounded-md bg-white p-2"><div className="text-[10px] text-slate-500">Golongan {group}</div><div className="text-xs font-semibold text-slate-800">{rate ? formatCurrency(rate.nominal) : "—"}</div></div>; })}</div></div>}{provinceOptions.length === 0 && <p className="text-xs text-rose-700">Tarif UH untuk tahun anggaran dan kategori rekening ini belum tersedia.</p>}</div>
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Lokasi / tempat acara <span className="text-rose-500">*</span></span><input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Nama instansi atau lokasi kegiatan" className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label>
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="mb-3 text-sm font-semibold text-slate-800">Tanggal pelaksanaan acara</div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Acara mulai <span className="text-rose-500">*</span></span><input type="date" value={eventStart} onChange={(e) => setEventStart(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm" /></label>
                <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Acara selesai <span className="text-rose-500">*</span></span><input type="date" min={eventStart || undefined} value={eventEnd} onChange={(e) => setEventEnd(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm" /></label>
              </div>
            </div>
            <div className="space-y-4 rounded-xl border border-slate-200 p-4">
              <div className="text-sm font-semibold text-slate-800">Tanggal perjalanan dinas</div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-600">Tanggal berangkat</div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setDepartureMode("same")} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${departureMode === "same" ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-600"}`}>Sama dengan acara</button>
                  <button type="button" onClick={() => { setDepartureMode("different"); if (!customDeparture && eventStart) setCustomDeparture(shiftDate(eventStart, -1)); }} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${departureMode === "different" ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-600"}`}>Berangkat lebih awal</button>
                </div>
                {departureMode === "same" ? <p className="text-xs text-slate-500">Berangkat pada {eventStart || "tanggal mulai acara"}.</p> : <label className="block space-y-1.5"><span className="text-xs text-slate-600">Pilih tanggal berangkat</span><input type="date" value={customDeparture} max={eventStart || undefined} onChange={(e) => setCustomDeparture(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm" /></label>}
              </div>
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <div className="text-xs font-semibold text-slate-600">Tanggal kembali</div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setReturnMode("same")} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${returnMode === "same" ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-600"}`}>Sama dengan acara</button>
                  <button type="button" onClick={() => { setReturnMode("different"); if (!customReturn && eventEnd) setCustomReturn(shiftDate(eventEnd, 1)); }} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${returnMode === "different" ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-600"}`}>Pulang setelah acara</button>
                </div>
                {returnMode === "same" ? <p className="text-xs text-slate-500">Kembali pada {eventEnd || "tanggal selesai acara"}.</p> : <label className="block space-y-1.5"><span className="text-xs text-slate-600">Pilih tanggal kembali</span><input type="date" value={customReturn} min={eventEnd || undefined} onChange={(e) => setCustomReturn(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm" /></label>}
              </div>
            </div>
            {invalidDateRange ? <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{invalidEventRange ? "Tanggal selesai acara tidak boleh lebih awal dari tanggal mulai acara." : invalidDeparture ? "Tanggal berangkat harus sama dengan atau lebih awal dari tanggal mulai acara." : invalidReturn ? "Tanggal kembali harus sama dengan atau setelah tanggal selesai acara." : "Tanggal kembali tidak boleh lebih awal daripada tanggal berangkat."}</p> : <p className="text-xs text-slate-500">Tanggal perjalanan dapat disamakan dengan tanggal acara atau disesuaikan untuk mengakomodasi waktu tempuh.</p>}
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Alat angkut</span><select value={transport} onChange={(e) => setTransport(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm"><option>Kendaraan dinas</option><option>Kendaraan pribadi</option><option>Kendaraan umum</option></select></label>
          </div>}

          {step === 2 && <div className="space-y-5">
            <div><div className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-800"><Users size={17} /> Peserta perjalanan</div><p className="text-xs text-slate-500">Peserta dapat berasal dari Bagian mana pun. Sistem tetap memeriksa status aktif dan benturan jadwal.</p></div>
            <div className="flex flex-wrap items-center gap-2"><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama atau jabatan..." className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" /><button type="button" onClick={() => setParticipants(availablePeople.map((person) => person.id))} disabled={employeeLoading || conflictLoading || Boolean(conflictError) || availablePeople.length === 0} className="rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40">{conflictLoading ? "Memeriksa jadwal..." : "Pilih semua tersedia"}</button></div>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {employeeLoading ? <div className="p-5 text-center text-sm text-slate-400">Memuat daftar pegawai dari seluruh Bagian...</div> : filteredPeople.map((person) => <label key={person.id} className={`flex items-center gap-3 p-3 ${scheduleConflicts[person.id] ? "cursor-not-allowed bg-rose-50/60 opacity-70" : "cursor-pointer hover:bg-slate-50"}`}><input type="checkbox" checked={participants.includes(person.id)} disabled={Boolean(scheduleConflicts[person.id]) || conflictLoading || Boolean(conflictError)} onChange={() => togglePerson(person.id)} className="h-4 w-4 accent-emerald-600 disabled:cursor-not-allowed" /><span className="min-w-0 flex-1"><b className="block text-sm text-slate-700">{person.nama}</b><small className="text-xs text-slate-400">{person.nama_bagian || "Bagian belum diisi"} · {person.jabatan || person.pangkat_golongan || person.status_kepegawaian}</small>{scheduleConflicts[person.id] && <small className="mt-1 block text-xs font-medium text-rose-700">Sudah ditugaskan {scheduleConflicts[person.id].start} s.d. {scheduleConflicts[person.id].end}</small>}</span>{participants.includes(person.id) && <Check size={16} className="text-emerald-600" />}</label>)}
              {!employeeLoading && filteredPeople.length === 0 && <div className="p-5 text-center text-sm text-slate-400">{employeeError || (activity ? "Tidak ada pegawai aktif yang cocok." : "Pilih subkegiatan terlebih dahulu.")}</div>}
            </div>
            <div className="text-xs text-slate-500">{participants.length} peserta dipilih dari master pegawai aktif lintas Bagian.</div>{employeeError && <p role="alert" className="text-xs text-rose-700">{employeeError}</p>}{conflictError && <p role="alert" className="text-xs text-rose-700">Tidak dapat memastikan ketersediaan pegawai: {conflictError}. Pemilihan peserta dinonaktifkan sampai pemeriksaan berhasil.</p>}{conflictLoading && <p className="text-xs text-slate-500">Sedang memeriksa benturan jadwal berdasarkan tanggal perjalanan...</p>}
          </div>}

          {step === 3 && <div className="space-y-5">
            <div><div className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-800"><CheckCircle2 size={17} /> Periksa rancangan</div><p className="text-xs text-slate-500">Tinjau ringkasan dan susun maksud perjalanan.</p></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3"><small className="text-xs text-slate-400">Tujuan</small><b className="mt-1 block text-sm text-slate-800">{destination || "Belum diisi"}</b></div>
              <div className="rounded-xl bg-slate-50 p-3"><small className="text-xs text-slate-400">Tanggal acara</small><b className="mt-1 block text-sm text-slate-800">{eventStart || "—"} s.d. {eventEnd || "—"}</b><small className="mt-2 block text-xs text-slate-400">Perjalanan dinas</small><b className="mt-1 block text-sm text-slate-800">{departure || "—"} s.d. {returnDate || "—"}</b></div>
              <div className="rounded-xl bg-slate-50 p-3"><small className="text-xs text-slate-400">Subkegiatan</small><b className="mt-1 block text-sm text-slate-800">{selectedActivity ? `${selectedActivity.kode} · ${selectedActivity.nama} (${selectedActivity.tahun})` : "Belum dipilih"}</b></div>
              <div className="rounded-xl bg-slate-50 p-3"><small className="text-xs text-slate-400">Peserta</small><b className="mt-1 block text-sm text-slate-800">{participants.length} orang</b></div>
              <div className="rounded-xl bg-slate-50 p-3"><small className="text-xs text-slate-400">Rekening / anggaran</small><b className="mt-1 block text-sm text-slate-800">{selectedBudget?.nama_rekening ?? "Belum dipilih"}</b><small className="mt-1 block text-xs text-slate-500">Pagu awal {selectedBudget ? formatCurrency(selectedBudget.pagu_awal) : "—"}</small></div>
              <div className="rounded-xl bg-slate-50 p-3"><small className="text-xs text-slate-400">Kategori tarif UH</small><b className="mt-1 block text-sm text-slate-800">{province}</b><small className="mt-1 block text-xs text-slate-500">Tarif disesuaikan dengan golongan peserta dan tahun anggaran</small></div>
            </div>
            <div className="space-y-2 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900"><WandSparkles size={16} /> Bantuan penyusunan maksud perjalanan</div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{templates.map((item) => <button type="button" key={item.label} onClick={() => chooseTemplate(item.label)} className={`rounded-lg border px-3 py-2 text-xs font-medium ${template === item.label ? "border-emerald-500 bg-white text-emerald-800" : "border-slate-200 bg-white text-slate-600"}`}>{item.label}</button>)}</div>
              <textarea value={purpose} onChange={(e) => setPurpose(e.target.value)} rows={3} className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm leading-6 outline-none focus:border-emerald-500" />
              <p className="text-[11px] text-slate-500">Teks otomatis tetap dapat diedit dan harus diperiksa sebelum digunakan.</p>
            </div>
            <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
              <div><h3 className="text-sm font-bold text-slate-800">Perkiraan biaya perjalanan</h3><p className="mt-1 text-xs text-slate-500">Masukkan estimasi biaya tambahan. Nilai ini tersimpan pada draf dan masih dapat diubah.</p></div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">BBM (Rp)</span><input type="number" min="0" step="1000" value={bbm} onChange={(e) => setBbm(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" placeholder="0" /></label>
                <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Tol (Rp)</span><input type="number" min="0" step="1000" value={tol} onChange={(e) => setTol(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" placeholder="0" /></label>
                <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Penginapan (Rp)</span><input type="number" min="0" step="1000" value={penginapan} onChange={(e) => setPenginapan(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" placeholder="0" /></label>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3 text-xs"><span className="text-slate-500">Total biaya tambahan</span><b className="text-slate-800">{formatCurrency(Number(bbm || 0)+Number(tol || 0)+Number(penginapan || 0))}</b></div>
            </section>
            <button type="button" onClick={() => setShowPreview((value) => !value)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><FileText size={15} /> {showPreview ? "Tutup" : "Lihat"} pratinjau ringkasan</button>
            {showPreview && <div className="rounded-xl border border-slate-200 p-4 text-sm leading-6 text-slate-600"><b className="text-slate-800">Rancangan maksud perjalanan</b><p className="mt-2">{purpose}</p><p className="mt-2">Acara: {eventStart || "—"} s.d. {eventEnd || "—"}</p><p>Perjalanan dinas: {departure || "—"} s.d. {returnDate || "—"}</p><p>Tujuan: {destination || "—"} · Lokasi: {location || "—"} · Transportasi: {transport}</p><p>Peserta: {selectedPeople.map((person) => person.nama).join(", ") || "—"}</p></div>}
          </div>}

          {saveError && <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{saveError}</p>}{saveMessage && <p role="status" className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{saveMessage}</p>}
          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
            <button type="button" onClick={() => setStep((current) => Math.max(0, current - 1))} disabled={step === 0} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 disabled:opacity-30"><ArrowLeft size={15} /> Kembali</button>
            {step < 3 ? <button type="button" onClick={next} disabled={(step === 0 && (!activity || !selectedBudget)) || (step === 1 && !scheduleReady) || (step === 2 && (employeeLoading || participants.length === 0))} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40">Lanjutkan <ArrowRight size={15} /></button> : <button type="button" onClick={saveDraft} disabled={saveBusy || !selectedBudget || !scheduleReady || participants.length === 0} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40">{saveBusy ? "Menyimpan..." : editingDraftId ? "Perbarui draf" : "Simpan rancangan"} <Check size={15} /></button>}
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800"><Sparkles size={17} className="text-emerald-600" /> Yang akan dipermudah</div>
            <ul className="space-y-3 text-xs leading-5 text-slate-600">
              <li className="flex gap-2"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600" /> Pemilihan banyak peserta dalam satu langkah.</li>
              <li className="flex gap-2"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600" /> Salin peserta dari perjalanan sebelumnya.</li>
              <li className="flex gap-2"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600" /> Templat maksud perjalanan yang bisa diedit.</li>
              <li className="flex gap-2"><CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600" /> Pemeriksaan dan pratinjau sebelum penyimpanan.</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800"><CalendarDays size={17} /> Ringkasan progres</div>
            <div className="mb-2 flex items-center justify-between text-xs text-slate-500"><span>Langkah selesai</span><b className="text-slate-700">{step}/3</b></div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${(step / 3) * 100}%` }} /></div>
            <p className="mt-3 text-xs leading-5 text-slate-500">Kategori UH mengikuti rekening dan tarif provinsi pada tahun anggaran. Rancangan disimpan sebagai draf dan belum menerbitkan dokumen SP/SPPD.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
