'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { LogOut, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';

export function Navbar() {
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    toast.success('Signed out');
    router.push('/auth');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-[100] w-full px-3 pt-3 pb-1">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.04] backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]">
        {/* Top inner highlight */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.18] to-transparent" />
        {/* Subtle red ambient glow on left */}
        <div className="pointer-events-none absolute -left-10 top-1/2 h-20 w-40 -translate-y-1/2 rounded-full bg-[#E53935]/10 blur-2xl" />

        <div className="flex h-14 items-center justify-between px-5">
          {/* Logo */}
          <Link href="/dashboard" aria-label="Reforge home" className="flex items-center gap-2.5 group">
            <div >
              <Image src="/assets/android-chrome-192x192.png" alt="Reforge Logo" width={36} height={36} aria-hidden />
            </div>
            <span className="text-xl font-bold tracking-tight text-white/90 group-hover:text-white transition-colors duration-200">
              Re<span className="bg-gradient-to-r from-[#E53935] to-[#FF6B6B] bg-clip-text text-transparent">forge</span>
            </span>
          </Link>

          {/* Nav */}
          <nav className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="h-7 gap-1.5 rounded-lg px-3 text-xs font-medium text-white/50 hover:text-white hover:bg-white/[0.07] transition-all duration-200"
            >
              <Link href="/dashboard">
                <LayoutDashboard className="h-3.5 w-3.5" />
                Dashboard
              </Link>
            </Button>

            <div className="mx-1.5 h-3.5 w-px bg-white/[0.1]" />

            <Button
              variant="ghost"
              size="icon"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="h-7 w-7 rounded-lg text-white/35 hover:text-white/75 hover:bg-white/[0.07] transition-all duration-200"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </nav>
        </div>
      </div>
    </header>
  );
}
