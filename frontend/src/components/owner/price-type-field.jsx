"use client";

import { useLayoutEffect, useRef } from "react";

const OPTIONS = [
  { value: "cash", label: "Tunai" },
  { value: "online", label: "Online" },
  { value: "credit", label: "Kredit" },
];

const rupiah = (value) => `Rp ${new Intl.NumberFormat("id-ID").format(value)}`;
const thousands = (value) =>
  String(value ?? "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export function getMarkup(type, value, subtotal) {
  return type === "cash" ? 0 : Math.max(Number(value) - subtotal, 0);
}

/* "" = valid */
export function getPriceTypeError(type, value, subtotal) {
  if (type === "cash") return "";
  if (value === "") return "Isi total harganya.";
  if (type === "credit" && Number(value) <= subtotal) {
    return `Harga kredit harus lebih besar dari subtotal (${rupiah(subtotal)}).`;
  }
  if (type === "online" && Number(value) < subtotal) {
    return `Harga online tidak boleh di bawah subtotal (${rupiah(subtotal)}).`;
  }
  return "";
}

export function getInitialPriceType(invoice) {
  if (Number(invoice.online_markup) > 0) return "online";
  if (Number(invoice.credit_markup) > 0) return "credit";
  return "cash";
}

/* Untuk PATCH: kalau ada perubahan, kedua field dikirim sekaligus. */
export function getPriceTypePayload(type, markup, invoice) {
  const next = {
    online_markup: type === "online" && markup > 0 ? markup : null,
    credit_markup: type === "credit" && markup > 0 ? markup : null,
  };
  const changed = Object.keys(next).some(
    (key) => (next[key] ?? 0) !== (Number(invoice[key]) || 0),
  );
  return changed ? next : {};
}

export default function PriceTypeField({
  type,
  onTypeChange,
  value,
  onChange,
  subtotal,
  error,
  disabled,
}) {
  const inputRef = useRef(null);
  const caretDigits = useRef(null);
  const label = type === "online" ? "online" : "kredit";

  useLayoutEffect(() => {
    if (caretDigits.current === null || !inputRef.current) return;
    const text = thousands(value);
    let position = 0;
    let found = 0;
    while (position < text.length && found < caretDigits.current) {
      if (/\d/.test(text[position])) found++;
      position++;
    }
    inputRef.current.setSelectionRange(position, position);
    caretDigits.current = null;
  }, [value]);

  function handleChange(event) {
    const { value: raw, selectionStart } = event.target;
    const digits = raw.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    if (digits.length > 12) return;
    caretDigits.current = raw
      .slice(0, selectionStart)
      .replace(/\D/g, "").length;
    onChange(digits);
  }

  return (
    <fieldset className="rounded-xl border border-second/30 p-4">
      <legend className="px-2 text-sm font-semibold text-second">
        Tipe harga
      </legend>

      <div className="grid grid-cols-3 gap-2">
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-2 py-2 text-sm font-semibold ${
              type === option.value
                ? "border-second4 bg-second4/10 text-second4"
                : "border-second/30 text-second/70"
            }`}
          >
            <input
              type="radio"
              name="price_type"
              value={option.value}
              checked={type === option.value}
              onChange={() => onTypeChange(option.value)}
              disabled={disabled}
              className="size-4 accent-second4"
            />
            {option.label}
          </label>
        ))}
      </div>

      {type !== "cash" && (
        <div className="mt-4">
          <label
            htmlFor="price_value"
            className="mb-2 block text-sm font-semibold text-second"
          >
            Harga {label} sebelum diskon
          </label>
          <input
            ref={inputRef}
            id="price_value"
            name="price_value"
            inputMode="numeric"
            autoComplete="off"
            value={thousands(value)}
            onChange={handleChange}
            disabled={disabled}
            placeholder="0"
            aria-invalid={error ? true : undefined}
            aria-describedby="price_value-desc"
            className={`w-full rounded-xl border bg-primary px-4 py-2 text-base tabular-nums text-second outline-none focus:ring-4 ${
              error
                ? "border-second2 focus:ring-second2/15"
                : "border-second/30 focus:border-second4 focus:ring-second4/15"
            }`}
          />
          <p
            id="price_value-desc"
            className={`mt-2 text-sm ${error ? "text-second2" : "text-second/60"}`}
          >
            {error ||
              `Subtotal ${rupiah(subtotal)} · Selisih ${label} ${rupiah(getMarkup(type, value, subtotal))}`}
          </p>
        </div>
      )}
    </fieldset>
  );
}
