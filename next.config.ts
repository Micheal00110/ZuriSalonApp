import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const previewURLs = [
  process.env.V0_RUNTIME_URL,
  process.env.V0_DEV_APP_URL,
  process.env.V0_BUILD_URL,
  process.env.V0_SANDBOX_URL,
].flatMap((value) => {
  if (!value) return []
  try {
    return [new URL(value)]
  } catch {
    return []
  }
})
const siteURL = process.env.NEXT_PUBLIC_SITE_URL ?? (
  process.env.NODE_ENV === 'development'
    ? previewURLs[0]?.origin ?? 'http://localhost:3000'
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : 'http://localhost:3000'
)

const nextConfig: NextConfig = {
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
  output: 'standalone',

  // Don't block publishing or preview deploys on errors if the emitted JS is valid
  typescript: {
    ignoreBuildErrors: true,
  },
  // The v0 preview iframe runs on an exact per-sandbox origin. Allow its host
  // for dev assets and server actions without accepting wildcard origins.
  allowedDevOrigins: previewURLs.map((url) => url.hostname),
  // Prerender source maps add ~100 MB per static build worker
  enablePrerenderSourceMaps: false,
  experimental: {
    // Caps static build workers (~250-380 MB each) to lower `next build` peak memory
    cpus: 2,
    // The v0 preview proxy separates the browser origin from the local dev
    // server host. Permit only the exact preview origins supplied at runtime.
    serverActions: {
      allowedOrigins: previewURLs.map((url) => url.host),
    },
  },
  env: {
    NEXT_PUBLIC_SITE_URL: siteURL,
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
