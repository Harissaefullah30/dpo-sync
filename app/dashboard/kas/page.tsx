"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export default function KasPage() {
  const [activeTab, setActiveTab] = useState("riwayat");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State Form Transaksi
  const [tipeTransaksi, setTipeTransaksi] = useState("masuk"); 
  const [keterangan, setKeterangan] = useState("");
  const [nominal, setNominal] = useState("");
  const [fileStruk, setFileStruk] = useState<File | null>(null);

  // State Data
  const [transaksi, setTransaksi] = useState<any[]>([]);

  // Fungsi Ambil Data
  const fetchKas = async () => {
    const { data: dataTrx } = await supabase
      .from("kas_transactions")
      .select("*")
      .order("created_at", { ascending: false });
    if (dataTrx) setTransaksi(dataTrx);
  };

  // Panggil data saat halaman dimuat
  useEffect(() => {
    fetchKas();
  }, []);

  // Fungsi Simpan
  const handleSimpanTransaksi = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      let buktiUrl = null;

      if (fileStruk) {
        const fileExt = fileStruk.name.split('.').pop();
        const fileName = `struk-${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from("struk_kas").upload(fileName, fileStruk);
        if (uploadError) throw uploadError;
        const { data: publicUrlData } = supabase.storage.from("struk_kas").getPublicUrl(fileName);
        buktiUrl = publicUrlData.publicUrl;
      }

      const { error: dbError } = await supabase.from("kas_transactions").insert([
        { tipe: tipeTransaksi, keterangan: keterangan, nominal: parseInt(nominal), bukti_struk_url: buktiUrl, jenis: "kas_pusat" }
      ]);

      if (dbError) throw dbError;

      toast.success("Transaksi berhasil dicatat!");
      setIsModalOpen(false);
      setKeterangan(""); setNominal(""); setFileStruk(null);
      fetchKas(); // Refresh tabel

    } catch (error: any) {
      toast.error("Gagal menyimpan", { description: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Hitung Saldo
  const totalMasuk = transaksi.filter(t => t.tipe === 'masuk').reduce((acc, curr) => acc + curr.nominal, 0);
  const totalKeluar = transaksi.filter(t => t.tipe === 'keluar').reduce((acc, curr) => acc + curr.nominal, 0);
  const saldoAkhir = totalMasuk - totalKeluar;

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500 pb-24">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight">Manajemen Kas</h1>
            <span className="bg-blue-100/80 text-blue-800 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider backdrop-blur-sm">Denda & Kas Pusat</span>
          </div>
          <p className="text-slate-500 text-sm">Pantau arus uang denda dan pengeluaran divisi secara transparan.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="group relative inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white transition-all duration-300 bg-[#0a192f] rounded-full hover:bg-blue-900 hover:shadow-[0_0_20px_rgba(30,58,138,0.4)] hover:-translate-y-0.5 active:translate-y-0">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-4 h-4 transition-transform duration-300 group-hover:rotate-90"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
          Catat Transaksi
        </button>
      </div>

      {/* KARTU SALDO */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-[#0a192f] to-[#1e3a8a] rounded-3xl p-6 shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-bl-full -z-10 transition-transform group-hover:scale-110"></div>
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-blue-200 text-sm font-semibold mb-1">Total Kas Pusat</p>
              <h2 className="text-4xl font-black text-white tracking-tight">Rp {saldoAkhir.toLocaleString('id-ID')}</h2>
            </div>
            <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-sm border border-white/20">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-8 h-8 text-white"><path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" /></svg>
            </div>
          </div>
        </div>
        <div className="bg-white/60 backdrop-blur-2xl rounded-3xl p-6 shadow-[0_8px_32px_rgba(0,0,0,0.08)] border border-white/80 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-orange-100/50 rounded-bl-full -z-10 transition-transform group-hover:scale-110"></div>
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-slate-500 text-sm font-semibold mb-1">Uang di Tangan Anggota</p>
              <h2 className="text-4xl font-black text-slate-800 tracking-tight">Rp 0</h2>
            </div>
            <div className="p-3 bg-orange-100 rounded-2xl border border-orange-200">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-8 h-8 text-orange-600"><path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" /></svg>
            </div>
          </div>
        </div>
      </div>

      {/* TABEL */}
      <div className="bg-white/60 backdrop-blur-2xl rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] border border-white/80 overflow-hidden relative z-10">
        <div className="p-5 border-b border-white/50 flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/40">
          <div className="flex space-x-1 bg-slate-200/50 p-1 rounded-xl w-full sm:w-auto backdrop-blur-sm">
            <button onClick={() => setActiveTab("riwayat")} className={`px-5 py-2 text-sm font-bold rounded-lg transition-all duration-300 ${activeTab === "riwayat" ? "bg-white text-[#0a192f] shadow-sm" : "text-slate-600 hover:text-slate-800"}`}>Riwayat Kas</button>
            <button onClick={() => setActiveTab("tagihan")} className={`px-5 py-2 text-sm font-bold rounded-lg transition-all duration-300 ${activeTab === "tagihan" ? "bg-white text-[#0a192f] shadow-sm" : "text-slate-600 hover:text-slate-800"}`}>Tagihan Denda</button>
          </div>
        </div>
        <div className="p-0 overflow-x-auto">
          {activeTab === "riwayat" ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/40 border-b border-white/50 text-xs uppercase tracking-wider text-slate-500 backdrop-blur-sm">
                  <th className="px-6 py-4 font-bold">Tanggal</th>
                  <th className="px-6 py-4 font-bold">Keterangan</th>
                  <th className="px-6 py-4 font-bold">Nominal</th>
                  <th className="px-6 py-4 font-bold text-center">Bukti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/40">
                {transaksi.length > 0 ? (
                  transaksi.map((trx) => (
                    <tr key={trx.id} className="hover:bg-white/50 transition-colors group">
                      <td className="px-6 py-4 text-sm text-slate-600">{new Date(trx.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                      <td className="px-6 py-4 text-sm font-bold text-slate-800">{trx.keterangan}</td>
                      <td className={`px-6 py-4 text-sm font-bold ${trx.tipe === 'masuk' ? 'text-green-600' : 'text-red-600'}`}>
                        {trx.tipe === 'masuk' ? '+' : '-'} Rp {trx.nominal.toLocaleString('id-ID')}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {trx.bukti_struk_url ? (
                          <a href={trx.bukti_struk_url} target="_blank" rel="noopener noreferrer" className="inline-block p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors" title="Lihat Struk">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                          </a>
                        ) : (<span className="text-xs text-slate-400">-</span>)}
                      </td>
                    </tr>
                  ))
                ) : (<tr><td colSpan={4} className="px-6 py-8 text-center text-slate-500">Belum ada transaksi.</td></tr>)}
              </tbody>
            </table>
          ) : (
             <div className="p-8 text-center text-slate-500">Fitur Tagihan Denda akan segera hadir.</div>
          )}
        </div>
      </div>

      {/* MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#0a192f]/60 backdrop-blur-md transition-opacity" onClick={() => setIsModalOpen(false)}></div>
          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-300 border border-slate-100">
            <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-slate-50 to-white">
              <div>
                <h2 className="text-xl font-extrabold text-[#0a192f]">Catat Transaksi Kas</h2>
                <p className="text-xs text-slate-500 mt-1">Masukkan detail uang masuk atau keluar.</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg></button>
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
                <input type="text" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} required className="w-full px-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-800 focus:bg-white transition-all" placeholder="Cth: Setoran Denda / Beli Sertifikat" />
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
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-3.5 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all">Batal</button>
                <button type="submit" disabled={isSubmitting} className="flex-1 px-4 py-3.5 text-sm font-bold text-white bg-[#0a192f] hover:bg-blue-900 rounded-xl shadow-lg transition-all disabled:opacity-70">{isSubmitting ? "Menyimpan..." : "Simpan Transaksi"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}