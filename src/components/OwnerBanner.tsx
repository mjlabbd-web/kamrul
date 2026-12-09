import { BRAND_IMAGE_SRC } from './Header';

export function OwnerBanner() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-amber-400/35 bg-[#0e0a24] shadow-[0_10px_32px_rgba(0,0,0,0.55),0_0_24px_rgba(139,92,246,0.22)]">
      <div className="relative h-28 sm:h-36 w-full overflow-hidden">
        <img
          src={BRAND_IMAGE_SRC}
          alt="KAMRUL VAI RK Official Banner"
          draggable={false}
          className="h-full w-full object-cover object-[50%_46%] select-none"
        />
        {/* Subtle top & bottom cosmic edge blend for seamless premium integration */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09061a]/75 via-transparent to-[#09061a]/30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-amber-300/20 rounded-2xl"
        />
      </div>
    </div>
  );
}
