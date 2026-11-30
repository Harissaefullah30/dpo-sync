"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation"; // Untuk pindah halaman setelah login
import { supabase } from "../../lib/supabase"; // Import koneksi Supabase

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  
  const router = useRouter();

  // Fungsi yang dijalankan saat tombol "Masuk" diklik
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");

    // TRIK: Ubah username menjadi email internal untuk Supabase
    const internalEmail = `${username.toLowerCase()}@dposync.internal`;

    // Proses Login ke Supabase
    const { data, error } = await supabase.auth.signInWithPassword({
      email: internalEmail,
      password: password,
    });

    if (error) {
      setErrorMsg("Username atau password salah.");
      setIsLoading(false);
      return;
    }

    // Jika berhasil, arahkan ke halaman dashboard
    if (data.user) {
      router.push("/dashboard"); 
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a192f] bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-800 via-[#0a192f] to-black p-4 font-sans">
      
      <div className="w-full max-w-md bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col items-center pt-10 pb-8 px-8 border border-slate-200">
        
        {/* Logo DPO Sync */}
        <div className="mb-6 flex justify-center">
          <Image 
            src="/logo-dposync.png" 
            alt="Logo DPO Sync" 
            width={160} 
            height={160} 
            className="object-contain"
            priority
          />
        </div>

        {/* Judul */}
        <h1 className="text-4xl font-black text-slate-800 tracking-tighter mb-8">
          DPO<span className="text-blue-800">SYNC</span>
        </h1>

        {/* Tampilkan Pesan Error jika ada */}
        {errorMsg && (
          <div className="w-full bg-red-100 text-red-600 text-sm font-medium px-4 py-3 rounded-lg mb-4 text-center">
            {errorMsg}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="w-full space-y-6">
          
          {/* Input Username */}
          <div className="relative group">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 ml-1 group-focus-within:text-blue-800 transition-colors">
              Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-800 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                </svg>
              </div>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="Ketik username anda" 
                className="w-full pl-12 pr-4 py-3 bg-slate-50 text-slate-900 placeholder:text-slate-400 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-800 focus:border-transparent transition-all font-medium"
              />
            </div>
          </div>

          {/* Input Password */}
          <div className="relative group">
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 ml-1 group-focus-within:text-blue-800 transition-colors">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-800 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-5 h-5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                </svg>
              </div>
              <input 
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••" 
                className="w-full pl-12 pr-12 py-3 bg-slate-50 text-slate-900 placeholder:text-slate-400 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-800 focus:border-transparent transition-all font-medium tracking-widest"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-blue-800 transition-colors"
              >
                {showPassword ? (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Tombol Login */}
          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-[#0a192f] hover:bg-blue-900 text-white font-bold py-3.5 rounded-xl transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-lg flex justify-center items-center gap-2 mt-4 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isLoading ? "Memproses..." : "Masuk ke Sistem"}
          </button>
        </form>

        {/* Teks Tagline di Bawah */}
        <div className="mt-8 pt-6 border-t border-slate-200 w-full text-center px-4">
          <p className="text-[12px] text-slate-500 font-medium leading-relaxed">
            Sistem Integritas & Kolaborasi Departemen Pengembangan Organisasi.
          </p>
        </div>

      </div>
    </div>
  );
}