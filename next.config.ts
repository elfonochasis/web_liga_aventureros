import path from "node:path";
import type { NextConfig } from "next";

const projectRoot = path.resolve(__dirname);
const reactPath = path.join(projectRoot, "node_modules/react");
const reactDomPath = path.join(projectRoot, "node_modules/react-dom");

const nextConfig: NextConfig = {
  images: { remotePatterns: [{ protocol: "https", hostname: "**" }] },
  // Ancla Turbopack al proyecto (evita el package-lock del home del usuario).
  turbopack: {
    root: projectRoot,
    resolveAlias: {
      react: reactPath,
      "react-dom": reactDomPath,
    },
  },
  // Misma deduplicación para builds webpack (casing C:\ vs c:\ en Windows).
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      react: reactPath,
      "react-dom": reactDomPath,
    };
    return config;
  },
};

export default nextConfig;
