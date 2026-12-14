process.env.NODE_ENV = "test";
process.env.RATE_LIMIT = process.env.RATE_LIMIT_TEST === "on" ? "on" : "off";
process.env.JWT_SECRET = "test-secret-for-jest-only-0123456789";
process.env.CORS_ORIGINS = "http://localhost:3000";
// Never use real Cloudinary credentials in tests.
delete process.env.CLOUDINARY_CLOUD_NAME;
delete process.env.CLOUDINARY_API_KEY;
delete process.env.CLOUDINARY_API_SECRET;
