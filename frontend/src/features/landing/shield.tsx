import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

export function Shield() {
  const image = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(false);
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
        setActive(Boolean(dispose));
      } catch {
        setActive(false);
      }
    }
    function refresh() {
      dispose?.();
      setActive(false);
      if (!paused) void start();
    }
    refresh();
    media.addEventListener("change", refresh);
    return () => {
      stopped = true;
      media.removeEventListener("change", refresh);
      dispose?.();
    };
  }, [paused]);
  return (
    <>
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
      {(active || paused) && (
        <button
          className="fg-pause"
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={paused ? "Phát chuyển động" : "Tạm dừng chuyển động"}
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
        </button>
      )}
    </>
  );
}
