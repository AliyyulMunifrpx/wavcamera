"use client";

import { useId } from "react";
import { QRCodeSVG } from "qrcode.react";

/*
 * Kartu portrait 540 x 856 = rasio 54 : 85,6.
 * Posisi semua data dinamis FIX. Yang bisa diganti hanya background (dan warna teks).
 * bgUrl mengganti seluruh latar, termasuk ornamen (garis, bunga, renda).
 */

const PURPLE = "#3f1152";
const ORANGE = "#f5a130";
const RED = "#e0364f";
const FLOWER = "#8b35b5";
const FONT = "'Outfit', 'Poppins', ui-sans-serif, system-ui, Arial, sans-serif";

export const strapUngu = { color: PURPLE, edge: "#2a0938", accent: ORANGE };

// Menyempitkan teks yang terlalu panjang supaya tidak keluar kartu.
function fit(text, maxChars, maxWidth) {
  return text.length > maxChars
    ? { textLength: maxWidth, lengthAdjust: "spacingAndGlyphs" }
    : {};
}

function Flower({ x, y, size = 1, color = FLOWER, opacity = 1 }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${size})`}
      fill={color}
      opacity={opacity}
    >
      {[0, 90, 180, 270].map((r) => (
        <path
          key={r}
          transform={`rotate(${r})`}
          d="M0 0 C-14 -8 -13 -22 -5 -21 L0 -17 L5 -21 C13 -22 14 -8 0 0Z"
        />
      ))}
      <circle r="3.5" fill="#fff" opacity="0.8" />
    </g>
  );
}

// Ornamen bulat 8 kelopak untuk motif samar dan renda.
function Rosette({ x, y, r, color, opacity = 1 }) {
  return (
    <g transform={`translate(${x} ${y})`} fill={color} opacity={opacity}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <ellipse cy={-r * 0.62} rx={r * 0.17} ry={r * 0.34} />
          <circle cy={-r} r={r * 0.11} />
        </g>
      ))}
      <circle r={r * 0.25} />
    </g>
  );
}

function Wave() {
  return (
    <>
      <path
        d="M-10 445 C60 405 150 408 240 445 S420 495 550 415"
        fill="none"
        stroke={ORANGE}
        strokeWidth="6"
      />
      <Flower x={318} y={466} />
    </>
  );
}

function Card({ label, className, bgUrl, footer, children }) {
  const clip = `${useId().replace(/[^a-zA-Z0-9_-]/g, "")}-clip`;
  return (
    <svg
      viewBox="0 0 540 856"
      role="img"
      aria-label={label}
      className={className}
      fontFamily={FONT}
      style={{ WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}
    >
      <clipPath id={clip}>
        <rect width="540" height="856" rx="32" />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {bgUrl ? (
          <image
            href={bgUrl}
            width="540"
            height="856"
            preserveAspectRatio="xMidYMid slice"
          />
        ) : (
          <>
            <rect width="540" height="856" fill={PURPLE} />
            {/* motif samar */}
            <Rosette x={270} y={270} r={210} color="#a0216f" opacity={0.13} />
            {[
              [40, 530],
              [125, 545],
              [420, 555],
              [505, 535],
            ].map(([x, y]) => (
              <Rosette
                key={x}
                x={x}
                y={y}
                r={38}
                color="#c0306a"
                opacity={0.28}
              />
            ))}
            {/* bagian putih bawah dengan pinggiran renda */}
            <rect y="668" width="540" height="188" fill="#fff" />
            {Array.from({ length: 14 }, (_, i) => (
              <g key={i}>
                <Rosette x={i * 42} y={668} r={20} color={RED} />
                <Rosette x={i * 42 + 21} y={662} r={11} color={RED} />
              </g>
            ))}
            <Wave />
          </>
        )}
        {children}
        <text
          x="270"
          y="808"
          textAnchor="middle"
          fill={PURPLE}
          fontSize="128"
          fontWeight="800"
          textLength="360"
          lengthAdjust="spacingAndGlyphs"
        >
          {footer}
        </text>
      </g>
    </svg>
  );
}

export function MemberCardFront({ customer, store, bgUrl, className }) {
  const storeName = (store?.name ?? "Nama Toko").trim();
  const name = (customer?.name ?? "").trim() || "Nama Pelanggan";
  const words = name.split(/\s+/);
  const lines = words.length > 1 ? [words[0], words.slice(1).join(" ")] : words;
  const date = new Date(customer?.created_at ?? "");
  const valid = !Number.isNaN(date.getTime());
  const part = (options) =>
    date.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", ...options });
  const id = String(customer?.id ?? "-");

  return (
    <Card
      label={`Kartu member ${name}, tampak depan`}
      className={className}
      bgUrl={bgUrl}
      footer="MEMBER"
    >
      {/* kiri atas: logo dan nama toko */}
      {store?.logo_url && (
        <image href={store.logo_url} x="34" y="52" width="48" height="48" />
      )}
      <text
        x={store?.logo_url ? 94 : 34}
        y="84"
        fill="#fff"
        fontSize="22"
        fontWeight="700"
        {...fit(storeName, 24, 330)}
      >
        {storeName}
      </text>

      {/* judul besar: nama pelanggan */}
      <g textAnchor="middle" fontWeight="900">
        {lines.map((line, i) => (
          <text
            key={i}
            x="270"
            y={(lines.length > 1 ? 260 : 310) + i * 118}
            fontSize={Math.min(138, Math.round(780 / line.length))}
            fill={i ? ORANGE : "#fff"}
            {...fit(line, 11, 440)}
          >
            {line}
          </text>
        ))}
      </g>

      {/* kotak tanggal: bulan dan tahun bergabung */}
      {valid && (
        <g textAnchor="middle" fill="#fff">
          <rect x="197" y="497" width="70" height="56" rx="13" fill={RED} />
          <rect x="262" y="514" width="16" height="22" fill="#8c2a6b" />
          <rect x="273" y="506" width="70" height="56" rx="13" fill="#f47b20" />
          <g fontSize="38" fontWeight="700">
            <text x="232" y="539">
              {part({ month: "2-digit" })}
            </text>
            <text x="308" y="548">
              {part({ year: "2-digit" })}
            </text>
          </g>
          <text x="270" y="594" fontSize="25">
            {part({ month: "long", year: "numeric" })}
          </text>
          <text x="270" y="622" fontSize="21">
            Member sejak
          </text>
        </g>
      )}
      <text
        x="270"
        y="842"
        textAnchor="middle"
        fill={PURPLE}
        fontSize="15"
        opacity="0.7"
        {...fit(id, 40, 440)}
      >
        ID {id}
      </text>
    </Card>
  );
}

export function MemberCardBack({ store, bgUrl, qrValue, className }) {
  const name = store?.name ?? "Nama Toko";
  return (
    <Card
      label="Kartu member, tampak belakang"
      className={className}
      bgUrl={bgUrl}
      footer="SCAN"
    >
      <text
        x="270"
        y="120"
        textAnchor="middle"
        fill="#fff"
        fontSize="40"
        fontWeight="800"
        {...fit(name, 20, 440)}
      >
        {name}
      </text>
      <rect x="122" y="160" width="296" height="296" rx="20" fill="#fff" />
      {qrValue && (
        <QRCodeSVG
          value={qrValue}
          x={140}
          y={178}
          size={260}
          level="M"
          fgColor="#1d0626"
          bgColor="#ffffff"
        />
      )}
    </Card>
  );
}
