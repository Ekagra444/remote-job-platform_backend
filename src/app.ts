import express, { type Express, type Request, type Response } from "express"
import cors from "cors"
import helmet from "helmet"
import rateLimit from "express-rate-limit"
import cookieParser from "cookie-parser"
import { config } from "./config/env"
import { initializeDatabase, closeDatabase } from "./config/database"
import { errorHandler } from "./middleware/errorHandler"
import apiRoutes from "./routes"
import logger from "./utils/logger"
import dotenv from "dotenv"
dotenv.config();
const app: Express = express()

// Middleware
app.use(helmet())
app.use(
  cors({
    origin: config.server.corsOrigin,
    credentials: true,
  }),
)

app.use(
  rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
    message: "Too many requests, please try again later.",
  }),
)

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

// Health check
app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({ status: "ok", timestamp: new Date().toISOString() })
})

// API Routes
app.use("/api", apiRoutes)

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: "Route not found" })
})

// Error handler (must be last)
app.use(errorHandler)

// Graceful shutdown
process.on("SIGTERM", async () => {
  logger.info("SIGTERM signal received: closing HTTP server")
  await closeDatabase()
  process.exit(0)
})

process.on("SIGINT", async () => {
  logger.info("SIGINT signal received: closing HTTP server")
  await closeDatabase()
  process.exit(0)
})

// Start server
async function startServer(): Promise<void> {
  try {
    await initializeDatabase()
    app.listen(config.server.port, () => {
      logger.info(`Server running on http://localhost:${config.server.port}`)
    })
  } catch (error) {
    logger.error("Failed to start server:", error)
    process.exit(1)
  }
}

startServer()

export default app
