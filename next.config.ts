import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hanya untuk `next dev`: izinkan HP di jaringan rumah/sekolah yang sama membuka aplikasi.
  // Tanpa ini JavaScript halaman diblokir, sehingga katalog tidak pernah termuat.
  allowedDevOrigins: ["192.168.*.*"],
};

export default nextConfig;
