const { PHASE_DEVELOPMENT_SERVER } = require('next/constants');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '5000',
        pathname: '/uploads/**',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '5000',
        pathname: '/uploads/**',
      },
    ],
  },
};

module.exports = (phase) => {
  if (phase !== PHASE_DEVELOPMENT_SERVER) return nextConfig;

  const devConfig = { ...nextConfig };
  if (process.platform === 'win32') {
    devConfig.experimental = { workerThreads: true };
  }
  if (process.env.NEXT_PUBLIC_CIVICAI_LAN === '1') {
    devConfig.rewrites = async () => [
      { source: '/api/:path*', destination: 'http://127.0.0.1:5000/api/:path*' },
      { source: '/uploads/:path*', destination: 'http://127.0.0.1:5000/uploads/:path*' },
    ];
  }
  return devConfig;
};
