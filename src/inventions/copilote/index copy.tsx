"use client";

import { motion } from "motion/react";
import { Plane } from "lucide-react";

export default function FlyingCarInvention() {
  return (
    <section className="grid gap-8 py-5 md:grid-cols-[.8fr_1.2fr] md:items-center">
      <div>
        <p className="eyebrow">Mobilité · Futur</p>
        <h2 className="mt-3 text-3xl font-semibold">Prendre la voie des airs.</h2>
        <p className="muted mt-4 leading-7">
          La voiture volante promet de réinventer les déplacements urbains. Cette carte est un second exemple de module autonome.
        </p>
      </div>
      <div className="flex min-h-56 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950">
        <motion.div
          animate={{ y: [0, -14, 0], rotate: [-3, 2, -3] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        >
          <Plane size={104} strokeWidth={1} className="text-teal-200" />
        </motion.div>
      </div>
    </section>
  );
}
