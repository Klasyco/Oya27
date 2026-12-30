import { deployVersion } from '../../../lib/deployment'

export const dynamic = 'force-dynamic'

export function GET() {
  return Response.json({ version: deployVersion }, { headers: { 'Cache-Control': 'no-store' } })
}
