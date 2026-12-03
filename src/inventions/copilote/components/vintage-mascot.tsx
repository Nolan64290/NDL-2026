import type { SVGProps } from "react";

export function VintageMascot(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 120 140"
      fill="none"
      role="img"
      aria-label="Illustration du gardien du musée, avec chapeau et moustache"
      {...props}
    >
      <ellipse cx="60" cy="132" rx="39" ry="6" fill="#17120F" opacity=".18" />
      <path d="M25 128c2-26 14-39 35-39s33 13 35 39H25Z" fill="#385047" stroke="#1D312B" strokeWidth="3" />
      <path d="m47 91 13 14 13-14-5-8H52l-5 8Z" fill="#D9B889" />
      <path d="m45 94 15 14 15-14-6-5H51l-6 5Z" fill="#F2E3C9" />
      <path d="M44 52c0-19 7-30 16-30s16 11 16 30v17c0 14-7 23-16 23s-16-9-16-23V52Z" fill="#EAC49A" stroke="#684A36" strokeWidth="3" />
      <path d="M45 55c3-4 8-5 12-3m7 0c4-2 9-1 12 3" stroke="#684A36" strokeWidth="3" strokeLinecap="round" />
      <circle cx="52" cy="59" r="2" fill="#342820" />
      <circle cx="68" cy="59" r="2" fill="#342820" />
      <path d="M60 60c-1 5-3 8-1 9" stroke="#9D7254" strokeWidth="2" strokeLinecap="round" />
      <path d="M60 72c-5-5-11-4-15-1 3 8 8 11 15 6 7 5 12 2 15-6-4-3-10-4-15 1Z" fill="#49352A" />
      <path d="M38 43c2-19 10-29 22-29s20 10 22 29H38Z" fill="#49352A" stroke="#30231B" strokeWidth="3" />
      <path d="M34 45h52c3 0 5 2 5 5v2H29v-2c0-3 2-5 5-5Z" fill="#806044" stroke="#49352A" strokeWidth="3" />
      <path d="M39 39h42" stroke="#D0A36A" strokeWidth="4" />
      <path d="m47 107 13 10-12 11-13-5 5-12 7-4Zm26 0-13 10 12 11 13-5-5-12-7-4Z" fill="#D9B889" />
      <path d="M60 108v24" stroke="#D9B889" strokeWidth="3" />
    </svg>
  );
}
