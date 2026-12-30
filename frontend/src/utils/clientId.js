const KEY = "careergraph-client-id";
let memoryId = null;

function makeId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** A random ID that ties saved analyses to this browser. It is not a login. */
export function getClientId() {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored) return stored;
    const created = makeId();
    localStorage.setItem(KEY, created);
    return created;
  } catch {
    // Storage blocked (for example private mode): the ID lasts only until the tab closes
    memoryId ??= makeId();
    return memoryId;
  }
}


