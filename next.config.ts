import type { NextConfig } from 'next';

/**
 * Static export for GitHub Pages.
 *
 * `basePath` is not optional here: a project Pages site lives under /<repo>/,
 * and without it Next emits absolute URLs from the domain root (/ _next/...,
 * /fonts/...). Pages returns 404 for those, the HTML still renders because it is
 * prerendered, and the failure looks like "the site loads but nothing clicks".
 * That is exactly what happened on the first deploy.
 *
 * The value is normalised because it may arrive through a shell that rewrites
 * the leading slash into a Windows path (Git Bash turns /cv-tgt into
 * C:/Program Files/Git/cv-tgt), and Next rejects a basePath without a leading
 * slash.
 */
function normaliseBasePath(raw: string | undefined): string {
  if (!raw) return '';

  let value = raw.replaceAll('\\', '/');

  // Undo Git Bash path mangling: keep only what follows the Git install prefix.
  const gitPrefix = value.indexOf('/Git/');
  if (gitPrefix !== -1) value = value.slice(gitPrefix + '/Git'.length);

  value = value.replace(/^\/+|\/+$/g, '');
  return value ? `/${value}` : '';
}

const basePath = normaliseBasePath(process.env.NEXT_PUBLIC_BASE_PATH);

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
  reactStrictMode: true,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
