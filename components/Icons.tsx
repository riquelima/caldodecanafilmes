type IconProps = {
  size?: number;
  className?: string;
  strokeWidth?: number;
};

const base = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  xmlns: "http://www.w3.org/2000/svg",
  className,
  "aria-hidden": true as const,
  focusable: "false" as const,
});

export function ArrowLeft({ size = 22, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ArrowRight({ size = 22, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M9 5l7 7-7 7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Plus({ size = 22, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function Search({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M16 16l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Settings({ size = 22, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="15" cy="7" r="2.4" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="9" cy="17" r="2.4" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function Copy({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <rect x="9" y="9" width="11" height="11" rx="2.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M15 5.5A1.5 1.5 0 0013.5 4H6a2 2 0 00-2 2v7.5A1.5 1.5 0 005.5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Download({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M12 4v10m0 0l4-4m-4 4l-4-4M5 19h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function WhatsApp({ size = 20, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden focusable="false">
      <path
        d="M12.04 3.5a8.42 8.42 0 00-7.2 12.78L3.7 20.5l4.35-1.1a8.42 8.42 0 104.0-15.9z"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <path
        d="M9.1 8.5c.2-.45.42-.46.62-.47h.5c.17 0 .38.03.56.42.2.44.66 1.5.72 1.6.06.12.1.25.02.4-.08.16-.16.27-.3.42-.14.15-.3.33-.42.45-.13.13-.27.28-.12.53.15.25.65 1.07 1.4 1.74.96.86 1.65 1.12 1.9 1.24.24.12.39.1.54-.06.14-.16.62-.72.79-.97.16-.25.33-.2.55-.12.22.08 1.4.66 1.64.78.24.12.4.18.46.28.06.1.06.6-.16 1.17-.22.58-1.3 1.13-1.8 1.16-.48.03-.93.2-3.1-.66-2.6-1.04-4.22-3.6-4.35-3.77-.13-.17-1.03-1.37-1.03-2.62 0-1.24.65-1.85.88-2.11z"
        fill="currentColor"
      />
    </svg>
  );
}

export function Check({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M5 12.5l4.2 4.2L19 7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Eye({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.8" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function Trash({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M4 7h16M9 7V4.8h6V7M6.5 7l.8 12.2h9.4L17.5 7M10 11v5M14 11v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Duplicate({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <rect x="8" y="8" width="12" height="12" rx="2.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M16 5.6A1.6 1.6 0 0014.4 4H6a2 2 0 00-2 2v8.4A1.6 1.6 0 005.6 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Close({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function Calendar({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Camera({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M3.5 8.5A2.5 2.5 0 016 6h1.2l1.1-1.6h7.4L16.8 6H18a2.5 2.5 0 012.5 2.5v8A2.5 2.5 0 0118 19H6a2.5 2.5 0 01-2.5-2.5v-8z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="12" cy="12.2" r="3.1" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function Lock({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <rect x="4.5" y="10" width="15" height="10.5" rx="2.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 10V7.5a4 4 0 118 0V10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function ChevronDown({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M6 9.5l6 6 6-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function External({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M14 4h6v6M20 4l-8.5 8.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18 14.5V18a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2h3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Documento({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M6 3.5h7.2L18.5 8.8V20a.5.5 0 01-.5.5H6a.5.5 0 01-.5-.5V4a.5.5 0 01.5-.5z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M13 3.5v5.5h5.5M8.5 12.5h7M8.5 16h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Pessoas({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <circle cx="9.2" cy="8.5" r="3.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 20c.4-3.4 2.7-5.4 5.7-5.4s5.3 2 5.7 5.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M15.5 5.7a3 3 0 010 5.6M17 14.9c2 .6 3.3 2.4 3.6 5.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Relogio({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path d="M3.6 12a8.4 8.4 0 108.4-8.4A8.4 8.4 0 005.4 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M3.6 3.2V6.4H6.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 7.6V12l3 1.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Sparkles({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path
        d="M12 3.2l1.7 4.6 4.6 1.7-4.6 1.7L12 15.8l-1.7-4.6-4.6-1.7 4.6-1.7L12 3.2z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M18.7 14.6l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M5 15.5l.7 1.8 1.8.7-1.8.7L5 20.5l-.7-1.8-1.8-.7 1.8-.7.7-1.8z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

export function Share({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <circle cx="6" cy="12" r="2.4" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17.5" cy="5.5" r="2.4" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17.5" cy="18.5" r="2.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.2 10.8l7-4M8.2 13.2l7 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Biometria({ size = 20, className }: IconProps) {
  return (
    <svg {...base(size, className)}>
      <path
        d="M6.5 3.8a8 8 0 0111 0c1.4 1.3 2 3 2 5.2v2.6M17.5 3.8a8 8 0 00-11 0C5.1 5.1 4.5 6.8 4.5 9v3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M8.2 6.4a5.2 5.2 0 017.6 0c.9.9 1.2 2 1.2 3.4v3.4M6.7 9.8c0 2.6-.3 4.6-.9 6.6M12 8c1.6 0 2.6.5 3.2 1.5.5.9.8 2 .8 3.5v3M9.4 9.6c-.6 1-1 2.6-1 5M12 11.8v5.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
