"use client";

import { useEffect, useState } from "react";
import Link from "next/link.js";
import {
  FiAlertTriangle,
  FiChevronLeft,
  FiChevronRight,
  FiCreditCard,
  FiLoader,
  FiRefreshCw,
  FiSearch,
  FiSliders,
  FiUsers,
  FiX,
} from "react-icons/fi";

import { useGetCustomers } from "../../../features/customer/hooks.js";
import notify from "../../../../lib/notify.js";
import { normalizeApiError } from "../../../../lib/api/errors.js";
import PrimaryButton from "../../../../components/primary-button.jsx";

/* -------------------------------------------------------------------------- */
/*  Design rules                                                              */
/* -------------------------------------------------------------------------- */

// Sesuaikan dengan route kartu membership Anda.
const MEMBERSHIP_CARD_PATH = (id) => `/owner/membership/${id}`;

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-second4/40";

const BTN_BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition touch-manipulation";

const labelClass = "mb-2 block text-sm font-semibold text-second";

function inputClass(hasError) {
  return [
    "w-full min-w-0 rounded-xl border bg-primary px-4 py-2 text-base text-second",
    "placeholder:text-second/35 transition-colors duration-150",
    "outline-none focus:ring-4",
    "disabled:cursor-not-allowed disabled:bg-second/5 disabled:text-second/50",
    hasError
      ? "border-second2 focus:border-second2 focus:ring-second2/15"
      : "border-second/30 hover:border-second/60 focus:border-second4 focus:ring-second4/15",
  ].join(" ");
}

const SORT_OPTIONS = [
  { value: "newest", label: "Terbaru" },
  { value: "name_asc", label: "Nama A–Z" },
  { value: "name_desc", label: "Nama Z–A" },
];

/* -------------------------------- Formatters ------------------------------ */

function formatNumber(number = 0) {
  return new Intl.NumberFormat("id-ID").format(number);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

// Hanya dianggap nomor kalau isinya angka/pemisah dan minimal 3 digit.
function isPhoneQuery(value) {
  const text = value.trim();
  return /^\+?[\d\s-]+$/.test(text) && text.replace(/\D/g, "").length >= 3;
}

function normalizeWhatsapp(value) {
  return value.replace(/\D/g, "").replace(/^0/, "62");
}

function sortCustomers(customers, sort) {
  if (sort === "newest") return customers;
  const direction = sort === "name_asc" ? 1 : -1;
  return [...customers].sort(
    (a, b) => direction * (a.name ?? "").localeCompare(b.name ?? "", "id"),
  );
}

/* ------------------------------ Small pieces ------------------------------ */

function MembershipButton({ customerId, className = "" }) {
  return (
    <PrimaryButton
      href={MEMBERSHIP_CARD_PATH(customerId)}
      className={className}
    >
      <FiCreditCard size={16} aria-hidden="true" />
      Membership
    </PrimaryButton>
  );
}

function PageTitle() {
  return (
    <div className="flex items-center gap-4">
      <div
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-grad text-primary shadow-lg shadow-second4/20"
      >
        <FiUsers size={16} />
      </div>
      <div className="min-w-0">
        <h1 className="text-balance text-2xl font-bold tracking-tight text-second sm:text-3xl">
          Data <span className="text-grad">Membership</span>
        </h1>
        <p className="mt-2 text-pretty text-sm text-second/60">
          Cari pelanggan dan buka kartu membership mereka.
        </p>
      </div>
    </div>
  );
}

/* -------------------------------- Skeleton ------------------------------- */

function LoadingState() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-screen-xl flex-col gap-8 bg-primary pb-16">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="size-8 shrink-0 animate-pulse rounded-xl bg-second/10" />
          <div className="min-w-0 space-y-2">
            <div className="h-8 w-64 animate-pulse rounded-lg bg-second/10" />
            <div className="h-4 w-80 animate-pulse rounded bg-second/10" />
          </div>
        </div>
        <div className="h-8 w-40 animate-pulse rounded-xl bg-second/10" />
      </header>
      <div className="h-48 animate-pulse rounded-2xl bg-second/10" />
      <div className="h-64 animate-pulse rounded-2xl bg-second/10" />
    </div>
  );
}

/* ---------------------------------- Page --------------------------------- */

