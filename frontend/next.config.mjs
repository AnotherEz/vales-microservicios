/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // lucide-react trae cientos de iconos: solo se compilan y envían los que se usan.
  // staleTimes: la pantalla ya visitada se vuelve a mostrar sin pedirla al servidor. Solo es la estructura;
  // los vales se piden siempre desde el navegador (lib/hooks.ts), así que no quedan datos antiguos.
  experimental: { optimizePackageImports: ["lucide-react"], staleTimes: { dynamic: 300 } },
};

export default nextConfig;
