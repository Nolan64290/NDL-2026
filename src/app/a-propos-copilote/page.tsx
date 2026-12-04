import type { Metadata } from "next";
import { CopilotGrimoire } from "@/inventions/copilote/components/copilot-grimoire";

export const metadata: Metadata = {
  title: "Comment marche notre copilote ? | Le Musée des possibles",
  description:
    "Consultez le grimoire du Gardien : son rôle, ses données, ses limites et les épreuves du jury.",
};

export default function CopilotAboutPage() {
  return <CopilotGrimoire openOnMount />;
}
