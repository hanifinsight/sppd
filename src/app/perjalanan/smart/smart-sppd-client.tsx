"use client";

import { useMemo, useState } from "react";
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
function shiftDate(value: string, days: number) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const samplePeople = [
  { id: "p1", name: "Contoh Pegawai 1", role: "Analis Kebijakan" },
  { id: "p2", name: "Contoh Pegawai 2", role: "Pengadministrasi Perkantoran" },
  { id: "p3", name: "Contoh Pegawai 3", role: "Pranata Komputer" },
  { id: "p4", name: "Contoh Pegawai 4", role: "Pengelola Program" },
];

export default function SmartSppdClient() {
  const [step, setStep] = useState(0);
  const [activity, setActivity] = useState("");
  const [destination, setDestination] = useState("");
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
  const [participants, setParticipants] = useState<string[]>(["p1"]);
  const [transport, setTransport] = useState("Kendaraan dinas");
  const [showPreview, setShowPreview] = useState(false);

  const filteredPeople = useMemo(() => samplePeople.filter((person) =>
    (person.name + " " + person.role).toLowerCase().includes(query.toLowerCase())
  ), [query]);
  const selectedPeople = samplePeople.filter((person) => participants.includes(person.id));
  const departure = departureMode === "same" ? eventStart : customDeparture;
  const returnDate = returnMode === "same" ? eventEnd : customReturn;
  const invalidEventRange = Boolean(eventStart && eventEnd && eventEnd < eventStart);
  const invalidDeparture = Boolean(departureMode === "different" && eventStart && customDeparture && customDeparture > eventStart);
  const invalidReturn = Boolean(returnMode === "different" && eventEnd && customReturn && customReturn < eventEnd);
  const invalidDateRange = invalidEventRange || invalidDeparture || invalidReturn || Boolean(departure && returnDate && returnDate < departure);
  const scheduleReady = Boolean(destination.trim() && eventStart && eventEnd && departure && returnDate && !invalidDateRange);
  const steps = [
    { title: "Kegiatan", description: "Subkegiatan dan tujuan" },
    { title: "Jadwal", description: "Tanggal dan lokasi" },
    { title: "Peserta", description: "Pilih pegawai" },
    { title: "Pemeriksaan", description: "Tinjau ringkasan" },
  ];

  function chooseTemplate(value: string) {
    setTemplate(value);
    setPurpose(templates.find((item) => item.label === value)?.text ?? "");
  }
  function togglePerson(id: string) {
    setParticipants((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }
  function next() {
    if (step === 0 && !activity.trim()) return;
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
        <div className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">Prototype · Belum terhubung database</div>
      </div>

      <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-900">
        <div className="flex gap-3"><Info size={18} className="mt-0.5 shrink-0" /><div><b>Mode demonstrasi.</b> Isian dan daftar pegawai di halaman ini hanya contoh untuk menguji alur dan tampilan. Belum ada data yang dibaca atau disimpan ke Supabase, dan tidak mengubah perjalanan dinas yang sudah ada.</div></div>
      </div>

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
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Subkegiatan <span className="text-rose-500">*</span></span><input value={activity} onChange={(e) => setActivity(e.target.value)} placeholder="Contoh: Koordinasi pengendalian inflasi daerah" className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Tahun anggaran</span><select className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm"><option>2026</option><option>2027</option></select></label>
              <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Jenis perjalanan</span><select className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm"><option>Luar kota</option><option>Dalam kota</option></select></label>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-500">Pada integrasi nanti, pilihan subkegiatan, tahun anggaran, dan rekening akan diambil dari master kegiatan dan anggaran yang sudah ada.</div>
          </div>}

          {step === 1 && <div className="space-y-5">
            <div><div className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-800"><MapPin size={17} /> Jadwal dan tujuan</div><p className="text-xs text-slate-500">Masukkan informasi pokok perjalanan dinas.</p></div>
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Tempat tujuan <span className="text-rose-500">*</span></span><input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Contoh: Semarang" className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label>
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Lokasi / tempat acara</span><input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Nama instansi atau lokasi kegiatan" className="w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label>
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
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-600">Alat angkut</span><select value={transport} onChange={(e) => setTransport(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm"><option>Kendaraan dinas</option><option>Kendaraan umum</option><option>Kereta api</option><option>Pesawat</option></select></label>
          </div>}

          {step === 2 && <div className="space-y-5">
            <div><div className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-800"><Users size={17} /> Peserta perjalanan</div><p className="text-xs text-slate-500">Pilih lebih dari satu pegawai sekaligus.</p></div>
            <div className="flex flex-wrap items-center gap-2"><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama atau jabatan..." className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500" /><button type="button" onClick={() => setParticipants(samplePeople.map((person) => person.id))} className="rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">Pilih semua</button></div>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {filteredPeople.map((person) => <label key={person.id} className="flex cursor-pointer items-center gap-3 p-3 hover:bg-slate-50"><input type="checkbox" checked={participants.includes(person.id)} onChange={() => togglePerson(person.id)} className="h-4 w-4 accent-emerald-600" /><span className="min-w-0 flex-1"><b className="block text-sm text-slate-700">{person.name}</b><small className="text-xs text-slate-400">{person.role}</small></span>{participants.includes(person.id) && <Check size={16} className="text-emerald-600" />}</label>)}
              {filteredPeople.length === 0 && <div className="p-5 text-center text-sm text-slate-400">Tidak ada hasil pencarian.</div>}
            </div>
            <div className="text-xs text-slate-500">{participants.length} peserta dipilih · daftar ini hanya data contoh</div>
            <button type="button" onClick={() => setParticipants(["p1", "p2"])} className="text-xs font-semibold text-emerald-700 hover:underline">Simulasikan salin peserta perjalanan sebelumnya</button>
          </div>}

          {step === 3 && <div className="space-y-5">
            <div><div className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-800"><CheckCircle2 size={17} /> Periksa rancangan</div><p className="text-xs text-slate-500">Tinjau ringkasan dan susun maksud perjalanan.</p></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3"><small className="text-xs text-slate-400">Tujuan</small><b className="mt-1 block text-sm text-slate-800">{destination || "Belum diisi"}</b></div>
              <div className="rounded-xl bg-slate-50 p-3"><small className="text-xs text-slate-400">Tanggal acara</small><b className="mt-1 block text-sm text-slate-800">{eventStart || "—"} s.d. {eventEnd || "—"}</b><small className="mt-2 block text-xs text-slate-400">Perjalanan dinas</small><b className="mt-1 block text-sm text-slate-800">{departure || "—"} s.d. {returnDate || "—"}</b></div>
              <div className="rounded-xl bg-slate-50 p-3"><small className="text-xs text-slate-400">Subkegiatan</small><b className="mt-1 block text-sm text-slate-800">{activity || "Belum diisi"}</b></div>
              <div className="rounded-xl bg-slate-50 p-3"><small className="text-xs text-slate-400">Peserta</small><b className="mt-1 block text-sm text-slate-800">{participants.length} orang</b></div>
            </div>
            <div className="space-y-2 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900"><WandSparkles size={16} /> Bantuan penyusunan maksud perjalanan</div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{templates.map((item) => <button type="button" key={item.label} onClick={() => chooseTemplate(item.label)} className={`rounded-lg border px-3 py-2 text-xs font-medium ${template === item.label ? "border-emerald-500 bg-white text-emerald-800" : "border-slate-200 bg-white text-slate-600"}`}>{item.label}</button>)}</div>
              <textarea value={purpose} onChange={(e) => setPurpose(e.target.value)} rows={3} className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm leading-6 outline-none focus:border-emerald-500" />
              <p className="text-[11px] text-slate-500">Teks otomatis tetap dapat diedit dan harus diperiksa sebelum digunakan.</p>
            </div>
            <button type="button" onClick={() => setShowPreview((value) => !value)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><FileText size={15} /> {showPreview ? "Tutup" : "Lihat"} pratinjau ringkasan</button>
            {showPreview && <div className="rounded-xl border border-slate-200 p-4 text-sm leading-6 text-slate-600"><b className="text-slate-800">Rancangan maksud perjalanan</b><p className="mt-2">{purpose}</p><p className="mt-2">Acara: {eventStart || "—"} s.d. {eventEnd || "—"}</p><p>Perjalanan dinas: {departure || "—"} s.d. {returnDate || "—"}</p><p>Tujuan: {destination || "—"} · Lokasi: {location || "—"} · Transportasi: {transport}</p><p>Peserta: {selectedPeople.map((person) => person.name).join(", ") || "—"}</p></div>}
          </div>}

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
            <button type="button" onClick={() => setStep((current) => Math.max(0, current - 1))} disabled={step === 0} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 disabled:opacity-30"><ArrowLeft size={15} /> Kembali</button>
            {step < 3 ? <button type="button" onClick={next} disabled={step === 1 && !scheduleReady} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40">Lanjutkan <ArrowRight size={15} /></button> : <button type="button" disabled title="Penyimpanan belum diaktifkan pada prototype" className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg bg-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-500">Simpan rancangan <Check size={15} /></button>}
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
            <p className="mt-3 text-xs leading-5 text-slate-500">Rancangan dapat ditinjau terlebih dahulu. Fitur simpan dan validasi resmi baru diaktifkan setelah tahap integrasi dan pengujian.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
