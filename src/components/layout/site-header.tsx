import Image from "next/image";
import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="museum-header">
      <Link href="/" className="museum-brand">
        Musée Pau&apos;liakov
        <Image src="/logo-pauliakov.webp" alt="" width={44} height={44} unoptimized />
      </Link>
      <Link href="/inventions/brick_break" className="museum-game-link">Casse-briques</Link>
    </header>
  );
}
