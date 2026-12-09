"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, FileText, X } from "lucide-react";
import type { FeatureItem } from "@/lib/health-pillars";

export type CertificateConfig = {
  /** Icon of the pillar this certificate belongs to (e.g. "🌾" or "🦴"). */
  icon: string;
  /** Index to use if the icon isn't found in the list. */
  fallbackIndex?: number;
  /** URL of the PDF shown in the viewer, e.g. "/certificates/gluten-free-certificate.pdf" */
  href: string;
  /** Heading of the modal and accessible name of the dialog. */
  title: string;
  /** Hint shown on the clickable card. */
  viewLabel: string;
  closeLabel: string;
  newTabLabel: string;
  /** Shown if the PDF cannot be previewed in the modal. */
  fallbackLabel?: string;
};

type HealthPillarsProps = {
  items: FeatureItem[];
  className?: string;
  variant?: "raised" | "flat";
  /** Certificates to attach to individual pillars. */
  certificates?: CertificateConfig[];
};

const accents = [
  {
    ring: "ring-leaf-100",
    halo: "bg-leaf-50",
    bar: "from-leaf-400 to-leaf-600",
    text: "text-leaf-700",
    glow: "bg-leaf-300/35",
  },
  {
    ring: "ring-corn-200",
    halo: "bg-corn-100",
    bar: "from-corn-300 to-corn-500",
    text: "text-corn-700",
    glow: "bg-corn-300/40",
  },
  {
    ring: "ring-paprika-100",
    halo: "bg-paprika-100",
    bar: "from-paprika-300 to-paprika-500",
    text: "text-paprika-600",
    glow: "bg-paprika-200/45",
  },
];

export function HealthPillars({
  items,
  className = "",
  variant = "raised",
  certificates = [],
}: HealthPillarsProps) {
  const [active, setActive] = useState<CertificateConfig | null>(null);
  const [mounted, setMounted] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Load the PDF via fetch and show it from a blob URL. The browser's built-in
  // PDF viewer refuses to render PDFs framed by the native viewer when the
  // response carries X-Frame-Options/frame-ancestors — fetching the bytes
  // sidesteps that, so the certificate works inside the modal everywhere.
  useEffect(() => {
    if (!active) {
      setPdfUrl(null);
      setPdfError(false);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    setPdfUrl(null);
    setPdfError(false);

    (async () => {
      try {
        const response = await fetch(active.href);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const raw = await response.blob();
        const blob =
          raw.type === "application/pdf" ? raw : new Blob([raw], { type: "application/pdf" });
        createdUrl = URL.createObjectURL(blob);
        if (cancelled) {
          URL.revokeObjectURL(createdUrl);
          return;
        }
        setPdfUrl(createdUrl);
      } catch {
        if (!cancelled) setPdfError(true);
      }
    })();

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [active]);

  if (items.length === 0) {
    return null;
  }

  // Map each certificate to the pillar it belongs to (by icon, then fallback index).
  const certificateByIndex = new Map<number, CertificateConfig>();
  for (const cert of certificates) {
    const found = items.findIndex((item) => item.icon === cert.icon);
    const index = found >= 0 ? found : (cert.fallbackIndex ?? 0);
    if (index >= 0 && index < items.length) {
      certificateByIndex.set(index, cert);
    }
  }

  return (
    <>
      <div className={`grid gap-4 sm:grid-cols-3 sm:gap-5 ${className}`}>
        {items.map((item, index) => {
          const accent = accents[index % accents.length];
          const cert = certificateByIndex.get(index);
          const cardClass = `group relative w-full overflow-hidden rounded-card-lg bg-surface p-7 text-center ring-1 ${accent.ring} ${
            variant === "raised" ? "shadow-lift" : "shadow-soft"
          } transition-all duration-400 hover:-translate-y-1.5`;

          const content = (
            <>
              <span
                className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${accent.bar}`}
                aria-hidden
              />
              <span
                className={`pointer-events-none absolute -bottom-16 start-1/2 h-40 w-40 -translate-x-1/2 rounded-full blur-3xl transition-opacity duration-500 group-hover:opacity-100 ${accent.glow} opacity-0`}
                aria-hidden
              />

              <span
                className={`relative mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full text-[30px] ${accent.halo} transition-transform duration-400 group-hover:scale-110`}
              >
                {item.icon}
              </span>

              <h3 className={`relative mb-2 text-[17px] font-black tracking-tight ${accent.text}`}>
                {item.title}
              </h3>
              <p className="relative text-[13px] leading-[1.95] text-ink-mute">{item.desc}</p>

              {cert && (
                <span
                  className={`relative mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold ring-1 ${accent.halo} ${accent.text} ${accent.ring}`}
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden />
                  {cert.viewLabel}
                </span>
              )}
            </>
          );

          if (cert) {
            return (
              <button
                key={item.title ?? index}
                type="button"
                onClick={() => setActive(cert)}
                aria-haspopup="dialog"
                aria-label={`${item.title ?? ""} — ${cert.viewLabel}`}
                className={`${cardClass} cursor-pointer hover:ring-2 hover:ring-leaf-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf-400`}
              >
                {content}
              </button>
            );
          }

          return (
            <div key={item.title ?? index} className={cardClass}>
              {content}
            </div>
          );
        })}
      </div>

      {active &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={active.title}
            onClick={() => setActive(null)}
          >
            <div
              className="relative flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-card-lg bg-white shadow-lift"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 md:px-5">
                <h2 className="text-[14px] font-black leading-tight text-ink md:text-[15px]">
                  {active.title}
                </h2>
                <div className="flex flex-shrink-0 items-center gap-2">
                  <a
                    href={active.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[12px] font-bold text-leaf-700 transition-colors hover:bg-leaf-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    {active.newTabLabel}
                  </a>
                  <button
                    type="button"
                    aria-label={active.closeLabel}
                    onClick={() => setActive(null)}
                    className="grid h-9 w-9 place-items-center rounded-full bg-cream text-ink-soft transition-colors hover:bg-leaf-50 hover:text-leaf-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="relative min-h-0 flex-1 bg-cream">
                {pdfError ? (
                  <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
                    {active.fallbackLabel && (
                      <p className="max-w-sm text-[13px] leading-[1.9] text-ink-mute">
                        {active.fallbackLabel}
                      </p>
                    )}
                    <a
                      href={active.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-leaf-600 px-4 py-2 text-[12px] font-bold text-white transition-colors hover:bg-leaf-700"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      {active.newTabLabel}
                    </a>
                  </div>
                ) : pdfUrl ? (
                  <iframe
                    src={`${pdfUrl}#view=FitH`}
                    title={active.title}
                    className="h-full w-full"
                  />
                ) : (
                  <div className="grid h-full place-items-center" role="status" aria-live="polite">
                    <span className="h-8 w-8 animate-spin rounded-full border-2 border-leaf-200 border-t-leaf-600" />
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
