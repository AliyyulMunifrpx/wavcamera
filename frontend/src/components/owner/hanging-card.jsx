"use client";

import { useEffect, useRef } from "react";
import { LanyardStrap } from "./lanyard-strap.jsx";

// Dua helai tali dari atas, bertemu di kait.
const STRANDS = [
  [
    [
      [40, -40],
      [78, 40],
      [128, 138],
      [174, 208],
    ],
  ],
  [
    [
      [320, -40],
      [282, 40],
      [232, 138],
      [186, 208],
    ],
  ],
];

export default function HangingCard3D({
  front,
  back,
  frontRef,
  backRef,
  strap,
}) {
  const swingRef = useRef(null);
  const spinRef = useRef(null);
  // angle = putaran kartu (Y), swing = ayunan tali (Z); v* = kecepatannya.
  const s = useRef({
    angle: -25,
    target: 0,
    v: 0,
    swing: 4,
    vs: 0,
    drag: null,
  });

  useEffect(() => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let frame;
    const tick = () => {
      const m = s.current;
      if (reduce) {
        m.swing = 0;
        if (!m.drag) m.angle = m.target;
      } else {
        if (!m.drag) {
          m.v = (m.v + (m.target - m.angle) * 0.02) * 0.9;
          m.angle += m.v;
        }
        m.vs = (m.vs - m.swing * 0.006) * 0.985;
        m.swing += m.vs;
      }
      swingRef.current.style.transform = `rotateZ(${m.swing}deg)`;
      spinRef.current.style.transform = `rotateY(${m.angle}deg)`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  function down(event) {
    event.currentTarget.setPointerCapture(event.pointerId);
    s.current.drag = {
      x: event.clientX,
      last: event.clientX,
      start: s.current.angle,
    };
  }

  function move(event) {
    const m = s.current;
    if (!m.drag) return;
    m.angle = m.drag.start + (event.clientX - m.drag.x) * 0.6;
    m.vs -= (event.clientX - m.drag.last) * 0.004;
    m.drag.last = event.clientX;
  }

  function up(event) {
    const m = s.current;
    if (!m.drag) return;
    const tapped = Math.abs(event.clientX - m.drag.x) < 6;
    m.target = tapped ? m.target + 180 : Math.round(m.angle / 180) * 180;
    if (tapped) m.vs += 0.25;
    m.drag = null;
  }

  function key(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    s.current.target += 180;
  }

  const face = {
    position: "absolute",
    inset: 0,
    backfaceVisibility: "hidden",
    WebkitBackfaceVisibility: "hidden",
  };

  const slot = {
    position: "absolute",
    top: "2.2%",
    left: "41%",
    width: "18%",
    height: "2%",
    borderRadius: 99,
    background: "#2d0718",
    boxShadow: "0 0 0 1px #ffffff55",
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        overflow: "hidden",
        paddingBottom: 32,
      }}
    >
      <div
        ref={swingRef}
        style={{
          width: "min(300px, 80vw)",
          transformOrigin: "50% 0",
          userSelect: "none",
        }}
      >
        <svg
          viewBox="0 0 360 290"
          style={{
            display: "block",
            width: "120%",
            marginLeft: "-10%",
            marginBottom: "-9%",
            position: "relative",
            zIndex: 1,
            overflow: "visible",
            pointerEvents: "none",
          }}
          aria-hidden="true"
        >
          <defs>
            <filter id="blur" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
            <linearGradient
              id="metal"
              gradientUnits="userSpaceOnUse"
              x1="152"
              y1="0"
              x2="208"
              y2="0"
            >
              <stop offset="0" stopColor="#f4f4f4" />
              <stop offset="0.5" stopColor="#85858b" />
              <stop offset="1" stopColor="#d9d9dc" />
            </linearGradient>
          </defs>
          {STRANDS.map((segments, i) => (
            <LanyardStrap
              key={i}
              segments={segments}
              design={{ width: 34, spacing: 400, ...strap }}
            />
          ))}
          {/* Urutan pengait: penjepit tali, ring-D, swivel, lalu lobster claw yang masuk ke lubang kartu */}
          <path
            d="M151 194 H209 L204 220 Q203 225 197 225 H163 Q157 225 156 220 Z"
            fill="url(#metal)"
            stroke="#5c5c62"
          />
          <path
            d="M156 203 H204 M159 215 H201"
            stroke="#5c5c62"
            strokeWidth="1.5"
          />
          <path
            d="M168 224 H192 C192 246 168 246 168 224 Z"
            fill="none"
            stroke="url(#metal)"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <circle cx="180" cy="243" r="5" fill="url(#metal)" stroke="#5c5c62" />
          <rect
            x="173"
            y="247"
            width="14"
            height="7"
            rx="2"
            fill="url(#metal)"
            stroke="#5c5c62"
          />
          {/* bagian bawah claw dipotong di tengah lubang, jadi terlihat menembus kartu */}
          <clipPath id="above-slot">
            <rect x="140" y="240" width="80" height="38" />
          </clipPath>
          <g clipPath="url(#above-slot)">
            <path
              d="M175 253 H185 C196 261 198 279 188 287 C180 293 168 288 170 278 L176 278 C176 283 182 284 186 280 C191 274 188 264 180 260 L175 258 Z"
              fill="url(#metal)"
              stroke="#5c5c62"
              strokeLinejoin="round"
            />
            <path
              d="M175 257 L173 279"
              stroke="url(#metal)"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
            />
            <circle
              cx="171"
              cy="264"
              r="3"
              fill="url(#metal)"
              stroke="#5c5c62"
            />
          </g>
        </svg>

        <div style={{ perspective: 1200 }}>
          <div
            ref={spinRef}
            role="button"
            tabIndex={0}
            aria-label="Balik kartu member. Geser untuk memutar."
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onKeyDown={key}
            style={{
              position: "relative",
              aspectRatio: "540 / 856",
              transformStyle: "preserve-3d",
              cursor: "grab",
              touchAction: "pan-y",
            }}
          >
            {/* lapisan tengah memberi ketebalan kartu */}
            {[-3, -2, -1, 0, 1, 2, 3].map((z) => (
              <div
                key={z}
                style={{
                  position: "absolute",
                  inset: 1,
                  borderRadius: "6% / 3.8%",
                  background: "#b9a7ae",
                  transform: `translateZ(${z}px)`,
                }}
              />
            ))}
            <div
              ref={frontRef}
              style={{ ...face, transform: "translateZ(4px)" }}
            >
              {front}
              <span style={slot} />
            </div>
            <div
              ref={backRef}
              style={{ ...face, transform: "rotateY(180deg) translateZ(4px)" }}
            >
              {back}
              <span style={slot} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
