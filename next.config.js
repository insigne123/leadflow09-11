// next.config.js (CJS limpio, sin envolver con genkit)
 /** @type {import('next').NextConfig} */
 const nextConfig = {
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'placehold.co', pathname: '/**' },
    ],
  },
  serverExternalPackages: [
    'genkit',
    '@genkit-ai/googleai',
    '@genkit-ai/core',
  ],
  webpack(config, { isServer }) {
    const externalsToIgnore = ['@genkit-ai/firebase', '@opentelemetry/exporter-jaeger'];
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push(...externalsToIgnore);
    }
    return config;
  },
};

module.exports = nextConfig;
