"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

// Daftar Divisi
const divisiOptions = [
  "Badan Pengurus Harian",
  "Lembaga Advokasi",
  "Lembaga Minat Bakat",
  "Departemen Kaderisasi",
  "Departemen HUBEKSOS",
  "Departemen DIKMAS",
  "Departemen BISMIT",
  "Departemen DOKOMINFO",
  "Departemen PO",
];

export default function PengurusPage() {
  const [activeTab, setActiveTab] = useState("semua");
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // SIMULASI HAK AKSES
  const currentUserRole = "ketua"; 

  // State untuk form
  const [nama, setNama] = useState("");
  const [nim, setNim] = useState("");
  const [divisi, setDivisi] = useState("");
  const [jabatan, setJabatan] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // State untuk Edit
  const [editId, setEditId] = useState<string | null>(null);

  // State untuk menampung data dari database
  const [listPengurus, setListPengurus] = useState<any[]>([]);

    // State untuk pencarian
  const [searchQuery, setSearchQuery] = useState("");

  // Fungsi untuk mengambil data dari tabel profiles
  const fetchPengurus = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("divisi", { ascending: true, nullsFirst: false })       
      .order("full_name", { ascending: true, nullsFirst: false });   

    if (error) {
      console.error("Gagal mengambil data:", error);
      toast.error("Gagal memuat data pengurus.");
    } else if (data) {
      setListPengurus(data);
    }
  };

  // Jalankan fetchPengurus saat halaman dimuat
  useEffect(() => {
    fetchPengurus();
  }, []);

  // Fungsi untuk mereset form dan menutup modal
  const closeModalAndReset = () => {
    setIsModalOpen(false);
    setEditId(null);
    setNama(""); setNim(""); setDivisi(""); setJabatan("");
  };

  // Fungsi untuk menghapus data (Dengan Toast Konfirmasi)
  const handleHapus = async (id: string, nama: string) => {
    toast(`Hapus data ${nama}?`, {
      description: "Tindakan ini tidak bisa dibatalkan.",
      action: {
        label: "Hapus",
        onClick: async () => {
          try {
            const { error } = await supabase.from("profiles").delete().eq("id", id);
            if (error) throw error;
            
            setListPengurus((prevList) => prevList.filter((item) => item.id !== id));
            toast.success("Data berhasil dihapus!");
          } catch (error: any) {
            toast.error("Gagal menghapus data: " + error.message);
          }
        },
      },
      cancel: {
        label: "Batal",
        onClick: () => {},
      },
    });
  };

  // Fungsi untuk membuka modal edit dan mengisi form
  const handleEditKlik = (pengurus: any) => {
    setNama(pengurus.full_name || "");
    setNim(pengurus.nim || "");
    setDivisi(pengurus.divisi || "");
    setJabatan(pengurus.jabatan || "");
    setEditId(pengurus.id);
    setIsModalOpen(true);
  };

  // Fungsi untuk menyimpan data (Tambah / Edit)
  const handleSimpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // --- LOGIKA JIKA SEDANG EDIT ---
      if (editId) {
        const { error } = await supabase
          .from("profiles")
          .update({
            full_name: nama,
            nim: nim,
            divisi: divisi,
            jabatan: jabatan,
          })
          .eq("id", editId);

        if (error) throw error;
        toast.success("Data berhasil diperbarui!");
      } 
      // --- LOGIKA JIKA SEDANG TAMBAH BARU ---
      else {
        const isDPO = divisi === "Departemen PO";
        const isBPH = divisi === "Badan Pengurus Harian";
        const harusPunyaAkun = isDPO || isBPH;

        if (harusPunyaAkun) {
          // Buat Akun Login
          const safeUsername = nama.toLowerCase().replace(/[^a-z0-9]/g, ""); 
          const emailPalsu = `${safeUsername}${Math.floor(Math.random() * 1000)}@dposync.com`;
          const passwordDefault = "dposync123"; 

          const { data: authData, error: authError } = await supabase.auth.signUp({
            email: emailPalsu,
            password: passwordDefault,
          });

          if (authError) throw authError;

          if (authData.user) {
            const { error: profileError } = await supabase.from("profiles").insert([
              {
                id: authData.user.id,
                username: safeUsername,
                full_name: nama,
                nim: nim,
                divisi: divisi,
                jabatan: jabatan,
                role: isDPO ? "pengurus_dpo" : "bph",
              },
            ]);
            if (profileError) throw profileError;
            toast.success(`Berhasil menambahkan ${nama}!`, {
              description: `Akun Login: ${safeUsername} | Password: ${passwordDefault}`,
            });
          }
        } else {
          // Hanya Simpan Profil (Tanpa Akun)
          const idAcak = crypto.randomUUID();
          const { error: profileError } = await supabase.from("profiles").insert([
            {
              id: idAcak,
              username: null, 
              full_name: nama,
              nim: nim,
              divisi: divisi,
              jabatan: jabatan,
              role: "anggota_biasa",
            },
          ]);

          if (profileError) throw profileError;
          toast.success(`Berhasil menambahkan ${nama} ke Data Pengurus.`);
        }
      }

      closeModalAndReset();
      fetchPengurus();

    } catch (error: any) {
      toast.error("Gagal menyimpan", { description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter data berdasarkan Tab
    // Filter data berdasarkan Tab dan Pencarian
  const filteredPengurus = listPengurus.filter((p) => {
    // 1. Cek apakah cocok dengan Tab yang dipilih
    const matchTab = activeTab === "dpo" ? p.divisi === "Departemen PO" : true;
    
    // 2. Cek apakah cocok dengan teks pencarian (Nama atau NIM)
    const matchSearch = 
      (p.full_name?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
      (p.nim?.toLowerCase() || "").includes(searchQuery.toLowerCase());

    // Tampilkan data jika cocok dengan Tab DAN cocok dengan Pencarian
    return matchTab && matchSearch;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500 pb-24">
      
      {/* HEADER HALAMAN */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight">Data Pengurus</h1>
            <span className="bg-blue-100/80 text-blue-800 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider backdrop-blur-sm">
              Periode 2025/2026
            </span>
          </div>
          <p className="text-slate-500 text-sm">Direktori lengkap seluruh pengurus HIMASANTIKA.</p>
        </div>
        
        {/* TOMBOL TAMBAH PENGURUS */}
        {activeTab === "semua" && currentUserRole === "ketua" && (
          <button 
            onClick={() => {
              closeModalAndReset();
              setIsModalOpen(true);
            }}
            className="group relative inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white transition-all duration-300 bg-[#0a192f] rounded-full hover:bg-blue-900 hover:shadow-[0_0_20px_rgba(30,58,138,0.4)] hover:-translate-y-0.5 active:translate-y-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-4 h-4 transition-transform duration-300 group-hover:rotate-90">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Tambah Pengurus
          </button>
        )}
      </div>

      {/* KARTU UTAMA TABEL (Efek Kaca) */}
      <div className="bg-white/60 backdrop-blur-2xl rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] border border-white/80 overflow-hidden relative z-10">
        
        {/* Navigasi Tab & Search */}
        <div className="p-5 border-b border-white/50 flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/40">
          <div className="flex space-x-1 bg-slate-200/50 p-1 rounded-xl w-full sm:w-auto backdrop-blur-sm">
            <button 
              onClick={() => setActiveTab("semua")}
              className={`px-5 py-2 text-sm font-bold rounded-lg transition-all duration-300 ${activeTab === "semua" ? "bg-white text-[#0a192f] shadow-sm" : "text-slate-600 hover:text-slate-800"}`}
            >
              Semua Pengurus
            </button>
            <button 
              onClick={() => setActiveTab("dpo")}
              className={`px-5 py-2 text-sm font-bold rounded-lg transition-all duration-300 ${activeTab === "dpo" ? "bg-white text-[#0a192f] shadow-sm" : "text-slate-600 hover:text-slate-800"}`}
            >
              Pengurus DPO
            </button>
          </div>

          <div className="relative w-full sm:w-72 group">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-700 group-focus-within:text-blue-800 transition-colors">
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
</div>
                        <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau NIM..." 
              className="w-full pl-10 pr-4 py-2.5 bg-white/70 backdrop-blur-sm text-sm text-slate-900 border border-white/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0a192f] focus:border-transparent transition-all shadow-sm"
            />
          </div>
        </div>

        {/* ISI KONTEN TABEL */}
        <div className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/40 border-b border-white/50 text-xs uppercase tracking-wider text-slate-500 backdrop-blur-sm">
                <th className="px-6 py-4 font-bold">Nama Lengkap</th>
                <th className="px-6 py-4 font-bold">NIM</th>
                <th className="px-6 py-4 font-bold">Divisi</th>
                <th className="px-6 py-4 font-bold">Jabatan</th>
                <th className="px-6 py-4 font-bold text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/40">
              {filteredPengurus.length > 0 ? (
                filteredPengurus.map((pengurus) => (
                  <tr key={pengurus.id} className="hover:bg-white/50 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xs shadow-sm">
                          {pengurus.full_name?.substring(0, 2).toUpperCase() || "??"}
                        </div>
                        <span className="font-bold text-slate-800">{pengurus.full_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-600">{pengurus.nim || "-"}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      <span className="bg-white/80 text-slate-700 px-3 py-1 rounded-md text-xs font-bold border border-white/50 shadow-sm">
                        {pengurus.divisi}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-600">{pengurus.jabatan || "-"}</td>
                    <td className="px-6 py-4 text-center">
                      {currentUserRole === "ketua" ? (
                        <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => handleEditKlik(pengurus)}
                            className="p-2 text-blue-600 bg-blue-50/80 hover:bg-blue-100 rounded-lg transition-colors shadow-sm" title="Edit"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" /></svg>
                          </button>
                          <button 
                            onClick={() => handleHapus(pengurus.id, pengurus.full_name)}
                            className="p-2 text-red-600 bg-red-50/80 hover:bg-red-100 rounded-lg transition-colors shadow-sm" title="Hapus"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Read-only</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                    Belum ada data pengurus untuk tab ini. Silakan tambah data baru.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* POPUP MODAL TAMBAH / EDIT PENGURUS */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#0a192f]/60 backdrop-blur-md transition-opacity" onClick={closeModalAndReset}></div>
          
          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-300 border border-slate-100">
            <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-slate-50 to-white">
              <div>
                <h2 className="text-xl font-extrabold text-[#0a192f]">
                  {editId ? "Edit Data Pengurus" : "Tambah Pengurus"}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {editId ? "Perbarui informasi pengurus di bawah ini." : "Masukkan data pengurus baru dengan lengkap."}
                </p>
              </div>
              <button onClick={closeModalAndReset} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <form onSubmit={handleSimpan} className="p-8 space-y-5">
              
              {/* Input Nama */}
              <div className="group">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 group-focus-within:text-blue-800 transition-colors">Nama Lengkap</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-800 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>
                  </div>
                  <input 
                    type="text" 
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    required
                    className="w-full pl-11 pr-4 py-3.5 bg-white border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-800 focus:ring-4 focus:ring-blue-800/10 transition-all" 
                    placeholder="Masukkan nama lengkap..." 
                  />
                </div>
              </div>

              {/* Input NIM */}
              <div className="group">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 group-focus-within:text-blue-800 transition-colors">NIM</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-800 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-3.17.789 6.721 6.721 0 01-3.168-.789 3.376 3.376 0 016.338 0z" /></svg>
                  </div>
                  <input 
                    type="text" 
                    value={nim}
                    onChange={(e) => setNim(e.target.value)}
                    required
                    className="w-full pl-11 pr-4 py-3.5 bg-white border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-800 focus:ring-4 focus:ring-blue-800/10 transition-all" 
                    placeholder="Masukkan NIM..." 
                  />
                </div>
              </div>

              {/* Input Divisi & Jabatan */}
              <div className="grid grid-cols-2 gap-5">
                <div className="group">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 group-focus-within:text-blue-800 transition-colors">Divisi</label>
                  <select 
                    value={divisi}
                    onChange={(e) => setDivisi(e.target.value)}
                    required
                    className="w-full px-4 py-3.5 bg-white border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-blue-800 focus:ring-4 focus:ring-blue-800/10 transition-all appearance-none cursor-pointer"
                  >
                    <option value="">Pilih Divisi</option>
                    {divisiOptions.map((div, index) => (
                      <option key={index} value={div}>{div}</option>
                    ))}
                  </select>
                </div>
                <div className="group">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 group-focus-within:text-blue-800 transition-colors">Jabatan</label>
                  <input 
                    type="text" 
                    value={jabatan}
                    onChange={(e) => setJabatan(e.target.value)}
                    required
                    className="w-full px-4 py-3.5 bg-white border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-800 focus:ring-4 focus:ring-blue-800/10 transition-all" 
                    placeholder="Cth: Anggota" 
                  />
                </div>
              </div>

              {/* Tombol Aksi */}
              <div className="pt-6 flex gap-3">
                <button type="button" onClick={closeModalAndReset} className="flex-1 px-4 py-3.5 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all">
                  Batal
                </button>
                <button type="submit" disabled={isSubmitting} className="flex-1 px-4 py-3.5 text-sm font-bold text-white bg-[#0a192f] hover:bg-blue-900 rounded-xl shadow-lg shadow-blue-900/20 transition-all transform hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed">
                  {isSubmitting ? "Memproses..." : (editId ? "Simpan Perubahan" : "Simpan Data")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}