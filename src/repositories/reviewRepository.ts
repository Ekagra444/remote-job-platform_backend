import { getPool } from "../config/database"
import type { Review } from "../models/review"
import logger from "../utils/logger"
import { NotFoundError, InternalServerError } from "../utils/errors"

export interface ReviewFilter {
  sortBy?: "helpful" | "recent" | "rating"
  limit?: number
  offset?: number
}

export class ReviewRepository {
  async create(
    userId: string,
    platformId: string,
    title: string,
    description: string,
    rating: number,
    hired: boolean,
  ): Promise<Review> {
    const query = `
      INSERT INTO reviews (user_id, platform_id, title, description, rating, hired)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *;
    `

    try {
      const result = await getPool().query(query, [userId, platformId, title, description, rating, hired])
      return this.mapToReview(result.rows[0])
    } catch (error) {
      logger.error("Error creating review:", error)
      throw new InternalServerError("Failed to create review")
    }
  }

  async findById(id: string): Promise<Review | null> {
    const query = "SELECT * FROM reviews WHERE id = $1;"

    try {
      const result = await getPool().query(query, [id])
      return result.rows.length > 0 ? this.mapToReview(result.rows[0]) : null
    } catch (error) {
      logger.error("Error finding review:", error)
      throw new InternalServerError("Failed to find review")
    }
  }

  async findByPlatformId(
    platformId: string,
    filters: ReviewFilter = {},
  ): Promise<{ reviews: Review[]; total: number }> {
    const { sortBy = "recent", limit = 10, offset = 0 } = filters
    type sortKey= "helpful"|"recent"|"rating"
    const sortMap: Record<sortKey, string> = {
      helpful: "upvote_count - downvote_count DESC",
      recent: "created_at DESC",
      rating: "rating DESC",
    }

    const query = `
      SELECT * FROM reviews
      WHERE platform_id = $1
      ORDER BY ${sortMap[sortBy] || "created_at DESC"}
      LIMIT $2 OFFSET $3;
    `

    const countQuery = "SELECT COUNT(*) FROM reviews WHERE platform_id = $1;"

    try {
      const [dataResult, countResult] = await Promise.all([
        getPool().query(query, [platformId, limit, offset]),
        getPool().query(countQuery, [platformId]),
      ])

      return {
        reviews: dataResult.rows.map((row) => this.mapToReview(row)),
        total: Number.parseInt(countResult.rows[0].count, 10),
      }
    } catch (error) {
      logger.error("Error finding reviews by platform:", error)
      throw new InternalServerError("Failed to fetch reviews")
    }
  }

  async update(id: string, updates: Partial<Review>): Promise<Review> {
    const allowedFields = ["title", "description", "rating", "hired"]
    const setClause = Object.keys(updates)
      .filter((key) => allowedFields.includes(key))
      .map((key, index) => `${this.camelToSnake(key)} = $${index + 1}`)
      .join(", ")

    if (!setClause) {
      throw new Error("No valid fields to update")
    }

    const values = Object.values(updates).filter((_, index) => allowedFields.includes(Object.keys(updates)[index]))

    const query = `
      UPDATE reviews
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${values.length + 1}
      RETURNING *;
    `

    try {
      const result = await getPool().query(query, [...values, id])
      if (result.rows.length === 0) {
        throw new NotFoundError("Review not found")
      }
      return this.mapToReview(result.rows[0])
    } catch (error) {
      logger.error("Error updating review:", error)
      throw new InternalServerError("Failed to update review")
    }
  }

  async updateVoteCounts(reviewId: string, upvoteCount: number, downvoteCount: number): Promise<void> {
    const query = `
      UPDATE reviews
      SET upvote_count = $1, downvote_count = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $3;
    `

    try {
      await getPool().query(query, [upvoteCount, downvoteCount, reviewId])
    } catch (error) {
      logger.error("Error updating vote counts:", error)
      throw new InternalServerError("Failed to update vote counts")
    }
  }

  async incrementCommentCount(reviewId: string): Promise<void> {
    const query = `
      UPDATE reviews
      SET comment_count = comment_count + 1
      WHERE id = $1;
    `

    try {
      await getPool().query(query, [reviewId])
    } catch (error) {
      logger.error("Error incrementing comment count:", error)
      throw new InternalServerError("Failed to increment comment count")
    }
  }

  async delete(id: string): Promise<void> {
    const query = "DELETE FROM reviews WHERE id = $1;"

    try {
      await getPool().query(query, [id])
    } catch (error) {
      logger.error("Error deleting review:", error)
      throw new InternalServerError("Failed to delete review")
    }
  }

  private mapToReview(row: any): Review {
    return {
      id: row.id,
      userId: row.user_id,
      platformId: row.platform_id,
      title: row.title,
      description: row.description,
      rating: row.rating,
      hired: row.hired,
      upvoteCount: row.upvote_count,
      downvoteCount: row.downvote_count,
      commentCount: row.comment_count,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  }

  private camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
  }
}

export const reviewRepository = new ReviewRepository()
