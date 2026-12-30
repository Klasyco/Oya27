import { randomUUID } from 'node:crypto'

// Next loads the config again in separate client and server build workers.
// Generate once in the parent so every compiler inherits the same fallback.
process.env.OYA27_BUILD_VERSION ??= randomUUID()
const version = process.env.VERCEL_GIT_COMMIT_SHA || process.env.OYA27_BUILD_VERSION

export default {
  env: { NEXT_PUBLIC_DEPLOY_VERSION: version },
  async headers() {
    const pages = ['/', '/wish', '/wrapped', '/map', '/wall', '/dev', '/celebration']
    const apis = ['/api/countdown', '/api/wall', '/api/spots', '/api/event', '/api/version']
    return [...pages, ...apis].map(source => ({
      source,
      headers: [{ key: 'Cache-Control', value: pages.includes(source) ? 'no-cache, must-revalidate' : 'no-store' }],
    }))
  },
  experimental: { cpus: 2 },
  outputFileTracingIncludes: {
    '/api/og/wish': ['./public/cards/*.jpg'],
    '/api/og/wrapped': ['./public/cards/*.jpg'],
  },
}
