export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function safeFilename(name: string): string {
  const cleaned = name.replace(/[^\w#.+-]+/g, " ").trim();
  return cleaned.length > 0 ? cleaned : "GrooveLab";
}
