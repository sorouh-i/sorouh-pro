// next.config.mjs
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
/** @type {import('next').NextConfig} */
const nextConfig = { reactStrictMode: false,
  allowedDevOrigins: ["172.23.16.1"],
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;