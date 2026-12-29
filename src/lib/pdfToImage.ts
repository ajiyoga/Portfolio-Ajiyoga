"use client";

export async function generatePdfThumbnail(file: File): Promise<File | null> {
  if (typeof window === "undefined") return null;

  const pdfjsLib = await import("pdfjs-dist");
  // Sesuaikan ekstensi (.mjs atau .js) dengan hasil salin di langkah 1
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  let pdf: Awaited<typeof loadingTask.promise> | null = null;

  try {
    pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 1.5 });

    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Latar putih agar halaman PDF transparan tidak menjadi hitam di JPG
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      canvas,
      viewport,
    } as Parameters<typeof page.render>[0]).promise;

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.85),
    );
    if (!blob) return null;

    const safeName = file.name
      .replace(/\.pdf$/i, "")
      .replace(/[^a-zA-Z0-9-_]/g, "_");

    return new File([blob], `${safeName}-thumb.jpg`, { type: "image/jpeg" });
  } finally {
    await pdf?.cleanup();
    await loadingTask.destroy();
  }
}
