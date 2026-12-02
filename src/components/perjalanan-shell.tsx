"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { ReactNode } from "react";
import {
  ArrowUpRight, Building2, ChevronDown, LayoutDashboard, Plane,
  Users, Wallet, Settings2, FileText, ChartNoAxesCombined, Menu, X, LogOut, Sparkles
} from "lucide-react";

type Props = {
  username: string;
  role: "admin" | "operator";
  active?: "dashboard" | "perjalanan" | "smart" | "dokumen" | "laporan";
  children: ReactNode;
};

export default function PerjalananShell({ username, role, active = "perjalanan", children }: Props) {
  const isAdmin = role === "admin";
  const pathname = usePathname();
  const router = useRouter();
  const prefetchRoute = (href: string) => () => router.prefetch(href);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError("");
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      setSignOutError("Tidak dapat keluar. Silakan coba lagi.");
      setSigningOut(false);
      return;
    }
    router.replace("/login");
    router.refresh();
  }

  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <main className="app-shell master-app-shell">
      {mobileMenuOpen && (
        <button
          type="button"
          className="mobile-nav-backdrop"
          aria-label="Tutup menu navigasi"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      <aside id="app-sidebar" className={`sidebar${mobileMenuOpen ? " sidebar-open" : ""}`}>
        <Link prefetch={false} onMouseEnter={prefetchRoute("/dashboard")} onTouchStart={prefetchRoute("/dashboard")} href="/dashboard" className="brand master-brand-link">
          <div className="brand-mark">S</div>
          <div><b>SPPD<span>.</span></b><small>SEKRETARIAT DAERAH</small></div>
        </Link>
        <div className="workspace">
          <div className="workspace-icon"><Building2 size={17}/></div>
          <div><b>Sekretariat Daerah</b><small>Kabupaten Pekalongan</small></div>
          <ChevronDown size={15}/>
        </div>
        <div className="nav-group">
          <p>MENU UTAMA</p>
          <Link prefetch={false} className={"nav-item " + (active === "dashboard" ? "active" : "")} href="/dashboard"><LayoutDashboard size={18}/><span>Ringkasan</span></Link>
          <Link prefetch={false} className={"nav-item " + (active === "perjalanan" ? "active" : "")} href="/perjalanan"><Plane size={18}/><span>Perjalanan Dinas</span></Link>
          <Link prefetch={false} className={"nav-item " + (active === "smart" ? "active" : "")} href="/perjalanan/smart"><Sparkles size={18}/><span>Smart SPPD</span><i>BARU</i></Link>
          <Link prefetch={false} className={"nav-item " + (active === "dokumen" ? "active" : "")} href="/dokumen"><FileText size={18}/><span>Dokumen SP & SPPD</span></Link>
          <Link prefetch={false} className={"nav-item " + (active === "laporan" ? "active" : "")} href="/laporan"><ChartNoAxesCombined size={18}/><span>Laporan</span></Link>
        </div>
        {isAdmin && <div className="nav-group">
          <p>ADMINISTRASI</p>
          <Link prefetch={false} className="nav-item" href="/master/bagian"><Building2 size={18}/><span>Master Bagian</span></Link>
          <Link prefetch={false} className="nav-item" href="/pegawai"><Users size={18}/><span>Data Pegawai</span></Link>
          <Link prefetch={false} className="nav-item" href="/pengaturan"><Settings2 size={18}/><span>Pejabat & Pengelola</span></Link>
          <Link prefetch={false} className="nav-item" href="/pengguna"><Users size={18}/><span>Manajemen Pengguna</span></Link>
          <Link prefetch={false} className="nav-item" href="/anggaran"><Wallet size={18}/><span>Kegiatan & Anggaran</span></Link>
          <Link prefetch={false} className="nav-item" href="/laporan"><ChartNoAxesCombined size={18}/><span>Laporan</span></Link>
        </div>}
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">?</div><b>Butuh bantuan?</b>
            <p>Administrasi perjalanan dinas Sekretariat Daerah.</p>
            <a href="mailto:administrator@setda.pekalongankab.go.id">Pusat bantuan <ArrowUpRight size={13}/></a>
          </div>
          <div className="user-mini">
            <div className="avatar">{isAdmin ? "AG" : "SA"}</div>
            <div><b>{username}</b><small>{isAdmin ? "Admin Global" : "Staf Admin"}</small></div>
            <form action="/auth/signout" method="post"><button type="submit" className="logout-button" aria-label="Keluar dari aplikasi" title="Keluar"><LogOut size={15}/><span>Keluar</span></button></form>
          </div>
        </div>
      </aside>
      <section className="main-area">
        <header className="topbar">
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-controls="app-sidebar"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            <span>Menu</span>
          </button>
          <div className="breadcrumb">Workspace <span>/</span> <b>{active === "dashboard" ? "Ringkasan" : active === "dokumen" ? "Dokumen SP & SPPD" : active === "laporan" ? "Laporan" : active === "smart" ? "Smart SPPD" : "Perjalanan Dinas"}</b></div>
          <div className="top-actions"><span className="master-admin-pill">{isAdmin ? "Administrator Global" : "Staf Admin Kegiatan"}</span><div className="profile-menu-wrap"><button type="button" className="top-avatar profile-trigger" aria-label="Menu profil" aria-haspopup="menu" aria-expanded={profileMenuOpen} onClick={() => setProfileMenuOpen((open) => !open)}>{isAdmin ? "AG" : "OP"}</button>{profileMenuOpen && <div className="profile-dropdown" role="menu"><div className="profile-dropdown-label">{username}<small>{isAdmin ? "Administrator Global" : "Staf Admin Kegiatan"}</small></div><button type="button" role="menuitem" onClick={handleSignOut} disabled={signingOut} aria-busy={signingOut}><LogOut size={15}/> {signingOut ? "Keluar..." : "Keluar"}</button>{signOutError && <p className="profile-signout-error" role="alert">{signOutError}</p>}</div>}</div></div>
        </header>
        <div className="content master-content">{children}</div>
      </section>
    </main>
  );
}
