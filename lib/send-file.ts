/** Send a file to a signed upload link (from lib/photo-storage.ts). */
export async function sendFile(uploadUrl: string, file: Blob): Promise<void> {
  const res = await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } })
  if (!res.ok) throw new Error((await res.text()) || `Upload failed (${res.status})`)
}
