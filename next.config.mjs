/** @type {import('next').NextConfig} */
const nextConfig = {
  
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb', // ✅ زودنا الحد لـ 10 ميجا (أو الرقم اللي تحبه)
    },
  },
};




export default nextConfig
