import { useEffect, useRef } from "react";

export function Shield() {
  const image = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined;
    let stopped = false;
    async function start() {
      const img = image.current,
        view = canvas.current;
      if (!img || !view || media.matches) return;
      try {
        const [scene] = await Promise.all([
          import("./shield-scene"),
          img.decode(),
        ]);
        if (stopped || media.matches) return;
        dispose = scene.mountShield(view, img);
      } catch {
        // Keep the static shield if the scene cannot load.
      }
    }
    function refresh() {
      dispose?.();
      dispose = undefined;
      void start();
    }
    refresh();
    media.addEventListener("change", refresh);
    return () => {
      stopped = true;
      media.removeEventListener("change", refresh);
      dispose?.();
    };
  }, []);
  return (
    <div className="fg-art" aria-hidden="true">
      <div className="fg-dial" />
      <img
        src="/shield.webp"
        alt=""
        ref={image}
        fetchPriority="high"
        width="1254"
        height="1254"
      />
      <canvas ref={canvas} />
    </div>
  );
}
