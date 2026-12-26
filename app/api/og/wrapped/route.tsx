import { renderCard } from '../../../../lib/og'
export const runtime = 'edge'
export function GET(request: Request) { return renderCard(request, 'wrapped') }
