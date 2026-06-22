import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [new URL('https://placehold.co/**')],
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
