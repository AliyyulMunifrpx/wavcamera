"use client";

import { useLayoutEffect, useRef } from "react";

const TYPES = {
  credit: { id: "credit_price", name: "kredit" },
  online: { id: "online_price", name: "online" },
};

const rupiah = (value) => `Rp ${new Intl.NumberFormat("id-ID").format(value)}`;

const thousands = (value) =>
  String(value ?? "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/* "" = valid */
export function getPriceError(type, enabled, value, basePrice) {
  const { name } = TYPES[type];
  if (!enabled) return "";
  if (value === "") return `Isi total harga ${name}.`;
  // Kredit harus lebih besar, online boleh sama dengan subtotal.
  const tooLow =
    type === "credit" ? Number(value) <= basePrice : Number(value) < basePrice;
  return tooLow
    ? `Harga ${name} terlalu rendah. Subtotal ${rupiah(basePrice)}.`
    : "";
}

export const getCreditError = (enabled, value, basePrice) =>
  getPriceError("credit", enabled, value, basePrice);

export default function CreditPriceField({
  type = "credit",
  enabled,
  onToggle,
  value,
  onChange,
  cashPrice, // subtotal sebelum diskon
  error,
  disabled,
}) {
  const { id, name } = TYPES[type];
  const inputRef = useRef(null);
  const caretDigits = useRef(null);

  // Jaga posisi kursor setelah titik ribuan ditambahkan.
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

  const markup = Number(value) - cashPrice;

  return (
    <div
      className={`rounded-xl border p-4 ${enabled ? "border-second4 bg-second4/5" : "border-second/30"}`}
    >
      <label className="flex cursor-pointer items-center gap-4">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => onToggle(event.target.checked)}
          disabled={disabled}
          className="size-4 shrink-0 accent-second4"
        />
        <span>
          <span className="block text-sm font-semibold text-second">
            Harga {name} (atur total sendiri)
          </span>
          <span className="mt-2 block text-sm text-second/60">
            Subtotal sebelum diskon: {rupiah(cashPrice)}
          </span>
        </span>
      </label>

      {enabled && (
        <div className="mt-4">
          <label
            htmlFor={id}
            className="mb-2 block text-sm font-semibold text-second"
          >
            Harga {name} sebelum diskon
          </label>
          <input
            ref={inputRef}
            id={id}
            name={id}
            inputMode="numeric"
            autoComplete="off"
            value={thousands(value)}
            onChange={handleChange}
            disabled={disabled}
            placeholder="0"
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-desc`}
            className={`w-full rounded-xl border bg-primary px-4 py-2 text-base tabular-nums text-second outline-none focus:ring-4 ${
              error
                ? "border-second2 focus:ring-second2/15"
                : "border-second/30 focus:border-second4 focus:ring-second4/15"
            }`}
          />
          <p
            id={`${id}-desc`}
            className={`mt-2 text-sm ${error ? "text-second2" : "text-second/60"}`}
          >
            {error ||
              (markup > 0
                ? `Selisih ${name} ${rupiah(markup)}`
                : "Diskon dipotong otomatis dari harga ini.")}
          </p>
        </div>
      )}
    </div>
  );
}
