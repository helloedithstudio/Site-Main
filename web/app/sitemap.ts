import type { MetadataRoute } from "next";
import { seo } from "@/lib/content";
import { INVITE_ONLY, JOIN_LIVE } from "@/lib/join/constants";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!JOIN_LIVE || INVITE_ONLY) return [{ url: `${seo.baseUrl}/waitlist`, priority: 1 }];
  return [
    { url: `${seo.baseUrl}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${seo.baseUrl}/legion`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${seo.baseUrl}/docs`, changeFrequency: "monthly", priority: 0.6 },
  ];
}
