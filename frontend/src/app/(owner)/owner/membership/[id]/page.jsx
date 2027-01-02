"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link.js";
import { useParams } from "next/navigation.js";
import { FiArrowLeft, FiDownload, FiSliders } from "react-icons/fi";

import { useGetCustomer } from "../../../../features/customer/hooks.js";
import {
  MemberCardBack,
  MemberCardFront,
} from "../../../../../components/owner/member-card.jsx";
import { downloadCardPng } from "../../../../../components/owner/download-card.js";
import { useGetStore } from "../../../../features/store/hooks.js";
import notify from "../../../../../lib/notify.js";
import HangingCard3D from "../../../../../components/owner/hanging-card.jsx";

const BTN =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-second4/40";
const BTN_OUTLINE = `${BTN} border border-second/30 text-second hover:border-second4 hover:text-second4`;

const subscribe = () => () => {};

export default function MemberCardPage() {
  const { id } = useParams();
  // Kosong saat render di server, terisi di browser.
  const origin = useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => "",
  );

  const customerQuery = useGetCustomer(id);
  const storeQuery = useGetStore();

  const frontRef = useRef(null);
  const backRef = useRef(null);
  const [downloading, setDownloading] = useState("");

  if (customerQuery.isPending || storeQuery.isPending) {
    return (
      <div className="mx-auto w-full max-w-screen-xl pb-16">
        <div className="h-64 animate-pulse rounded-2xl bg-second/10" />
      </div>
    );
  }

  const customer = customerQuery.data?.data ?? customerQuery.data;
  const store = storeQuery.data?.data ?? storeQuery.data;

  if (!customer || !store) {
    return (
      <div className="mx-auto flex w-full max-w-screen-xl flex-col items-center gap-4 rounded-2xl border border-second2/30 bg-second2/5 px-4 py-16 text-center">
        <p className="text-sm font-semibold text-second">
          Gagal memuat kartu membership.
        </p>
        <button
          type="button"
          onClick={() => {
            customerQuery.refetch();
            storeQuery.refetch();
          }}
          className={BTN_OUTLINE}
        >
          Coba lagi
        </button>
      </div>
    );
  }

  const card = {
    customer,
    store,
    theme: store.member_card_theme ?? "light",
  };
  const qrValue = origin ? `${origin}/owner/customers/${customer.id}` : "";
  const cardClass = "h-full w-full";

  async function handleDownload(side, ref) {
    setDownloading(side);
    try {
      const svg = ref.current.querySelector("svg");
      await downloadCardPng(svg, `member-${customer.id}-${side}.png`);
    } catch {
      notify.error("Gagal mengunduh kartu. Periksa koneksi lalu coba lagi.");
    } finally {
      setDownloading("");
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-screen-xl flex-col gap-8 bg-primary pb-16">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-second sm:text-3xl">
            Kartu <span className="text-grad">Membership</span>
          </h1>
          <p className="mt-2 break-all text-sm text-second/60">
            {customer.name} · <span className="font-mono">{customer.id}</span>
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href="/owner/membership" className={BTN_OUTLINE}>
            <FiArrowLeft size={16} aria-hidden="true" />
            Kembali
          </Link>
          <Link href="/owner/membership/design" className={BTN_OUTLINE}>
            <FiSliders size={16} aria-hidden="true" />
            Atur desain
          </Link>
        </div>
      </header>

      <HangingCard3D
        strap={{ label: store.name }}
        frontRef={frontRef}
        backRef={backRef}
        front={
          <MemberCardFront
            {...card}
            bgUrl={store.member_card_bg_url}
            className={cardClass}
          />
        }
        back={
          <MemberCardBack
            {...card}
            bgUrl={store.member_card_back_bg_url}
            qrValue={qrValue}
            className={cardClass}
          />
        }
      />

      <div className="flex flex-col justify-center gap-2 sm:flex-row">
        {[
          { side: "depan", label: "Unduh depan", ref: frontRef },
          { side: "belakang", label: "Unduh belakang", ref: backRef },
        ].map((item) => (
          <button
            key={item.side}
            type="button"
            disabled={Boolean(downloading) || !origin}
            onClick={() => handleDownload(item.side, item.ref)}
            className={`${BTN} bg-grad text-primary hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60`}
          >
            <FiDownload size={16} aria-hidden="true" />
            {downloading === item.side ? "Menyiapkan…" : item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
