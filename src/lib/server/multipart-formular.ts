// Gemeinsame Begrenzung des gesamten Multipart-Streams vor dem Parsen.
export async function leseBegrenztesFormular(request: Request, maxBytes: number, zuGross: Error): Promise<FormData> {
  const laenge = request.headers?.get('content-length');
  if (laenge && /^\d+$/.test(laenge) && Number(laenge) > maxBytes) {
    throw zuGross;
  }
  if (!request.body) return request.formData();
  const reader = request.body.getReader();
  const teile: Uint8Array[] = [];
  let gesamt = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      gesamt += value.length;
      if (gesamt > maxBytes) {
        void reader.cancel().catch(() => {});
        throw zuGross;
      }
      teile.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(gesamt);
  let offset = 0;
  for (const teil of teile) {
    bytes.set(teil, offset);
    offset += teil.length;
  }
  const contentType = request.headers.get('content-type');
  if (!contentType) throw new Error('Content-Type fehlt.');
  return new Response(bytes, { headers: { 'Content-Type': contentType } }).formData();
}
