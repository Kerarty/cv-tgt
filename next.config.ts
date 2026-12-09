import type { NextConfig } from 'next';

/**
 * Static export: the artefact has to live on GitHub Pages with no server.
 * `trailingSlash` keeps every route a folder with an index.html so Pages
 * resolves it without custom rewrites.
 */
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
