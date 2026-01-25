import { getPool } from "../config/database"
import type { JobPlatform } from "../models/platform"
import logger from "../utils/logger"
import { InternalServerError } from "../utils/errors"

export interface PlatformFilter {
  search?: string
  industry?: string
  sortBy?: "rating" | "reviews" | "newest"
  limit?: number
  offset?: number
}

export class PlatformRepository {
  async create(
    name: string,
    url: string,
    description?: string,
    logoUrl?: string,
    industryTags: string[] = [],
  ): Promise<JobPlatform> {
    const query = `
      INSERT INTO job_platforms (name, url, description, logo_url, industry_tags)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `

    try {
      const result = await getPool().query(query, [name, url, description, logoUrl, industryTags])
      return this.mapToPlatform(result.rows[0])
    } catch (error) {
      logger.error("Error creating platform:", error)
      throw new InternalServerError("Failed to create platform")
    }
  }

  async findById(id: string): Promise<JobPlatform | null> {
    const query = "SELECT * FROM job_platforms WHERE id = $1;"

    try {
      const result = await getPool().query(query, [id])
      return result.rows.length > 0 ? this.mapToPlatform(result.rows[0]) : null
    } catch (error) {
      logger.error("Error finding platform:", error)
      throw new InternalServerError("Failed to find platform")
    }
  }

  async findByName(name: string): Promise<JobPlatform | null> {
    const query = "SELECT * FROM job_platforms WHERE name ILIKE $1;"

    try {
      const result = await getPool().query(query, [`%${name}%`])
      return result.rows.length > 0 ? this.mapToPlatform(result.rows[0]) : null
    } catch (error) {
      logger.error("Error finding platform by name:", error)
      throw new InternalServerError("Failed to find platform")
    }
  }

  async findAll(filters: PlatformFilter = {}): Promise<{
    platforms: JobPlatform[]
    total: number
  }> {
    const { search = "", industry = "", sortBy = "rating", limit = 10, offset = 0 } = filters

    let query = "SELECT * FROM job_platforms WHERE 1=1"
    const params: any[] = []

    if (search) {
      query += ` AND (name ILIKE $${params.length + 1} OR description ILIKE $${params.length + 2})`
      params.push(`%${search}%`, `%${search}%`)
    }

    if (industry) {
      query += ` AND $${params.length + 1} = ANY(industry_tags)`
      params.push(industry)
    }

    // Sorting
    const sortMap: Record<string, string> = {
      rating: "avg_rating DESC",
      reviews: "review_count DESC",
      newest: "created_at DESC",
    }

    query += ` ORDER BY ${sortMap[sortBy] || "avg_rating DESC"}`
    query += ` LIMIT $${params.length + 1} OFFSET $${params.length + 2}`
    params.push(limit, offset)

    try {
      const [dataResult, countResult] = await Promise.all([
        getPool().query(query, params),
        getPool().query(
          `SELECT COUNT(*) FROM job_platforms WHERE 1=1 ${
            search ? `AND (name ILIKE $1 OR description ILIKE $2)` : ""
          } ${industry ? `AND $${search ? 3 : 1} = ANY(industry_tags)` : ""}`,
          search && industry
            ? [`%${search}%`, `%${search}%`, industry]
            : search
              ? [`%${search}%`, `%${search}%`]
              : industry
                ? [industry]
                : [],
        ),
      ])

      return {
        platforms: dataResult.rows.map((row) => this.mapToPlatform(row)),
        total: Number.parseInt(countResult.rows[0].count, 10),
      }
    } catch (error) {
      logger.error("Error finding platforms:", error)
      throw new InternalServerError("Failed to fetch platforms")
    }
  }

  async updateRating(
    platformId: string,
    avgRating: number,
    reviewCount: number,
    upvoteCount: number,
    downvoteCount: number,
  ): Promise<void> {
    const query = `
      UPDATE job_platforms
      SET avg_rating = $1, review_count = $2, upvote_count = $3, downvote_count = $4, updated_at = CURRENT_TIMESTAMP
      WHERE id = $5;
    `

    try {
      await getPool().query(query, [avgRating, reviewCount, upvoteCount, downvoteCount, platformId])
    } catch (error) {
      logger.error("Error updating platform rating:", error)
      throw new InternalServerError("Failed to update platform rating")
    }
  }

  async delete(id: string): Promise<void> {
    const query = "DELETE FROM job_platforms WHERE id = $1;"

    try {
      await getPool().query(query, [id])
    } catch (error) {
      logger.error("Error deleting platform:", error)
      throw new InternalServerError("Failed to delete platform")
    }
  }

  private mapToPlatform(row: any): JobPlatform {
    return {
      id: row.id,
      name: row.name,
      url: row.url,
      description: row.description,
      logoUrl: row.logo_url,
      industryTags: row.industry_tags || [],
      avgRating: Number.parseFloat(row.avg_rating),
      reviewCount: row.review_count,
      upvoteCount: row.upvote_count,
      downvoteCount: row.downvote_count,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  }
}

export const platformRepository = new PlatformRepository()
