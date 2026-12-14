// Builds the Express app without starting it (so tests can use it directly).
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");
const { config } = require("./config/env");
const { apiLimiter, sanitizeBody, notFound, errorHandler } = require("./middlewares/security");

function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1); // Render / Vercel sit behind one proxy

  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(
    cors({
      origin(origin, cb) {
        // Allow same-origin / server-to-server calls (no Origin header) and the configured frontends.
        if (!origin || config.corsOrigins.includes(origin)) return cb(null, true);
        return cb(null, false);
      },
    })
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(sanitizeBody);

  app.get("/", (req, res) => res.send("ROJGAR Boat API is running ⛵"));
  app.get("/api/health", (req, res) => {
    const mongoose = require("mongoose");
    res.json({ ok: true, db: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
  });

  app.use("/uploads", express.static(path.join(__dirname, "uploads"), { maxAge: "7d", index: false }));

  app.use("/api", apiLimiter);
  app.use("/api/auth", require("./routes/auth"));
  app.use("/api/workers", require("./routes/workers"));
  const customers = require("./routes/customers");
  app.use("/api/customers", customers);
  app.use("/api/employers", customers); // legacy alias
  app.use("/api/requests", require("./routes/requests"));
  app.use("/api/responses", require("./routes/responses"));
  app.use("/api/admin", require("./routes/admin"));
  app.use("/api", require("./routes/misc"));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
