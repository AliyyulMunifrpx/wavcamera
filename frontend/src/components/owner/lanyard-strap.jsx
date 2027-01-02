/*
 * Desain tali. Ganti lewat prop `design`, bentuk lengkungnya lewat `segments`
 * (kurva bezier kubik: [p0, p1, p2, p3]).
 */
export const defaultStrap = {
  color: "#541029",
  edge: "#3c0820",
  accent: "#e0a84a",
  textColor: "#ffffff",
  label: "Sumber Rejeki",
  sublabel: "Member",
  width: 58,
  spacing: 230, // jarak antar pengulangan logo
  logoUrl: null, // kalau diisi, menggantikan teks label
};

function point([a, b, c, d], t) {
  const u = 1 - t;
  return [0, 1].map(
    (i) =>
      u * u * u * a[i] +
      3 * u * u * t * b[i] +
      3 * u * t * t * c[i] +
      t * t * t * d[i],
  );
}

// Titik-titik berjarak rapat beserta sudut arahnya, untuk menempel motif di tali.
function sample(segments) {
  const pts = segments.flatMap((s) =>
    Array.from({ length: 121 }, (_, i) => point(s, i / 120)),
  );
  let length = 0;
  return pts.map((p, i) => {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    length += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    return {
      x: p[0],
      y: p[1],
      length,
      angle: Math.atan2(next[1] - prev[1], next[0] - prev[0]),
    };
  });
}

export function LanyardStrap({ segments, design }) {
  const d = { ...defaultStrap, ...design };
  const path = segments
    .map(([a, b, c, e], i) => `${i ? "" : `M${a}`} C${b} ${c} ${e}`)
    .join(" ");
  const pts = sample(segments);
  const total = pts[pts.length - 1].length;
  const marks = [];
  for (let at = d.spacing * 0.45; at < total - 40; at += d.spacing) {
    const place = (offset) => {
      const p = pts.find((q) => q.length >= offset) ?? pts[pts.length - 1];
      let deg = (p.angle * 180) / Math.PI;
      if (deg > 90) deg -= 180; // teks tidak boleh terbalik
      if (deg < -90) deg += 180;
      return `translate(${p.x} ${p.y}) rotate(${deg})`;
    };
    marks.push({ key: at, label: place(at), motif: place(at + d.spacing / 2) });
  }

  const wave = pts
    .map((p, i) => {
      const o = Math.sin(p.length / 28) * d.width * 0.26;
      const xy = `${(p.x - Math.sin(p.angle) * o).toFixed(1)} ${(p.y + Math.cos(p.angle) * o).toFixed(1)}`;
      const hidden = (q) => marks.some((m) => Math.abs(q.length - m.key) < 66);
      if (hidden(p)) return "";
      return `${i === 0 || hidden(pts[i - 1]) ? "M" : "L"}${xy}`;
    })
    .join("");

  return (
    <g fill="none">
      <path
        d={path}
        stroke="#000"
        strokeOpacity="0.28"
        strokeWidth={d.width}
        transform="translate(12 16)"
        filter="url(#blur)"
      />
      <path d={path} stroke={d.edge} strokeWidth={d.width} />
      <path d={path} stroke={d.color} strokeWidth={d.width - 5} />
      <path
        d={path}
        stroke="#fff"
        strokeOpacity="0.06"
        strokeWidth={d.width - 12}
        strokeDasharray="1.5 2.5"
      />
      <path d={wave} stroke={d.accent} strokeWidth="2.5" />
      {marks.map((m) => (
        <g key={m.key}>
          <g transform={m.motif}>
            <path d="M0-13 L13 0 L0 13 L-13 0Z" fill={d.accent} />
            <circle r="4" fill={d.color} />
          </g>
          <g transform={m.label}>
            {d.logoUrl ? (
              <image href={d.logoUrl} x="-50" y="-19" width="100" height="38" />
            ) : (
              <g fill={d.textColor} textAnchor="middle" fontWeight="800">
                <text
                  y="2"
                  fontSize="17"
                  textLength={d.label.length > 11 ? 104 : undefined}
                  lengthAdjust="spacingAndGlyphs"
                >
                  {d.label}
                </text>
                <text y="16" fontSize="10" fill={d.accent} letterSpacing="2">
                  {d.sublabel}
                </text>
              </g>
            )}
          </g>
        </g>
      ))}
    </g>
  );
}
