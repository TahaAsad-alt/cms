import type { NextConfig } from 'next'
import path from 'path'

const nextConfig: NextConfig = {
  transpilePackages: ['@cms/core', '@cms/react', '@cms/protocol'],
  turbopack: { root: path.resolve(process.cwd(), '../..') },
}

export default nextConfig
