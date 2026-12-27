/** A MongoDB-style id made on this phone, so a record added offline already has the id the server will keep. */
export function objectId() {
  const time = Math.floor(Date.now() / 1000).toString(16).padStart(8, "0");
  const rest = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
  return time + rest;
}
