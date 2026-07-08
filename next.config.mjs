/** @type {import('next').NextConfig} */
const nextConfig = {
  // This allows your specific local network IP to access the dev server
  allowedDevOrigins: ['10.11.210.167', 'localhost:3000'],
  // This tells Next.js that these external image sources are safe
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'placehold.co' },
      { protocol: 'https', hostname: 'eroskenya.com' }
    ],
  },
};

export default nextConfig;