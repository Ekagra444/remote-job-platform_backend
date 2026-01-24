import { getPool, initializeDatabase } from "../../config/database"
import { readFileSync } from "fs"
import { join } from "path"
import logger from "../../utils/logger"

async function runMigrations(): Promise<void> {
  try {
    await initializeDatabase()

    const client = await getPool().connect()

    // Run initial schema migration
    const schema = readFileSync(join(__dirname, "001_initial_schema.sql"), "utf-8")
    await client.query(schema)
    logger.info("Schema migration completed")

    // Run indexes migration
    const indexes = readFileSync(join(__dirname, "002_add_indexes.sql"), "utf-8")
    await client.query(indexes)
    logger.info("Indexes migration completed")

    client.release()
    logger.info("All migrations completed successfully")

    process.exit(0)
  } catch (error) {
    logger.error("Migration failed:", error)
    process.exit(1)
  }
}

runMigrations()
