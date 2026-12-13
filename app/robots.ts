import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** robots.txt: indexar lo público; cerrar paneles, auth y APIs. */
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/director",
          "/director/",
          "/jugador",
          "/jugador/",
          "/cuenta",
          "/cuenta/",
          "/api/",
          "/auth/",
          "/login",
          "/registro",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
