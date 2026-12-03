/** Opens the panic form on the Anxiety page from anywhere (Today card, shortcuts). Optionally edits an existing entry. */
const KEY = "mojo.openPanic";

export function openPanicForm(id = "new") {
  sessionStorage.setItem(KEY, id);
  window.location.hash = "anxiety";
}

/** Read once by the Anxiety page. */
export function takePanicRequest(): string | null {
  const v = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  return v;
}
