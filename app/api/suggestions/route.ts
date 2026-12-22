import { getSuggestions } from '@/lib/search'

export const revalidate = 3600

export async function GET() {
  return Response.json(await getSuggestions())
}
