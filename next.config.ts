import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the bundler rooted at this project so it never scans the parent
  // home directory (npm lockfiles are resolved from here).
  turbopack: {
    root: process.cwd(),
  },
  // PDFKit, docx and better-sqlite3 resolve binary assets at runtime, so keep
  // them out of the bundler and load them as regular Node modules.
  serverExternalPackages: ["pdfkit", "docx", "better-sqlite3"],
  // SQL migrations are read from disk at runtime, so ship them with every
  // serverless function that touches the database (needed on Vercel).
  outputFileTracingIncludes: {
    "/*": ["./drizzle/**/*"],
  },
  experimental: {
    agentUpgrade: "security",
  },
};

export default nextConfig;
