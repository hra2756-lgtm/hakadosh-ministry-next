import { scriptureFrame } from '../../../../lib/scripture-frame.mjs'

export const dynamic = 'force-static'

export function GET() {
  return new Response(scriptureFrame(true), {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
  })
}
