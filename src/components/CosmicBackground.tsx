export function CosmicBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060412]"
    >
      {/* Deep base radial aura */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 50% 0%, rgba(76, 29, 149, 0.35), transparent 70%), radial-gradient(ellipse 70% 60% at 50% 100%, rgba(30, 58, 138, 0.32), transparent 70%)',
        }}
      />

      {/* Left electric blue / violet energy waves */}
      <svg
        className="absolute -left-24 top-0 h-full w-[420px] opacity-70 blur-[2px]"
        viewBox="0 0 400 900"
        fill="none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="waveLeft1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="waveLeft2" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <path
          d="M-30,60 C110,160 15,310 135,440 C245,560 40,710 140,890"
          stroke="url(#waveLeft1)"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <path
          d="M15,20 C165,140 60,300 180,450 C285,585 85,735 190,910"
          stroke="url(#waveLeft2)"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M-50,180 C95,280 5,450 110,590 C210,720 35,810 95,920"
          stroke="#2563eb"
          strokeOpacity="0.35"
          strokeWidth="14"
          strokeLinecap="round"
        />
      </svg>

      {/* Right electric blue / violet energy waves */}
      <svg
        className="absolute -right-24 top-0 h-full w-[420px] opacity-70 blur-[2px]"
        viewBox="0 0 400 900"
        fill="none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="waveRight1" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.12" />
          </linearGradient>
        </defs>
        <path
          d="M420,40 C275,150 365,305 245,445 C135,575 340,725 245,910"
          stroke="url(#waveRight1)"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <path
          d="M380,10 C225,135 320,310 210,455 C110,585 300,745 205,915"
          stroke="#7c3aed"
          strokeOpacity="0.4"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M445,175 C295,290 385,460 280,605 C185,735 360,825 295,925"
          stroke="#2563eb"
          strokeOpacity="0.32"
          strokeWidth="14"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
