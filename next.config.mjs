/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: import.meta.dirname,
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'www.datocms-assets.com' },
    ],
  },
  async redirects() {
    return [
      { source: '/cv', destination: '/portfolio', permanent: true },
      { source: '/s', destination: '/susan', permanent: false },
    ]
  },
  /* config options here */
};

export default nextConfig;
