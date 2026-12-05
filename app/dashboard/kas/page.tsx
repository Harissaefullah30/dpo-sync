"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export default function KasPage() {
  // Navigasi & Modal
  const [activeTab, setActiveTab] = useState("riwayat");
  const [dendaTab, setDendaTab] = useState("belum_bayar"); // Sub-tab denda
  const [isModalKasOpen, setIsModalKasOpen] = useState(false);
  const [isModalDendaOpen, setIsModalDendaOpen] = useState(false);
  const [isModalLunasOpen, setIsModalLunasOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State Form Kas
  const [tipeTransaksi, setTipeTransaksi] = useState("masuk"); 
  const [keterangan, setKeterangan] = useState("");
  const [nominal, setNominal] = useState("");
  const [fileStruk, setFileStruk] = useState<File | null>(null);

  // State Form Denda
  const [selectedPengurus, setSelectedPengurus] = useState("");
  const [namaPelanggaran, setNamaPelanggaran] = useState("");
  const [nominalDenda, setNominalDenda] = useState("");
  
  // State Search Dropdown Pengurus
  const [searchPengurus, setSearchPengurus] = useState("");
  const [showDropdownPengurus, setShowDropdownPengurus] = useState(false);

  // State Form Tandai Lunas
  const [lunasDendaId, setLunasDendaId] = useState<string | null>(null);
  const [pemegangUangId, setPemegangUangId] = useState("");

  // State Data
  const [transaksi, setTransaksi] = useState<any[]>([]);
  const [tagihanDenda, setTagihanDenda] = useState<any[]>([]);
  const [pengurusList, setPengurusList] = useState<any[]>([]);

  // ================= FETCH DATA =================
  const fetchKas = async () => {
    const { data } = await supabase.from("kas_transactions").select("*").order("created_at", { ascending: false });
    if (data) setTransaksi(data);
  };

  const fetchDenda = async () => {
    const { data, error } = await supabase
      .from("tagihan_denda")
      .select(`
        *,
        pelanggar:profiles!pengurus_id(full_name),
        pemegang:profiles!pemegang_uang_id(full_name)
      `)
      .order("created_at", { ascending: false });
    if (data) setTagihanDenda(data);
    if (error) console.error("Error fetch denda:", error);
  };

  const fetchPengurus = async () => {
    const { data } = await supabase.from("profiles").select("id, full_name, divisi"); 
    if (data) setPengurusList(data);
  };

  useEffect(() => {
    fetchKas();
    fetchDenda();
    fetchPengurus();
  }, []);

  // ================= LOGIKA PERHITUNGAN =================
  const totalMasuk = transaksi.filter(t => t.tipe === 'masuk').reduce((acc, curr) => acc + curr.nominal, 0);
  const totalKeluar = transaksi.filter(t => t.tipe === 'keluar').reduce((acc, curr) => acc + curr.nominal, 0);
  const saldoAkhir = totalMasuk - totalKeluar;
  const uangDiTangan = tagihanDenda.filter(d => d.status === 'LUNAS').reduce<number>((acc, curr) => acc + curr.nominal, 0);
  
  // Rincian Uang Per Pengurus
    const uangPerPengurus = tagihanDenda
    .filter(d => d.status === 'LUNAS')
    .reduce<Record<string, { nama: string; total: number }>>((acc, curr) => {
      const id = curr.pemegang_uang_id;
      const nama = curr.pemegang?.full_name || 'Pengurus';
      if (!acc[id]) acc[id] = { nama, total: 0 };
      acc[id].total += curr.nominal;
      return acc;
    }, {});

  const pengurusDpoList = pengurusList.filter(p => p.divisi === "Departemen PO");
  const filteredPengurus = pengurusList.filter(p => p.full_name?.toLowerCase().includes(searchPengurus.toLowerCase()));

  // Filter Tabel Denda berdasarkan Sub-Tab
  const filteredDenda = tagihanDenda.filter((denda) => {
    if (dendaTab === "belum_bayar") return denda.status === "BELUM_BAYAR";
    return denda.status === "LUNAS";
  });

  // ================= HANDLERS =================
  const handleSimpanTransaksi = async (e: React.FormEvent) => {
    e.preventDefault(); setIsSubmitting(true);
    try {
      let buktiUrl = null;
      if (fileStruk) {
        const fileName = `struk-${Date.now()}.${fileStruk.name.split('.').pop()}`;
        const { error: uploadError } = await supabase.storage.from("struk_kas").upload(fileName, fileStruk);
        if (uploadError) throw uploadError;
        buktiUrl = supabase.storage.from("struk_kas").getPublicUrl(fileName).data.publicUrl;
      }
      await supabase.from("kas_transactions").insert([{ tipe: tipeTransaksi, keterangan, nominal: parseInt(nominal), bukti_struk_url: buktiUrl, jenis: "kas_pusat" }]);
      toast.success("Transaksi dicatat!"); setIsModalKasOpen(false); setKeterangan(""); setNominal(""); setFileStruk(null); fetchKas();
    } catch (error: any) { toast.error("Gagal", { description: error.message }); } finally { setIsSubmitting(false); }
  };

  const handleSimpanDenda = async (e: React.FormEvent) => {
    e.preventDefault(); setIsSubmitting(true);
    try {
      await supabase.from("tagihan_denda").insert([{ pengurus_id: selectedPengurus, nama_pelanggaran: namaPelanggaran, nominal: parseInt(nominalDenda), status: 'BELUM_BAYAR' }]);
      toast.success("Denda dicatat!"); setIsModalDendaOpen(false); setSelectedPengurus(""); setNamaPelanggaran(""); setNominalDenda(""); fetchDenda();
    } catch (error: any) { toast.error("Gagal"); } finally { setIsSubmitting(false); }
  };

  const handleProsesLunas = async (e: React.FormEvent) => {
    e.preventDefault(); setIsSubmitting(true);
    try {
      await supabase.from("tagihan_denda").update({ status: 'LUNAS', pemegang_uang_id: pemegangUangId }).eq('id', lunasDendaId);
      toast.success("Lunas!"); setIsModalLunasOpen(false); setLunasDendaId(null); setPemegangUangId(""); fetchDenda();
    } catch (error: any) { toast.error("Gagal"); } finally { setIsSubmitting(false); }
  };

  const handleBatalkanLunas = async (id: string) => {
    toast("Batalkan Lunas?", { action: { label: "Ya", onClick: async () => {
      await supabase.from("tagihan_denda").update({ status: 'BELUM_BAYAR', pemegang_uang_id: null }).eq('id', id); fetchDenda();
    }}});
  };

  const handleSetorKeKas = async (denda: any) => {
    toast("Setor ke Kas?", { action: { label: "Ya", onClick: async () => {
      await supabase.from("kas_transactions").insert([{ tipe: 'masuk', keterangan: `Setoran: ${denda.pelanggar?.full_name} (${denda.nama_pelanggaran})`, nominal: denda.nominal, jenis: 'kas_pusat' }]);
      await supabase.from("tagihan_denda").delete().eq('id', denda.id); fetchKas(); fetchDenda();
    }}});
  };

  const handleHapusDenda = async (id: string) => {
    toast("Hapus denda?", { action: { label: "Hapus", onClick: async () => { await supabase.from("tagihan_denda").delete().eq('id', id); fetchDenda(); }}});
  };

  const handleHapusTransaksi = async (id: string) => {
    toast("Hapus transaksi?", { action: { label: "Hapus", onClick: async () => { await supabase.from("kas_transactions").delete().eq('id', id); fetchKas(); }}});
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500 pb-24 px-4 sm:px-0">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight">Manajemen Kas</h1>
            <span className="bg-blue-100/80 text-blue-800 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider backdrop-blur-sm">Denda & Kas Pusat</span>
          </div>
          <p className="text-slate-500 text-sm">Pantau arus uang denda dan pengeluaran divisi.</p>
        </div>
        <div className="w-full md:w-auto mt-2 md:mt-0">
          {activeTab === "riwayat" && (
            <button onClick={() => setIsModalKasOpen(true)} className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white bg-[#0a192f] rounded-xl md:rounded-full hover:bg-blue-900 transition-all">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg> Catat Transaksi
            </button>
          )}
          {activeTab === "tagihan" && (
            <button onClick={() => setIsModalDendaOpen(true)} className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white bg-orange-600 rounded-xl md:rounded-full hover:bg-orange-700 transition-all">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg> Catat Pelanggaran
            </button>
          )}
        </div>
      </div>

      {/* KARTU SALDO */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        <div className="bg-gradient-to-br from-[#0a192f] to-[#1e3a8a] rounded-2xl md:rounded-3xl p-5 md:p-6 shadow-xl relative overflow-hidden">
          <div className="flex justify-between items-start mb-2 md:mb-4">
            <div>
              <p className="text-blue-200 text-xs md:text-sm font-semibold mb-1">Total Kas Pusat</p>
              <h2 className="text-2xl md:text-4xl font-black text-white tracking-tight">Rp {saldoAkhir.toLocaleString('id-ID')}</h2>
            </div>
            <div className="p-2 md:p-3 bg-white/10 rounded-xl md:rounded-2xl border border-white/20"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-6 h-6 md:w-8 md:h-8 text-white"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg></div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-2xl rounded-2xl md:rounded-3xl p-5 md:p-6 shadow-lg border border-white/80 relative overflow-hidden">
          <div className="flex justify-between items-start mb-2">
            <div>
              <p className="text-slate-500 text-xs md:text-sm font-semibold mb-1">Uang di Tangan Anggota</p>
              <h2 className="text-2xl md:text-4xl font-black text-slate-800 tracking-tight">Rp {uangDiTangan.toLocaleString('id-ID')}</h2>
            </div>
            <div className="p-2 md:p-3 bg-orange-100 rounded-xl md:rounded-2xl border border-orange-200"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-6 h-6 md:w-8 md:h-8 text-orange-600"><path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" /></svg></div>
          </div>
          {Object.keys(uangPerPengurus).length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-200/60 space-y-1.5">
              {Object.entries(uangPerPengurus).map(([id, data]) => (
                <div key={id} className="flex justify-between items-center text-xs">
                  <span className="text-slate-600 font-medium truncate pr-2">👤 {data.nama}</span>
                  <span className="font-bold text-slate-800">Rp {data.total.toLocaleString('id-ID')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* KONTEN TABEL */}
      <div className="bg-white/60 backdrop-blur-2xl rounded-2xl shadow-xl border border-white/80 overflow-hidden relative z-10">
        <div className="p-4 md:p-5 border-b border-white/50 flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/40">
          <div className="flex w-full sm:w-auto bg-slate-200/50 p-1 rounded-xl">
            <button onClick={() => setActiveTab("riwayat")} className={`flex-1 sm:flex-none px-4 py-2 text-xs font-bold rounded-lg ${activeTab === "riwayat" ? "bg-white text-[#0a192f] shadow-sm" : "text-slate-600"}`}>Riwayat Kas</button>
            <button onClick={() => setActiveTab("tagihan")} className={`flex-1 sm:flex-none px-4 py-2 text-xs font-bold rounded-lg ${activeTab === "tagihan" ? "bg-white text-[#0a192f] shadow-sm" : "text-slate-600"}`}>Tagihan Denda</button>
          </div>
        </div>

        <div className="p-4 md:p-0">
          {activeTab === "riwayat" ? (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead><tr className="bg-white/40 border-b text-xs uppercase tracking-wider text-slate-500"><th className="px-6 py-4 font-bold">Tanggal</th><th className="px-6 py-4 font-bold">Keterangan</th><th className="px-6 py-4 font-bold">Nominal</th><th className="px-6 py-4 font-bold text-center">Bukti</th><th className="px-6 py-4 font-bold text-center">Aksi</th></tr></thead>
                  <tbody className="divide-y divide-white/40">
                    {transaksi.length > 0 ? transaksi.map((trx) => (
                      <tr key={trx.id} className="hover:bg-white/50">
                        <td className="px-6 py-4 text-sm text-slate-600">{new Date(trx.created_at).toLocaleDateString('id-ID')}</td>
                        <td className="px-6 py-4 text-sm font-bold text-slate-800">{trx.keterangan}</td>
                        <td className={`px-6 py-4 text-sm font-bold ${trx.tipe === 'masuk' ? 'text-green-600' : 'text-red-600'}`}>{trx.tipe === 'masuk' ? '+' : '-'} Rp {trx.nominal.toLocaleString('id-ID')}</td>
                        <td className="px-6 py-4 text-center">{trx.bukti_struk_url ? <a href={trx.bukti_struk_url} target="_blank" className="p-1.5 text-blue-600 bg-blue-50 rounded-lg inline-block"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg></a> : '-'}</td>
                        <td className="px-6 py-4 text-center"><button onClick={() => handleHapusTransaksi(trx.id)} className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg></button></td>
                      </tr>
                    )) : <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-500">Belum ada transaksi.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="md:hidden space-y-4">
                {transaksi.length > 0 ? transaksi.map((trx) => (
                  <div key={trx.id} className="bg-white p-4 rounded-xl border shadow-sm space-y-3">
                    <div className="flex justify-between items-start"><div><p className="text-xs text-slate-500 mb-1">{new Date(trx.created_at).toLocaleDateString('id-ID')}</p><p className="font-bold text-slate-800 text-sm">{trx.keterangan}</p></div><span className={`text-sm font-bold ${trx.tipe === 'masuk' ? 'text-green-600' : 'text-red-600'}`}>{trx.tipe === 'masuk' ? '+' : '-'} Rp {trx.nominal.toLocaleString('id-ID')}</span></div>
                    <div className="flex justify-between items-center pt-2 border-t border-slate-100"><div>{trx.bukti_struk_url ? <a href={trx.bukti_struk_url} target="_blank" className="text-xs text-blue-600 font-semibold flex items-center gap-1">Lihat Bukti</a> : <span className="text-xs text-slate-400">Tanpa Bukti</span>}</div><button onClick={() => handleHapusTransaksi(trx.id)} className="px-3 py-1.5 bg-red-50 text-red-600 text-xs font-bold rounded-lg">Hapus</button></div>
                  </div>
                )) : <div className="text-center text-slate-500 py-6">Belum ada transaksi.</div>}
              </div>
            </>
          ) : (
            <>
              {/* SUB-TAB DENDA */}
              <div className="p-4 md:p-5 bg-white/30 border-b border-white/50 flex gap-2">
                <button onClick={() => setDendaTab("belum_bayar")} className={`px-4 py-2 text-xs md:text-sm font-bold rounded-lg transition-all ${dendaTab === "belum_bayar" ? "bg-red-100 text-red-700 shadow-sm" : "text-slate-500 hover:bg-white/50"}`}>Belum Bayar</button>
                <button onClick={() => setDendaTab("lunas")} className={`px-4 py-2 text-xs md:text-sm font-bold rounded-lg transition-all ${dendaTab === "lunas" ? "bg-green-100 text-green-700 shadow-sm" : "text-slate-500 hover:bg-white/50"}`}>Lunas (Di Tangan)</button>
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead><tr className="bg-white/40 border-b text-xs uppercase tracking-wider text-slate-500"><th className="px-6 py-4 font-bold">Pengurus</th><th className="px-6 py-4 font-bold">Pelanggaran</th><th className="px-6 py-4 font-bold">Nominal</th><th className="px-6 py-4 font-bold">Status</th><th className="px-6 py-4 font-bold text-center">Aksi</th></tr></thead>
                  <tbody className="divide-y divide-white/40">
                    {filteredDenda.length > 0 ? filteredDenda.map((denda) => (
                      <tr key={denda.id} className="hover:bg-white/50">
                        <td className="px-6 py-4 text-sm font-bold text-slate-800">{denda.pelanggar?.full_name || 'Tanpa Nama'}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{denda.nama_pelanggaran}</td>
                        <td className="px-6 py-4 text-sm font-bold text-slate-800">Rp {denda.nominal.toLocaleString('id-ID')}</td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1 items-start">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${denda.status === 'LUNAS' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{denda.status === 'LUNAS' ? 'Lunas' : 'Belum Bayar'}</span>
                            {denda.status === 'LUNAS' && <span className="text-[10px] text-slate-500 font-medium">Dipegang: {denda.pemegang?.full_name || 'Pengurus'}</span>}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {denda.status === 'BELUM_BAYAR' ? (
                              <><button onClick={() => { setLunasDendaId(denda.id); setIsModalLunasOpen(true); }} className="px-3 py-1.5 bg-[#0a192f] text-white text-xs font-bold rounded-lg hover:bg-blue-900">Tandai Lunas</button><button onClick={() => handleHapusDenda(denda.id)} className="p-1.5 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg></button></>
                            ) : (
                              <><button onClick={() => handleSetorKeKas(denda)} className="px-3 py-1.5 bg-green-600 text-white text-xs font-bold rounded-lg hover:bg-green-700">Setor</button><button onClick={() => handleBatalkanLunas(denda.id)} className="px-3 py-1.5 bg-slate-200 text-slate-700 text-xs font-bold rounded-lg hover:bg-slate-300">Batalkan</button></>
                            )}
                          </div>
                        </td>
                      </tr>
                    )) : <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-500">Tidak ada data denda di tab ini.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="md:hidden space-y-4">
                {filteredDenda.length > 0 ? filteredDenda.map((denda) => (
                  <div key={denda.id} className="bg-white p-4 rounded-xl border shadow-sm space-y-3">
                    <div className="flex justify-between items-start"><div><p className="font-bold text-slate-800 text-sm">{denda.pelanggar?.full_name || 'Tanpa Nama'}</p><p className="text-xs text-slate-500">{denda.nama_pelanggaran}</p></div><span className="font-bold text-slate-800 text-sm">Rp {denda.nominal.toLocaleString('id-ID')}</span></div>
                    <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-2"><span className={`px-3 py-1 rounded-full text-[10px] font-bold ${denda.status === 'LUNAS' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{denda.status === 'LUNAS' ? 'Lunas' : 'Belum Bayar'}</span>{denda.status === 'LUNAS' && <span className="text-[10px] text-slate-500 font-medium">Dipegang: {denda.pemegang?.full_name || 'Pengurus'}</span>}</div>
                      <div className="flex gap-2">
                        {denda.status === 'BELUM_BAYAR' ? (
                          <><button onClick={() => { setLunasDendaId(denda.id); setIsModalLunasOpen(true); }} className="flex-1 py-2 bg-[#0a192f] text-white text-xs font-bold rounded-lg">Tandai Lunas</button><button onClick={() => handleHapusDenda(denda.id)} className="px-4 py-2 bg-red-50 text-red-600 text-xs font-bold rounded-lg">Hapus</button></>
                        ) : (
                          <><button onClick={() => handleSetorKeKas(denda)} className="flex-1 py-2 bg-green-600 text-white text-xs font-bold rounded-lg">Setor ke Kas</button><button onClick={() => handleBatalkanLunas(denda.id)} className="px-4 py-2 bg-slate-200 text-slate-700 text-xs font-bold rounded-lg">Batalkan</button></>
                        )}
                      </div>
                    </div>
                  </div>
                )) : <div className="text-center text-slate-500 py-6">Tidak ada data denda di tab ini.</div>}
              </div>
            </>
          )}
        </div>
      </div>

      {/* MODAL CATAT TRANSAKSI KAS */}
      {isModalKasOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#0a192f]/60 backdrop-blur-md transition-opacity" onClick={() => setIsModalKasOpen(false)}></div>
          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-300 border border-slate-100">
            <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-slate-50 to-white">
              <div>
                <h2 className="text-xl font-extrabold text-[#0a192f]">Catat Transaksi Kas</h2>
                <p className="text-xs text-slate-500 mt-1">Masukkan detail uang masuk atau keluar.</p>
              </div>
              <button onClick={() => setIsModalKasOpen(false)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <form onSubmit={handleSimpanTransaksi} className="p-8 space-y-5">
              <div className="group">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Tipe Transaksi</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer"><input type="radio" value="masuk" checked={tipeTransaksi === "masuk"} onChange={(e) => setTipeTransaksi(e.target.value)} className="w-4 h-4 text-[#0a192f]" /><span className="text-sm font-medium text-slate-700">Uang Masuk</span></label>
                  <label className="flex items-center gap-2 cursor-pointer"><input type="radio" value="keluar" checked={tipeTransaksi === "keluar"} onChange={(e) => setTipeTransaksi(e.target.value)} className="w-4 h-4 text-red-600" /><span className="text-sm font-medium text-slate-700">Uang Keluar</span></label>
                </div>
              </div>
              <div className="group">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Keterangan</label>
                <input type="text" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} required className="w-full px-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-800 focus:bg-white transition-all" placeholder="Cth: Beli Sertifikat / Konsumsi Rapat" />
              </div>
              <div className="group">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Nominal (Rp)</label>
                <input type="number" value={nominal} onChange={(e) => setNominal(e.target.value)} required className="w-full px-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-800 focus:bg-white transition-all" placeholder="Cth: 10000" />
              </div>
              <div className="group">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Upload Bukti Struk {tipeTransaksi === "keluar" && <span className="text-red-500">*</span>}</label>
                <input type="file" accept="image/*" onChange={(e) => setFileStruk(e.target.files ? e.target.files[0] : null)} required={tipeTransaksi === "keluar"} className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm text-slate-600 focus:border-blue-800 transition-all file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
              </div>
              <div className="pt-6 flex gap-3">
                <button type="button" onClick={() => setIsModalKasOpen(false)} className="flex-1 px-4 py-3.5 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all">Batal</button>
                <button type="submit" disabled={isSubmitting} className="flex-1 px-4 py-3.5 text-sm font-bold text-white bg-[#0a192f] hover:bg-blue-900 rounded-xl shadow-lg transition-all disabled:opacity-70">{isSubmitting ? "Menyimpan..." : "Simpan"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CATAT PELANGGARAN */}
      {isModalDendaOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#0a192f]/60 backdrop-blur-md transition-opacity" onClick={() => setIsModalDendaOpen(false)}></div>
          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-visible animate-in zoom-in-95 duration-300 border border-slate-100">
            <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-orange-50 to-white">
              <div>
                <h2 className="text-xl font-extrabold text-orange-700">Catat Pelanggaran</h2>
                <p className="text-xs text-slate-500 mt-1">Pilih pengurus dan ketik detail pelanggaran.</p>
              </div>
              <button onClick={() => setIsModalDendaOpen(false)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <form onSubmit={handleSimpanDenda} className="p-8 space-y-5">
              
              <div className="group relative">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Pilih Pengurus</label>
                <div 
                  className="w-full px-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-900 cursor-pointer flex justify-between items-center"
                  onClick={() => setShowDropdownPengurus(!showDropdownPengurus)}
                >
                  {selectedPengurus ? pengurusList.find(p => p.id === selectedPengurus)?.full_name : "-- Pilih Anggota --"}
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-4 h-4 text-slate-500"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
                </div>

                {showDropdownPengurus && (
                  <div className="absolute z-[60] w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto">
                    <div className="p-2 sticky top-0 bg-white border-b border-slate-100">
                      <input 
                        type="text" 
                        placeholder="Cari nama..." 
                        value={searchPengurus}
                        onChange={(e) => setSearchPengurus(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder:text-slate-400 font-medium focus:outline-none focus:border-orange-500"
                        onClick={(e) => e.stopPropagation()} 
                      />
                    </div>
                    {filteredPengurus.length > 0 ? filteredPengurus.map(p => (
                      <div 
                        key={p.id} 
                        className="px-4 py-3 text-sm hover:bg-orange-50 cursor-pointer flex flex-col"
                        onClick={() => {
                          setSelectedPengurus(p.id);
                          setShowDropdownPengurus(false);
                          setSearchPengurus("");
                        }}
                      >
                        <span className="font-bold text-slate-800">{p.full_name}</span>
                        <span className="text-[10px] text-slate-500">{p.divisi}</span>
                      </div>
                    )) : (
                      <div className="px-4 py-3 text-sm text-slate-500 text-center">Tidak ada pengurus ditemukan.</div>
                    )}
                  </div>
                )}
              </div>

              <div className="group">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Nama Pelanggaran</label>
                <input type="text" value={namaPelanggaran} onChange={(e) => setNamaPelanggaran(e.target.value)} required className="w-full px-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white transition-all" placeholder="Cth: Telat Rapat / Tidak Bawa Atribut" />
              </div>

              <div className="group">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Nominal Denda (Rp)</label>
                <input type="number" value={nominalDenda} onChange={(e) => setNominalDenda(e.target.value)} required className="w-full px-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white transition-all" placeholder="Cth: 10000" />
              </div>

              <div className="pt-6 flex gap-3">
                <button type="button" onClick={() => setIsModalDendaOpen(false)} className="flex-1 px-4 py-3.5 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all">Batal</button>
                <button type="submit" disabled={isSubmitting} className="flex-1 px-4 py-3.5 text-sm font-bold text-white bg-orange-600 hover:bg-orange-700 rounded-xl shadow-lg transition-all disabled:opacity-70">{isSubmitting ? "Menyimpan..." : "Simpan Denda"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TANDAI LUNAS */}
      {isModalLunasOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#0a192f]/60 backdrop-blur-md transition-opacity" onClick={() => setIsModalLunasOpen(false)}></div>
          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300 border border-slate-100">
            <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-green-50 to-white">
              <div>
                <h2 className="text-xl font-extrabold text-green-700">Konfirmasi Pelunasan</h2>
                <p className="text-xs text-slate-500 mt-1">Siapa yang menerima uang fisik ini?</p>
              </div>
              <button onClick={() => setIsModalLunasOpen(false)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <form onSubmit={handleProsesLunas} className="p-8 space-y-5">
              <div className="group">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Pemegang Uang (Pengurus DPO)</label>
                <select 
                  value={pemegangUangId} 
                  onChange={(e) => setPemegangUangId(e.target.value)} 
                  required 
                  className="w-full px-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-green-500 focus:bg-white transition-all cursor-pointer"
                >
                  <option value="" className="text-slate-500">-- Pilih Pengurus --</option>
                  {pengurusDpoList.map(p => (
                    <option key={p.id} value={p.id} className="text-slate-800 font-medium">{p.full_name}</option>
                  ))}
                </select>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsModalLunasOpen(false)} className="flex-1 px-4 py-3.5 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all">Batal</button>
                <button type="submit" disabled={isSubmitting} className="flex-1 px-4 py-3.5 text-sm font-bold text-white bg-green-600 hover:bg-green-700 rounded-xl shadow-lg transition-all disabled:opacity-70">{isSubmitting ? "Memproses..." : "Konfirmasi Lunas"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
             