import { notFound } from "next/navigation";
import Link from "next/link";
import { inventionManifests } from "@/inventions/registry";
import { InventionRenderer } from "@/inventions/invention-renderer";

export function generateStaticParams() {
  return inventionManifests.map((invention) => ({ slug: invention.slug }));
}

export default async function InventionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const invention = inventionManifests.find((item) => item.slug === slug);

  if (!invention) notFound();
  const isBrickBreak = slug === "brick_break";

  return (
    <main className="page-shell py-12">
      <div className="mb-8">
        {isBrickBreak ? (
          <div className="brick-break-title-row">
            <div className="brick-break-title-copy">
              <h1 className="text-4xl font-semibold sm:text-5xl">{invention.title}</h1>
              <p className="muted mt-3 max-w-2xl leading-7">{invention.description}</p>
            </div>
            <Link className="brick-break-page-back-button" href="/">
              Abandonner comme un lâche et rentrer à la maison
            </Link>
          </div>
        ) : (
          <>
            <p className="eyebrow">{invention.era} · {invention.category}</p>
            <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">{invention.title}</h1>
            <p className="muted mt-3 max-w-2xl leading-7">{invention.description}</p>
          </>
        )}
      </div>
      <InventionRenderer slug={slug} />
    </main>
  );
}
