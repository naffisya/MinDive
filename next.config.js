/** @type {import('next').NextConfig} */
const apiUrl = new URL(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api');
const apiBasePath = apiUrl.pathname.replace(/\/$/, '');

const nextConfig = {
  async rewrites() {
    return [{
      source: '/api-proxy/:path*',
      destination: `${apiUrl.origin}${apiBasePath}/:path*`,
    }];
  },
};

module.exports = nextConfig;
