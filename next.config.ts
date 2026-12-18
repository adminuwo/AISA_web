import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "aimall24.com",
      },
      {
        protocol: "https",
        hostname: "aisa24.com",
      },
      {
        protocol: "https",
        hostname: "*.azurecontainerapps.io",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "aisastorageobject.blob.core.windows.net",
      },
    ],
  },
  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    const cspDirectives = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://accounts.google.com https://apis.google.com https://appleid.cdn-apple.com https://checkout.razorpay.com https://www.googletagmanager.com https://www.google-analytics.com https://uwo24.com https://*.uwo24.com https://www.clarity.ms https://*.clarity.ms https://connect.facebook.net https://www.googleadservices.com https://googleads.g.doubleclick.net",
      "style-src 'self' 'unsafe-inline' https://accounts.google.com",
      "img-src 'self' data: blob: https://aisa24.com https://www.aisa24.com https://api.aisa24.com https://aimall24.com https://www.aimall24.com https://uwo24.com https://*.uwo24.com https://aisastorageobject.blob.core.windows.net https://res.cloudinary.com https://lh3.googleusercontent.com https://*.razorpay.com https://www.google-analytics.com https://www.facebook.com https://c.clarity.ms https://c.bing.com https://www.google.com https://www.google.co.in https://googleads.g.doubleclick.net",
      "font-src 'self' data: https://fonts.gstatic.com",
      "media-src 'self' data: blob:",
      "connect-src 'self' https://api.aisa24.com https://aisa24-backend.prouddune-b42384ed.centralindia.azurecontainerapps.io https://aisa24.com https://www.aisa24.com https://aimall24.com https://uwo24.com https://*.uwo24.com https://accounts.google.com https://oauth2.googleapis.com https://appleid.apple.com https://api.razorpay.com https://lumberjack.razorpay.com https://lumberjack-cx.razorpay.com https://aisastorageobject.blob.core.windows.net https://*.google-analytics.com https://analytics.google.com https://firebase.googleapis.com https://firebaseinstallations.googleapis.com https://www.googletagmanager.com https://www.clarity.ms https://*.clarity.ms https://c.clarity.ms https://www.facebook.com https://connect.facebook.net https://www.google.com https://googleads.g.doubleclick.net https://www.googleadservices.com https://stats.g.doubleclick.net" +
        (isProd ? "" : " http://localhost:* http://127.0.0.1:*"),
      "frame-src 'self' https://accounts.google.com https://appleid.apple.com https://api.razorpay.com https://checkout.razorpay.com https://www.googletagmanager.com https://td.doubleclick.net",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self' https://appleid.apple.com https://api.razorpay.com",
      "frame-ancestors 'self'",
      ...(isProd ? ["upgrade-insecure-requests"] : []),
    ].join("; ");

    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          {
            key: "Content-Security-Policy",
            value: cspDirectives,
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(self), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

