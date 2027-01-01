import { unsubscribe } from '@/lib/db/newsletter'

// Gmail, Yahoo and Apple Mail call this when someone presses the Unsubscribe button they show next
// to the sender's name. It has to work straight away, without a page to confirm on (RFC 8058).
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get('token')
  if (!token) return new Response('Missing token', { status: 400 })

  await unsubscribe(token)
  return new Response('Unsubscribed')
}