export default function Membership() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // API hanya menerima `search` dan `page`; urutan diproses di browser.
  const { data, isPending, isError, isFetching, error, refetch } =
    useGetCustomers({ search, page: currentPage });

  useEffect(() => {
    if (!isError || !error) return;
    notify.error(normalizeApiError(error).message);
  }, [isError, error]);

  const customers = sortCustomers(data?.data ?? [], sort);
  const paging = data?.paging;

  const totalCustomers = paging?.total ?? customers.length;
  const totalPages = Math.max(1, paging?.total_pages ?? 1);
  const safePage = paging?.page ?? currentPage;
  const perPage = paging?.per_page ?? customers.length;
  const startItem = totalCustomers === 0 ? 0 : (safePage - 1) * perPage + 1;
  const endItem = Math.min(safePage * perPage, totalCustomers);

  const hasFilters = search !== "";

  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setSort("newest");
    setCurrentPage(1);
  }

  if (isPending) {
    return <LoadingState />;
  }

  if (isError && !data) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-screen-xl flex-col gap-8 bg-primary pb-16">
        <header>
          <PageTitle />
        </header>
        <div className="flex flex-col items-center justify-center rounded-2xl border border-second2/30 bg-second2/5 px-4 py-16 text-center">
          <FiAlertTriangle
            size={32}
            className="text-second2"
            aria-hidden="true"
          />
          <h2 className="mt-4 text-lg font-bold text-second">
            Gagal memuat data pelanggan
          </h2>
          <p className="mt-2 max-w-md text-sm text-second/60">
            Periksa koneksi atau pencarian Anda, lalu coba kembali.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className={`${BTN_BASE} border border-second/30 text-second hover:border-second2 hover:text-second2 ${FOCUS_RING}`}
              >
                Reset pencarian
              </button>
            )}
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className={`${BTN_BASE} bg-grad text-primary shadow-lg shadow-second4/25 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`}
            >
              <FiRefreshCw
                size={16}
                className={
                  isFetching ? "animate-spin motion-reduce:animate-none" : ""
                }
                aria-hidden="true"
              />
              {isFetching ? "Memuat…" : "Coba lagi"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-screen-xl flex-col gap-8 bg-primary pb-16">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageTitle />

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Link
            href="/owner/membership/design"
            className={`${BTN_BASE} w-full bg-grad text-primary shadow-lg shadow-second4/25 hover:opacity-90 sm:w-auto ${FOCUS_RING}`}
          >
            <FiSliders size={16} aria-hidden="true" />
            Atur desain
          </Link>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label="Perbarui data pelanggan"
            className={`${BTN_BASE} w-full border border-second/30 text-second hover:border-second4 hover:text-second4 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto ${FOCUS_RING}`}
          >
            <FiRefreshCw
              size={16}
              className={
                isFetching ? "animate-spin motion-reduce:animate-none" : ""
              }
              aria-hidden="true"
            />
            {isFetching ? "Memperbarui…" : "Perbarui"}
          </button>
        </div>
      </header>

      {/* Banner error partial */}
      {isError && data && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-xl border border-second2/30 bg-second2/5 px-4 py-2 text-sm text-second2 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="flex items-center gap-2">
            <FiAlertTriangle size={16} aria-hidden="true" />
            Gagal memperbarui data. Menampilkan data terakhir.
          </span>
          <button
            type="button"
            onClick={() => refetch()}
            className={`${BTN_BASE} w-fit border border-second2/40 text-second2 hover:bg-second2/10 ${FOCUS_RING}`}
          >
            Coba lagi
          </button>
        </div>
      )}

      {/* Pencarian */}
      <section
        aria-label="Pencarian pelanggan"
        className="flex min-w-0 flex-col gap-8 rounded-2xl border border-second/30 bg-primary p-4 shadow-xl shadow-second/5 sm:p-8"
      >
        <div>
          <h2 className="text-lg font-bold text-second">Filter</h2>
          <p className="mt-2 text-pretty text-sm text-second/60">
            Cari pelanggan berdasarkan nama, ID, atau nomor WhatsApp.
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <label htmlFor="customer-search" className={labelClass}>
              Cari pelanggan
            </label>

            <div className="flex">
              <span
                aria-hidden="true"
                className="inline-flex shrink-0 items-center rounded-l-xl border border-r-0 border-second/30 bg-second/5 px-4 text-second/60"
              >
                <FiSearch size={16} />
              </span>

              <input
                id="customer-search"
                name="customer-search"
                type="search"
                autoComplete="off"
                spellCheck={false}
                maxLength={100}
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari nama, ID pelanggan, atau WhatsApp (08…/62…)…"
                className={`${inputClass(false)} rounded-l-none`}
              />
            </div>

            {isPhoneQuery(searchInput) && (
              <p className="mt-2 text-xs text-second/60">
                Mencari nomor WhatsApp sebagai{" "}
                <span className="font-mono font-semibold text-second">
                  {normalizeWhatsapp(searchInput)}
                </span>
              </p>
            )}
          </div>

          <div className="sm:w-56">
            <label htmlFor="customer-sort" className={labelClass}>
              Urutkan
            </label>

            <select
              id="customer-sort"
              name="customer-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className={inputClass(false)}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {sort !== "newest" && (
              <p className="mt-2 text-xs text-second/60">
                Urutan berlaku untuk halaman ini saja.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Judul daftar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-second">Daftar pelanggan</h2>
          <p
            className="mt-2 text-sm tabular-nums text-second/60"
            aria-live="polite"
          >
            Menampilkan {formatNumber(startItem)}–{formatNumber(endItem)} dari{" "}
            {formatNumber(totalCustomers)} pelanggan
          </p>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className={`${BTN_BASE} w-fit border border-second/30 text-second hover:border-second2 hover:text-second2 ${FOCUS_RING}`}
          >
            <FiX size={16} aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      {/* Daftar pelanggan */}
      <div className="relative min-h-40">
        {isFetching && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-10 flex items-start justify-center rounded-2xl bg-primary/75 pt-10 backdrop-blur-[2px]"
          >
            <div className="flex items-center gap-2 rounded-xl border border-second/30 bg-primary px-4 py-2 shadow-xl shadow-second/5">
              <FiLoader
                className="animate-spin motion-reduce:animate-none text-second4"
                size={16}
                aria-hidden="true"
              />
              <span className="text-sm font-medium text-second">
                Memperbarui data…
              </span>
            </div>
          </div>
        )}

        {customers.length > 0 ? (
          <div
            className={`transition-opacity duration-200 ${
              isFetching ? "opacity-40" : "opacity-100"
            }`}
          >
            {/* Tabel (desktop) */}
            <div className="hidden overflow-hidden rounded-2xl bg-primary shadow-xl shadow-second/5 lg:block">
              <div className="overflow-x-auto">
                <table className="min-w-full text-left">
                  <thead className="bg-grad text-xs text-primary">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Pelanggan
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        WhatsApp
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Terdaftar
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-semibold"
                      >
                        Aksi
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-second/10">
                    {customers.map((customer, i) => (
                      <tr
                        key={customer.id}
                        className={`align-top transition-colors hover:bg-second/20 ${i % 2 === 0 ? "" : "bg-second3/20"}`}
                      >
                        <td className="px-4 py-4">
                          <Link
                            href={MEMBERSHIP_CARD_PATH(customer.id)}
                            className={`break-words rounded-sm text-sm font-semibold text-second underline-offset-4 hover:text-second4 hover:underline ${FOCUS_RING}`}
                          >
                            {customer.name ?? "—"}
                          </Link>
                          <p className="mt-2 break-all font-mono text-xs text-second/60">
                            {customer.id}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-sm tabular-nums text-second/70">
                          {customer.whatsapp ?? "—"}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-sm tabular-nums text-second/70">
                          {formatDate(customer.created_at)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-right">
                          <MembershipButton customerId={customer.id} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Kartu (mobile & tablet) */}
            <ul className="flex flex-col gap-4 lg:hidden">
              {customers.map((customer) => (
                <li key={customer.id}>
                  <article className="flex min-w-0 flex-col gap-4 rounded-2xl border border-second/30 bg-primary p-4 shadow-xl shadow-second/5 transition-colors hover:border-second4 hover:bg-second4/5">
                    <div className="min-w-0">
                      <Link
                        href={MEMBERSHIP_CARD_PATH(customer.id)}
                        className={`break-words rounded-sm text-sm font-semibold text-second underline-offset-4 hover:text-second4 hover:underline ${FOCUS_RING}`}
                      >
                        {customer.name ?? "—"}
                      </Link>
                      <p className="mt-2 break-all font-mono text-xs text-second/60">
                        {customer.id}
                      </p>
                    </div>

                    <dl className="grid grid-cols-2 gap-4 border-t border-second/30 pt-4 text-sm">
                      <div className="min-w-0">
                        <dt className="text-xs text-second/60">WhatsApp</dt>
                        <dd className="mt-2 break-all font-semibold tabular-nums text-second">
                          {customer.whatsapp ?? "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-second/60">Terdaftar</dt>
                        <dd className="mt-2 font-semibold tabular-nums text-second">
                          {formatDate(customer.created_at)}
                        </dd>
                      </div>
                    </dl>

                    <MembershipButton
                      customerId={customer.id}
                      className="w-full"
                    />
                  </article>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-second/30 bg-primary px-4 py-16 text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-second/10 text-second">
              <FiUsers size={24} aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-second">
              {hasFilters ? "Pelanggan tidak ditemukan" : "Belum ada pelanggan"}
            </h3>
            <p className="mt-2 max-w-sm text-sm text-second/60">
              {hasFilters
                ? "Tidak ada pelanggan yang cocok dengan pencarian."
                : "Pelanggan yang terdaftar akan muncul di sini."}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className={`${BTN_BASE} mt-4 border border-second/30 text-second hover:border-second2 hover:text-second2 ${FOCUS_RING}`}
              >
                Reset pencarian
              </button>
            )}
          </div>
        )}
      </div>

      {/* Paginasi */}
      {totalCustomers > 0 && (
        <nav
          aria-label="Paginasi pelanggan"
          className="flex flex-col gap-4 border-t border-second/30 pt-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm tabular-nums text-second/60">
            Halaman {formatNumber(safePage)} dari {formatNumber(totalPages)}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1 || isFetching}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              className={`${BTN_BASE} flex-1 border border-second/30 text-second hover:border-second4 hover:text-second4 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none ${FOCUS_RING}`}
            >
              <FiChevronLeft size={16} aria-hidden="true" />
              Sebelumnya
            </button>

            <button
              type="button"
              disabled={safePage >= totalPages || isFetching}
              onClick={() =>
                setCurrentPage((page) => Math.min(totalPages, page + 1))
              }
              className={`${BTN_BASE} flex-1 bg-grad text-primary shadow-lg shadow-second4/25 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none ${FOCUS_RING}`}
            >
              Berikutnya
              <FiChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
