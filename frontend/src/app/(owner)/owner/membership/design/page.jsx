"use client";

import { useEffect, useState } from "react";
import Link from "next/link.js";
import { FiArrowLeft, FiSave, FiTrash2, FiUpload } from "react-icons/fi";

import {
  useGetStore,
  useUpdateStore,
} from "../../../../features/store/hooks.js";
import notify from "../../../../../lib/notify.js";
import { normalizeApiError } from "../../../../../lib/api/errors.js";
import {
  MemberCardBack,
  MemberCardFront,
} from "../../../../../components/owner/member-card.jsx";

const BTN =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-second4/40 disabled:cursor-not-allowed disabled:opacity-50";
const BTN_OUTLINE = `${BTN} border border-second/30 text-second hover:border-second4 hover:text-second4`;

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024;
const CARD_RATIO = 54 / 85.6; // portrait

const SIDES = [
  {
    key: "front",
    label: "Background depan",
    field: "member_card_bg",
    removeField: "remove_member_card_bg",
    urlKey: "member_card_bg_url",
  },
  {
    key: "back",
    label: "Background belakang",
    field: "member_card_back_bg",
    removeField: "remove_member_card_back_bg",
    urlKey: "member_card_back_bg_url",
  },
];

const EMPTY_SIDE = { file: null, preview: "", remove: false, error: "" };

const ERROR_MESSAGES = {
  INVALID_CARD_RATIO: "Gambar harus portrait dengan rasio 54 : 85,6.",
  CARD_IMAGE_TOO_SMALL: "Tinggi gambar minimal 800 px.",
  CARD_CONFLICT: "Background depan tidak bisa diunggah dan dihapus sekaligus.",
  CARD_BACK_CONFLICT:
    "Background belakang tidak bisa diunggah dan dihapus sekaligus.",
  INVALID_IMAGE_FIELD: "Nama field file tidak dikenali server.",
};

const SAMPLE_CUSTOMER = {
  id: "cust-contoh-123456",
  name: "Nama Pelanggan",
  created_at: "2026-01-15T00:00:00+07:00",
};

async function validateImage(file) {
  if (!IMAGE_TYPES.includes(file.type))
    return "Format harus JPEG, PNG, atau WebP.";
  if (file.size > MAX_SIZE) return "Ukuran file maksimal 5 MB.";

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return "Gambar tidak bisa dibaca.";
  }
  const { width, height } = bitmap;
  bitmap.close();

  if (height < 800) return ERROR_MESSAGES.CARD_IMAGE_TOO_SMALL;
  if (Math.abs(width / height / CARD_RATIO - 1) > 0.02) {
    return ERROR_MESSAGES.INVALID_CARD_RATIO;
  }
  return "";
}

function BackgroundField({ side, state, savedUrl, disabled, onChange }) {
  const inputId = `card-bg-${side.key}`;

  async function handleFile(event) {
    const input = event.target;
    const selected = input.files?.[0];
    input.value = ""; // supaya file yang sama bisa dipilih lagi
    if (!selected) return;

    const error = await validateImage(selected);
    if (error) {
      onChange({ error });
      return;
    }
    onChange({
      file: selected,
      preview: URL.createObjectURL(selected),
      remove: false,
      error: "",
    });
  }

  return (
    <div className="min-w-0">
      <p className="mb-2 text-sm font-semibold text-second">{side.label}</p>
      <input
        id={inputId}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        onChange={handleFile}
        disabled={disabled}
        className="sr-only"
      />
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={inputId} className={`${BTN_OUTLINE} cursor-pointer`}>
          <FiUpload size={16} aria-hidden="true" />
          Pilih gambar
        </label>
        {(state.file || (savedUrl && !state.remove)) && (
          <button
            type="button"
            disabled={disabled}
            // File baru dibatalkan dulu; background tersimpan dihapus.
            onClick={() =>
              onChange(
                state.file ? EMPTY_SIDE : { ...EMPTY_SIDE, remove: true },
              )
            }
            className={BTN_OUTLINE}
          >
            <FiTrash2 size={16} aria-hidden="true" />
            {state.file ? "Batalkan gambar" : "Pakai desain bawaan"}
          </button>
        )}
        {state.remove && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(EMPTY_SIDE)}
            className={BTN_OUTLINE}
          >
            Batal hapus
          </button>
        )}
      </div>
      {state.file && (
        <p className="mt-2 break-all text-xs text-second">{state.file.name}</p>
      )}
      {state.error && (
        <p role="alert" className="mt-2 text-xs text-second2">
          {state.error}
        </p>
      )}
    </div>
  );
}

