"use client";

import { useEffect, useRef } from "react";
import { CopilotWidget } from "@/inventions/copilote/components/copilot-widget";

export default function HomePage() {
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const iframe = frame.current;
    if (!iframe) return;
    let observer: ResizeObserver | undefined;
    function connect() {
      const doc = iframe?.contentDocument;
      const main = doc?.querySelector("main");
      if (!iframe || !doc || !main) return;
      observer?.disconnect();
      resize();
      observer = new ResizeObserver(() => {
        iframe.style.height = Math.ceil(main.getBoundingClientRect().height) + "px";
      });
      observer.observe(main);
    }
    function resize() {
      const header = document.querySelector("header");
      iframe?.contentDocument?.documentElement.style.setProperty(
        "--visit-height", (window.innerHeight - (header?.offsetHeight ?? 0)) + "px"
      );
    }
    iframe.addEventListener("load", connect);
    window.addEventListener("resize", resize);
    connect();
    return () => {
      observer?.disconnect();
      iframe.removeEventListener("load", connect);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <main className="museum-home">
      <iframe ref={frame} src="/galerie/index.html" title="Visite interactive du Musée Pau'liakov" />
      <CopilotWidget />
    </main>
  );
}
