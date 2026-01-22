import dotenv from "dotenv"

dotenv.config()

export const config = {
  database: {
    url: process.env.DATABASE_URL || "",
  },
  jwt: {
    secret: process.env.JWT_SECRET || "your_secret_key",
    expirity: process.env.JWT_EXPIRY || "15m",
    refreshSecret: process.env.JWT_REFRESH_SECRET || "your_refresh_secret",
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || "7d",
  },
  server: {
    port: Number.parseInt(process.env.PORT || "3001", 10),
    nodeEnv: process.env.NODE_ENV || "development",
    corsOrigin: process.env.CORS_ORIGIN || "http://localhost:3000",
  },
  rateLimit: {
    windowMs: Number.parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10),
    max: Number.parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "100", 10),
  },
  logLevel: process.env.LOG_LEVEL || "info",
}