export default function MemberCardDesignPage() {
  const storeQuery = useGetStore();
  const updateStore = useUpdateStore();

  const [sides, setSides] = useState({ front: EMPTY_SIDE, back: EMPTY_SIDE });
  const [themeChoice, setThemeChoice] = useState(null);

  // Bebaskan URL pratinjau saat diganti atau saat halaman ditutup.
  const frontPreview = sides.front.preview;
  const backPreview = sides.back.preview;
  useEffect(
    () => () => {
      if (frontPreview) URL.revokeObjectURL(frontPreview);
    },
    [frontPreview],
  );
  useEffect(
    () => () => {
      if (backPreview) URL.revokeObjectURL(backPreview);
    },
    [backPreview],
  );

  if (storeQuery.isPending) {
    return (
      <div className="mx-auto w-full max-w-screen-xl pb-16">
        <div className="h-64 animate-pulse rounded-2xl bg-second/10" />
      </div>
    );
  }

  const store = storeQuery.data?.data ?? storeQuery.data;

  if (!store) {
    return (
      <div className="mx-auto flex w-full max-w-screen-xl flex-col items-center gap-4 py-16 text-center">
        <p className="text-sm font-semibold text-second">
          Gagal memuat data toko.
        </p>
        <button
          type="button"
          onClick={() => storeQuery.refetch()}
          className={BTN_OUTLINE}
        >
          Coba lagi
        </button>
      </div>
    );
  }

  const savedTheme = store.member_card_theme ?? "light";
  const theme = themeChoice ?? savedTheme;
  const [frontBg, backBg] = SIDES.map((side) => {
    const state = sides[side.key];
    return state.remove ? null : state.preview || store[side.urlKey];
  });
  const changed =
    theme !== savedTheme ||
    SIDES.some((side) => sides[side.key].file || sides[side.key].remove);
  const saving = updateStore.isPending;

  function updateSide(key, patch) {
    setSides((current) => ({
      ...current,
      [key]: { ...current[key], ...patch },
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData();
    for (const side of SIDES) {
      const state = sides[side.key];
      if (state.file) form.append(side.field, state.file);
      if (state.remove) form.append(side.removeField, "true");
    }
    if (theme !== savedTheme) form.append("member_card_theme", theme);

    try {
      await updateStore.mutateAsync(form);
      await storeQuery.refetch();
      setSides({ front: EMPTY_SIDE, back: EMPTY_SIDE });
      setThemeChoice(null);
      notify.success("Desain kartu disimpan.");
    } catch (error) {
      const code = error?.response?.data?.errors;
      notify.error(ERROR_MESSAGES[code] ?? normalizeApiError(error).message);
    }
  }

  const card = { customer: SAMPLE_CUSTOMER, store, theme };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-screen-xl flex-col gap-8 bg-primary pb-16">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-second sm:text-3xl">
            Atur <span className="text-grad">Desain Kartu</span>
          </h1>
          <p className="mt-2 text-sm text-second/60">
            Desain ini dipakai untuk semua kartu member di toko Anda.
          </p>
        </div>
        <Link href="/owner/membership" className={BTN_OUTLINE}>
          <FiArrowLeft size={16} aria-hidden="true" />
          Kembali
        </Link>
      </header>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-8 rounded-2xl border border-second/30 bg-primary p-4 shadow-xl shadow-second/5 sm:p-8"
      >
        <div>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
            {SIDES.map((side) => (
              <BackgroundField
                key={side.key}
                side={side}
                state={sides[side.key]}
                savedUrl={store[side.urlKey]}
                disabled={saving}
                onChange={(patch) => updateSide(side.key, patch)}
              />
            ))}
          </div>
          <p className="mt-4 text-xs text-second/60">
            Gambar portrait JPEG, PNG, atau WebP, maks 5 MB, rasio 54 : 85,6,
            tinggi minimal 800 px (disarankan 1010 x 1600).
          </p>
        </div>

        <fieldset disabled={saving}>
          <legend className="mb-2 text-sm font-semibold text-second">
            Warna teks
          </legend>
          <div className="flex flex-wrap gap-4 text-sm text-second">
            {[
              { value: "light", label: "Terang (background gelap)" },
              { value: "dark", label: "Gelap (background terang)" },
            ].map((option) => (
              <label key={option.value} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="theme"
                  value={option.value}
                  checked={theme === option.value}
                  onChange={() => setThemeChoice(option.value)}
                />
                {option.label}
              </label>
            ))}
          </div>
          {!frontBg && !backBg && (
            <p className="mt-2 text-xs text-second/60">
              Desain bawaan tidak terpengaruh pilihan ini.
            </p>
          )}
        </fieldset>

        <button
          type="submit"
          disabled={!changed || saving}
          className={`${BTN} w-full bg-grad text-primary hover:opacity-90 sm:w-fit`}
        >
          <FiSave size={16} aria-hidden="true" />
          {saving ? "Menyimpan…" : "Simpan desain"}
        </button>
      </form>

      <section
        aria-label="Pratinjau kartu"
        className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-8 sm:grid-cols-2"
      >
        <MemberCardFront
          {...card}
          bgUrl={frontBg}
          className="mx-auto h-auto w-full max-w-sm drop-shadow-xl"
        />
        <MemberCardBack
          {...card}
          bgUrl={backBg}
          qrValue="https://contoh.com/owner/customers/cust-contoh-123456"
          className="mx-auto h-auto w-full max-w-sm drop-shadow-xl"
        />
      </section>
    </div>
  );
}
