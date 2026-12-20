import type { NextConfig } from 'next';
import { withWorkflow } from 'workflow/next';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [new URL('https://placehold.co/**')],
  },
};

export default withWorkflow(nextConfig);
