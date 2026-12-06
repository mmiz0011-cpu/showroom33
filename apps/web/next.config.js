/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    // Локально (без переменной) → localhost:4000
    // На Vercel (переменная API_PROXY_TARGET) → Render API
    const target = process.env.API_PROXY_TARGET || 'http://localhost:4000';
    return [
      {
        source: '/api/:path*',
        destination: `${target}/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
