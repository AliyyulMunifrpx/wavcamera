"use client";

import { useRef, useState } from "react";
import { FiRefreshCw } from "react-icons/fi";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const REST = { x: 0, y: 0 };

const faceStyle = {
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
};

/** Kartu 3D: geser untuk memutar, klik untuk membalik. Murni CSS transform. */
export default function Card3D({ front, back, frontRef, backRef }) {
  const [flip, setFlip] = useState(0); // kelipatan 180 derajat
  const [tilt, setTilt] = useState(REST);
  const [dragging, setDragging] = useState(false);
  const drag = useRef(null);

  const turn = (direction = 1) => setFlip((value) => value + 180 * direction);

  function handlePointerDown(event) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, dx: 0, moved: false };
    setDragging(true);
  }

  function handlePointerMove(event) {
    const start = drag.current;
    if (start) {
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      start.dx = dx;
      if (Math.hypot(dx, dy) > 6) start.moved = true;
      setTilt({ x: clamp(-dy * 0.3, -35, 35), y: dx * 0.6 });
      return;
    }
    // Mouse hanya melintas: miringkan sedikit mengikuti kursor.
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - box.left) / box.width - 0.5;
    const py = (event.clientY - box.top) / box.height - 0.5;
    setTilt({ x: -py * 16, y: px * 20 });
  }

  function endDrag(cancelled) {
    const start = drag.current;
    if (!start) return;
    drag.current = null;
    setDragging(false);
    setTilt(REST);
    if (cancelled) return;
    if (!start.moved) turn();
    else if (Math.abs(start.dx) > 90) turn(Math.sign(start.dx));
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        role="button"
        tabIndex={0}
        aria-label="Balik kartu membership"
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            turn();
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => endDrag(false)}
        onPointerCancel={() => endDrag(true)}
        onPointerLeave={() => !drag.current && setTilt(REST)}
        className="w-full max-w-xs cursor-grab select-none rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-second4/40 active:cursor-grabbing"
        // pan-y: di HP, geser vertikal tetap menggulir halaman.
        style={{ perspective: "1200px", touchAction: "pan-y" }}
      >
        <div
          className="relative motion-reduce:!transition-none"
          style={{
            aspectRatio: "540 / 856",
            transformStyle: "preserve-3d",
            transform: `rotateX(${tilt.x}deg) rotateY(${flip + tilt.y}deg)`,
            transition: dragging
              ? "none"
              : "transform 600ms cubic-bezier(.2,.8,.2,1)",
          }}
        >
          <div ref={frontRef} className="absolute inset-0" style={faceStyle}>
            {front}
          </div>
          <div
            ref={backRef}
            className="absolute inset-0"
            style={{ ...faceStyle, transform: "rotateY(180deg)" }}
          >
            {back}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => turn()}
        className="inline-flex items-center gap-2 text-sm font-semibold text-second/60 hover:text-second4"
      >
        <FiRefreshCw size={14} aria-hidden="true" />
        Balik kartu
      </button>
    </div>
  );
}
