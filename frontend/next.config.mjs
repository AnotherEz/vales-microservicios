/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // lucide-react trae cientos de iconos: solo se compilan y envían los que se usan.
  experimental: { optimizePackageImports: ["lucide-react"] },
};

export default nextConfig;
