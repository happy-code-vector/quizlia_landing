/** @type {import('next').NextConfig} */
const aliases = require('./content/study/aliases.js');

const nextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
  // Short spoken addresses for the video call to action: quizliai.com/<alias> -> /study/<slug>.
  async redirects() {
    const retired = [{ source: '/study/types-of-plate-boundaries', destination: '/study/plate-tectonics', permanent: true }];
    return [...Object.entries(aliases).map(([alias, slug]) => ({ source: `/${alias}`, destination: `/study/${slug}?v=${alias}`, permanent: false })), ...retired];
  },
  // firebase-admin is bundled INLINE (no serverExternalPackages): Netlify's
  // function runtime failed to resolve both Turbopack externals (hashed
  // registry ids) and webpack dynamic-import externals (empty-body 500s on
  // /api/ios/*, seen live 2026-10-21). Bundled = nothing to resolve at
  // runtime. Requires the webpack build (see package.json build script).
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'framerusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.cdnlogo.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
      },
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
      },
    ],
  },
};

module.exports = nextConfig;
