"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, Printer } from "lucide-react";
import { formatDisplayDate } from "@/lib/membership";
import type { Member } from "@/types/gym";

export function MemberQrPass({
  member,
  gymName,
}: {
  member: Member;
  gymName: string;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(member.member_id, {
      width: 220,
      margin: 1,
      color: {
        dark: "#191D23",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [member.member_id]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${member.member_id}-pass.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="mt-4 rounded-[20px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-5 text-center">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-accent)]">
        {gymName} Member Pass
      </div>
      <div className="mt-1 font-display text-lg font-bold text-[var(--color-text-primary)]">
        {member.name}
      </div>
      <div className="text-xs text-[var(--color-text-secondary)]">
        {member.member_id} · {member.plan} · Exp{" "}
        {formatDisplayDate(member.expiry_date, { includeYear: true })}
      </div>

      <div className="mx-auto mt-4 flex h-[180px] w-[180px] items-center justify-center rounded-[18px] bg-white p-2.5 shadow-[var(--shadow-sm)]">
        {dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={dataUrl}
            alt={`QR Pass for ${member.name}`}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="text-xs text-slate-400">Generating QR...</div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleDownload}
          disabled={!dataUrl}
          className="ms-btn-secondary flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          Save PNG
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="ms-btn-primary flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold"
        >
          <Printer className="h-3.5 w-3.5" />
          Print Pass
        </button>
      </div>
    </div>
  );
}
