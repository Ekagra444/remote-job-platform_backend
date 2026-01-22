import { Pool, type PoolClient } from "pg"
import { config } from "./env"
import logger from "../utils/logger"

let pool: Pool;

export async function initializeDatabase(): Promise<void> {
  try {
    pool = new Pool({
      connectionString: config.database.url,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    })

    const client = await pool.connect()
    await client.query("SELECT NOW()")
    client.release()

    logger.info("Database connected successfully")
  } catch (error) {
    logger.error("Database connection failed:", error)
    throw error
  }
}

export function getPool(): Pool {
  if (!pool) {
    throw new Error("Database not initialized. Call initializeDatabase first.")
  }
  return pool
}

export async function closeDatabase(): Promise<void> {
  if (pool) {
    await pool.end()
    logger.info("Database connection closed")
  }
}

export async function getClient(): Promise<PoolClient> {
  return getPool().connect()
}
