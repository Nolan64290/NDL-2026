import RotatingExhibit from "@/components/museum/rotating-exhibit";
import { notFound } from "next/navigation";

const models: Record<string, { file: string; label: string }> = {
  tmax: { file: "tmax-3d.glb", label: "TMAX" },
  casino20: { file: "machine_a_sous_3d.glb", label: "Machine à sous" },
  chaussure: { file: "chaussure-mcqueen-3d.glb", label: "Sabots de course" },
  desassembleur: { file: "desassembleur-3d.glb", label: "Désassembleur" },
  offshore: { file: "offshore-3d.glb", label: "Île offshore" },
  coca: { file: "coca-zero-3d.glb", label: "Coca-Cola Zero" },
  kfc: { file: "kfc-3d.glb", label: "Plateau KFC" },
  airpods: { file: "airpods-3d-voxel.glb", label: "AirPods" },
  puff: { file: "puff_3d.glb", label: "Puff quantique" },
  pancreas: { file: "pancreas-3d.glb", label: "Pancréas" },
};

export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(models).map(objet => ({ objet }));
}

export default async function ExhibitPage({ params }: { params: Promise<{ objet: string }> }) {
  const { objet } = await params;
  const model = models[objet];
  if (!model) notFound();
  return <RotatingExhibit src={`/galerie/objets/${model.file}`} label={model.label + " en 3D"} readyMessage="exhibit-ready" />;
}
