"use client";

import { useState, useRef } from "react";
import type { AnalyzeInvestmentResponse } from "@/types/investment";

interface ExportPDFProps {
  result: AnalyzeInvestmentResponse;
  reportRef: React.RefObject<HTMLDivElement | null>;
}

export function ExportPDF({ result, reportRef }: ExportPDFProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Prevent double-click
  const exportingRef = useRef(false);

  const handleExport = async () => {
    if (exportingRef.current || !reportRef.current) return;
    exportingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      // Dynamic import to keep these large libs out of the initial bundle
      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import("jspdf"),
        import("html2canvas"),
      ]);

      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        // Prevent blank white areas in dark mode
        backgroundColor: null,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const usableW = pdfW - margin * 2;
      const imgH = (canvas.height * usableW) / canvas.width;

      // Cover header
      pdf.setFillColor(15, 17, 23);
      pdf.rect(0, 0, pdfW, 28, "F");
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(16);
      pdf.setFont("helvetica", "bold");
      pdf.text("PropInvest AI — Investment Report", pdfW / 2, 13, { align: "center" });
      pdf.setFontSize(9);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(156, 163, 175);
      pdf.text(
        `Generated ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`,
        pdfW / 2,
        21,
        { align: "center" }
      );

      // Content: paginate if taller than one page
      const contentY = 32;
      const availableH = pdfH - contentY - margin;

      if (imgH <= availableH) {
        pdf.addImage(imgData, "PNG", margin, contentY, usableW, imgH);
      } else {
        // Multi-page: slice the image
        const totalPages = Math.ceil(imgH / availableH);
        for (let page = 0; page < totalPages; page++) {
          if (page > 0) pdf.addPage();
          const yOffset = -(page * availableH);
          pdf.addImage(imgData, "PNG", margin, contentY + yOffset, usableW, imgH);
        }
      }

      // Footer on each page
      const pageCount = pdf.getNumberOfPages();
      pdf.setTextColor(156, 163, 175);
      pdf.setFontSize(8);
      for (let i = 1; i <= pageCount; i++) {
        pdf.setPage(i);
        pdf.text(
          `PropInvest AI  ·  Page ${i} of ${pageCount}  ·  Not financial advice`,
          pdfW / 2,
          pdfH - 5,
          { align: "center" }
        );
      }

      const name =
        (result.deal_analysis?.label ?? "report")
          .toLowerCase()
          .replace(/\s+/g, "-");
      pdf.save(`propinvest-${name}-${Date.now()}.pdf`);
    } catch (e) {
      console.error("[ExportPDF] error:", e);
      setError("Export failed. Please try again.");
    } finally {
      setLoading(false);
      exportingRef.current = false;
    }
  };

  return (
    <div className="relative">
      <button
        onClick={handleExport}
        disabled={loading}
        aria-label="Export analysis as PDF"
        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Generating…
          </span>
        ) : (
          "Export PDF"
        )}
      </button>
      {error && (
        <p className="absolute top-full mt-1 right-0 text-xs text-rose-600 whitespace-nowrap">
          {error}
        </p>
      )}
    </div>
  );
}
