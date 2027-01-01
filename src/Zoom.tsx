import { useState, useEffect, useRef, type ReactNode } from "react";
export default function Zoom({ children }: { children: ReactNode }) {
  const [size, set] = useState(16);
  const box = useRef<HTMLDivElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const distance = useRef(0);
  function adjust(n: number) {
    set((old) => Math.min(84, Math.max(12, old + n)));
  }
  useEffect(() => {
    const el = box.current!;
    let frame = 0;
    const wheel = (e: WheelEvent) => {
      if (e.shiftKey) {
        el.scrollTop += e.deltaY;
        e.preventDefault();
        return;
      }
      e.preventDefault();
      if (frame) return;
      frame = requestAnimationFrame(() => {
        adjust(e.deltaY < 0 ? 5 : -5);
        frame = 0;
      });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", wheel);
      cancelAnimationFrame(frame);
    };
  }, []);
  function end(id: number) {
    fingers.current.delete(id);
    distance.current = 0;
  }
  return (
    <>
      <div className="zoomControls">
        <button
          className="small"
          aria-label="Zoom out"
          disabled={size === 12}
          onClick={() => adjust(-14)}
        >
          −
        </button>
        <button className="bare" onClick={() => set(16)}>
          Reset · {Math.round((size / 16) * 100)}%
        </button>
        <button
          className="small"
          aria-label="Zoom in"
          disabled={size === 84}
          onClick={() => adjust(14)}
        >
          +
        </button>
      </div>
      <div
        className={"zoomBoard " + (size >= 40 ? "legible" : "")}
        ref={box}
        style={{ "--cell": size + "px" } as React.CSSProperties}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse") return;
          fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (fingers.current.size === 2)
            for (const id of fingers.current.keys())
              box.current?.setPointerCapture(id);
        }}
        onPointerMove={(e) => {
          const prev = fingers.current.get(e.pointerId);
          if (!prev) return;
          const x = e.clientX,
            y = e.clientY;
          fingers.current.set(e.pointerId, { x, y });
          if (fingers.current.size === 1) {
            box.current!.scrollTop += prev.y - y;
            return;
          }
          const [a, b] = fingers.current.values();
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance.current) adjust((dist - distance.current) / 3);
          distance.current = dist;
        }}
        onPointerCancel={(e) => end(e.pointerId)}
        onPointerUp={(e) => end(e.pointerId)}
      >
        {children}
      </div>
    </>
  );
}
