"use client";

import dynamic from "next/dynamic";
import { useMemo, type ComponentType } from "react";
import { inventionLoaders, type InventionSlug } from "./registry";
import { InventionErrorBoundary } from "./error-boundary";

const inventionComponents = Object.fromEntries(
  (
    Object.entries(inventionLoaders) as [
      InventionSlug,
      () => Promise<{ default: ComponentType }>,
    ][]
  ).map(([slug, loader]) => [
    slug,
    dynamic(loader, {
      loading: () => (
        <div className="panel p-8 text-slate-300">
          Chargement de l&apos;invention…
        </div>
      ),
    }),
  ]),
) as Record<InventionSlug, ComponentType>;

type Props = { slug: string };

export function InventionRenderer({ slug }: Props) {
  const Component = useMemo(
    () => inventionComponents[slug as InventionSlug],
    [slug],
  );

  if (!Component) {
    return (
      <div className="panel p-8">
        Le module de cette invention n&apos;est pas encore raccordé.
      </div>
    );
  }

  return (
    <div className={slug === "brick_break" ? undefined : "panel overflow-hidden p-5 sm:p-8"}>
      <InventionErrorBoundary key={slug} inventionTitle={slug}>
        <Component />
      </InventionErrorBoundary>
    </div>
  );
}