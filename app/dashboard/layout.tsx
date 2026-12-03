"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";

const menuItems = [
  { name: "Dashboard", path: "/dashboard", icon: (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" /></svg>) },
  { name: "Absensi", path: "/dashboard/absensi", icon: (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>) },
  { name: "Kas & Denda", path: "/dashboard/kas", icon: (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>) },
  { name: "Data Pengurus", path: "/dashboard/pengurus", icon: (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" /></svg>) },
  { name: "Dokumen & Info", path: "/dashboard/dokumen", icon: (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>) },
  { name: "Pengaturan", path: "/dashboard/pengaturan", icon: (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" /></svg>) },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const pathname = usePathname();

  return (
    // Background dasar lebih gelap (biru keabu-abuan)
    <div className="relative flex flex-col h-screen bg-[#e2e8f0] overflow-hidden font-sans">
      
      {/* DEKORASI BACKGROUND (Blob lebih tegas) */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-blue-400/30 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-indigo-400/30 rounded-full blur-[120px]"></div>
      </div>

      {/* HEADER ATAS (Efek Kaca) */}
      <header className="relative z-10 h-16 bg-white/60 backdrop-blur-xl border-b border-white/50 flex items-center justify-between px-6 shrink-0 sticky top-0 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 flex items-center justify-center bg-white/80 rounded-lg p-1 shadow-sm border border-white/50">
            <Image 
              src="/logo-dposync.png" 
              alt="Logo DPO Sync" 
              width={32} 
              height={32} 
              className="object-contain"
            />
          </div>
          <span className="font-extrabold text-[#0a192f] tracking-tight text-lg">DPO Sync</span>
        </div>
        <div className="w-9 h-9 rounded-full bg-white/80 flex items-center justify-center text-[#0a192f] font-bold border border-white/50 cursor-pointer hover:bg-white transition-colors shadow-sm">
          H
        </div>
      </header>

      {/* AREA KONTEN UTAMA */}
      <main className="relative z-10 flex-1 overflow-y-auto p-4 md:p-8 pb-32">
        {children}
      </main>

      {/* FLOATING NAVIGATION BAR (Efek Kaca) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-xl">
        <nav className="flex items-center justify-between px-3 py-1.5 bg-white/70 backdrop-blur-2xl border border-white/60 rounded-full shadow-[0_8px_30px_rgba(0,0,0,0.1)]">
          
          {menuItems.map((item) => {
            const isActive = pathname === item.path;
            return (
              <div 
                key={item.name} 
                className="relative flex flex-col items-center justify-center group"
                onMouseEnter={() => setHoveredItem(item.name)}
                onMouseLeave={() => setHoveredItem(null)}
              >
                <Link 
                  href={item.path}
                  className={`flex items-center justify-center p-3 rounded-full transition-all duration-300 ${
                    isActive 
                      ? "bg-[#0a192f] text-white shadow-md shadow-blue-900/20" 
                      : "text-slate-500 hover:text-[#0a192f] hover:bg-white/80"
                  }`}
                >
                  {item.icon}
                </Link>

                {/* Tooltip Elegan */}
                {hoveredItem === item.name && (
                  <div className="absolute bottom-full mb-4 px-3 py-1.5 bg-[#0a192f] text-white text-xs font-bold rounded-lg shadow-xl whitespace-nowrap pointer-events-none transition-all animate-in fade-in slide-in-from-bottom-2">
                    {item.name}
                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-[#0a192f] rotate-45"></div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>

    </div>
  );
}