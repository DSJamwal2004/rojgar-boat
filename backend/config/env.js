// Central, validated configuration.
const isProd = process.env.NODE_ENV === "production";
const isTest = process.env.NODE_ENV === "test";

const config = {
  isProd,
  isTest,
  port: Number(process.env.PORT) || 5000,
  mongoUrl: process.env.MONGO_URL || "",
  jwtSecret: process.env.JWT_SECRET || (isProd ? "" : "local-dev-only-secret-change-me"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:3000,https://rojgar-boat.vercel.app")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  cloudinaryEnabled: Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET
  ),
  // Rate limits can be relaxed for automated tests.
  rateLimitEnabled: process.env.RATE_LIMIT !== "off",
};

function assertConfig() {
  const problems = [];
  if (!config.mongoUrl) problems.push("MONGO_URL is not set");
  if (!config.jwtSecret) problems.push("JWT_SECRET must be set in production");
  if (isProd && config.jwtSecret.length < 24) problems.push("JWT_SECRET is too short for production (min 24 chars)");
  if (problems.length) {
    throw new Error("Configuration error: " + problems.join("; "));
  }
}

module.exports = { config, assertConfig };
