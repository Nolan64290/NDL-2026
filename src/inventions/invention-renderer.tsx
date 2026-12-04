"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { inventionLoaders } from "./registry";
import { InventionErrorBoundary } from "./error-boundary";

const inventionComponents = {
  "time-machine": dynamic(inventionLoaders["time-machine"], {
    loading: () => <div className="panel p-8 text-slate-300">Chargement de l&apos;invention…</div>,
  }),
  "flying-car": dynamic(inventionLoaders["flying-car"], {
    loading: () => <div className="panel p-8 text-slate-300">Chargement de l&apos;invention…</div>,
  }),
  "brick_break": dynamic(inventionLoaders["brick_break"], {
    loading: () => <div className="panel p-8 text-slate-300">Chargement de l&apos;invention…</div>,
  }),
};

type Props = { slug: string };

export function InventionRenderer({ slug }: Props) {
  const Component = useMemo(
    () => inventionComponents[slug as keyof typeof inventionComponents],
    [slug],
  );

  if (!Component) {
    return <div className="panel p-8">Le module de cette invention n&apos;est pas encore raccordé.</div>;
  }

  return (
    <div className={slug === "brick_break" ? undefined : "panel overflow-hidden p-5 sm:p-8"}>
      <InventionErrorBoundary key={slug} inventionTitle={slug}>
        <Component />
      </InventionErrorBoundary>
    </div>
  );
}
