import Image from 'next/image';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-[50] w-full border-t border-white/[0.08] bg-zinc-950/80 backdrop-blur-sm py-5 px-6">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row">
        {/* Brand */}
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 overflow-hidden rounded-md">
            <Image src="/assets/android-chrome-192x192.png" alt="Reforge" width={36} height={36} />
          </div>
          <span className="text-sm font-semibold text-white/70">
            Re<span className="bg-gradient-to-r from-[#E53935] to-[#FF6B6B] bg-clip-text text-transparent">forge</span>
          </span>
          <span className="hidden text-white/30 sm:inline">·</span>
          <span className="hidden text-xs text-white/50 sm:inline">One video. Infinite content.</span>
        </div>

        {/* Copyright + links */}
        <div className="flex items-center gap-4 text-xs text-white/50">
          <span>© {year} Reforge</span>
          <span className="text-white/20">|</span>
          <a href="#" className="transition-colors hover:text-white/80">Privacy</a>
          <a href="#" className="transition-colors hover:text-white/80">Terms</a>
        </div>
      </div>
    </footer>
  );
}
