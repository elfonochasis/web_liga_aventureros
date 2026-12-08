import type { Metadata } from "next";
import { absoluteUrl, siteUrl } from "./site";

/** Metadata Open Graph / Twitter reutilizable. */
export function socialMetadata(opts: {
  title: string;
  description: string;
  path: string;
  imagePath?: string;
}): Metadata {
  const url = absoluteUrl(opts.path);
  const images = [
    {
      url: absoluteUrl(opts.imagePath ?? `/og?title=${encodeURIComponent(opts.title)}`),
      width: 1200,
      height: 630,
      alt: opts.title,
    },
  ];
  return {
    title: opts.title,
    description: opts.description,
    openGraph: {
      type: "website",
      locale: "es_ES",
      siteName: "La Marca del Este · Liga de Aventureros",
      title: opts.title,
      description: opts.description,
      url,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
      images: images.map((i) => i.url),
    },
    alternates: { canonical: url },
    metadataBase: new URL(siteUrl()),
  };
}
