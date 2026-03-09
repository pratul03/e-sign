/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable standalone output for minimal Docker production images
  output: "standalone",

  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  async rewrites() {
    // In Docker the backend is reachable via its compose service name.
    // Set BACKEND_URL=http://backend:3001 in the container environment.
    const backendUrl = process.env.BACKEND_URL || "http://localhost:3001";
    return {
      beforeFiles: [
        {
          source: "/api/v1/:path*",
          destination: `${backendUrl}/api/v1/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
