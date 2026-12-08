/** Логотип NeBar: значок-холодильник с листиком и надпись. */
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden>
        <rect x="8" y="3" width="24" height="34" rx="6" fill="#fff" />
        <line x1="8" y1="15" x2="32" y2="15" stroke="#047857" strokeWidth="2.2" />
        <rect x="12" y="7" width="2.6" height="5" rx="1.3" fill="#047857" />
        <rect x="12" y="19" width="2.6" height="8" rx="1.3" fill="#047857" />
        <path d="M27 21c-5 0-7.5 3.5-7.5 8.5 4.8 0 7.5-3 7.5-8.5z" fill="#84cc16" />
        <path d="M19.8 29.6c1.6-2.6 3.6-4.6 6.2-6.4" stroke="#3f6212" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      </svg>
      <span className="text-[28px] font-black leading-none tracking-tight text-white">
        Ne<span className="text-lime-300">Bar</span>
      </span>
    </span>
  );
}
