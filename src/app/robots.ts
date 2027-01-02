import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/brand";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/signup"],
        disallow: [
          "/api/",
          "/auth/",
          "/dashboard",
          "/wardrobe",
          "/stylist",
          "/generator",
          "/studio",
          "/looks",
          "/planner",
          "/try-on",
          "/color-analysis",
          "/travel",
          "/shopping",
          "/wishlist",
          "/analytics",
          "/community",
          "/notifications",
          "/profile",
          "/privacy",
          "/onboarding",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
