// Taking a fitting away (PRD, FR-15, FR-19, FR-20): to the clipboard and into a file.
// Only the text prompt() and designDocument() made goes to either (docs/SECURITY.md).

/**
 * Puts text on the clipboard, from a press. Rejects when the browser refuses. A text
 * still on its way is handed over as it comes: waiting for it first would lose the press.
 */
export async function toClipboard(text: string | Promise<string>): Promise<void> {
  if (typeof text === "string") return navigator.clipboard.writeText(text);
  const later = text.then((whole) => new Blob([whole], { type: "text/plain" }));
  return navigator.clipboard.write([new ClipboardItem({ "text/plain": later })]);
}

export function toFile(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Revoked at once, some browsers have not begun to read it.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
