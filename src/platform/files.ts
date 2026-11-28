/** Saving, sharing and copying through the phone's own menus. No server involved. */

export function downloadText(name: string, text: string, mime: string): Promise<void> {
  return new Promise((resolve) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: mime }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
      resolve();
    }, 500);
  });
}

/** Opens the share menu with a file (WhatsApp, Google Drive...). Rejects if sharing files is not possible. */
export async function shareFile(name: string, text: string, mime: string): Promise<void> {
  const file = new File([text], name, { type: mime });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], title: name });
    return;
  }
  throw new Error("file-share-unavailable");
}

export async function shareText(text: string): Promise<"shared" | "copied"> {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return "shared";
    } catch (e) {
      if ((e as Error)?.name === "AbortError") throw e;
    }
  }
  await copyText(text);
  return "copied";
}

export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand("copy");
  ta.remove();
  if (!ok) throw new Error("copy-failed");
}

export const isAbort = (e: unknown) => (e as Error)?.name === "AbortError";
