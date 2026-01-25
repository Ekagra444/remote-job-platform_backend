import { getPool } from "../config/database"
import type { Comment } from "../models/comment"
import logger from "../utils/logger"
import { NotFoundError, InternalServerError } from "../utils/errors"

export interface CommentFilter {
  sortBy?: "recent" | "helpful"
  limit?: number
  offset?: number
}

export class CommentRepository {
  async create(userId: string, platformId: string, content: string, parentId?: string|null): Promise<Comment> {
    const query = `
      INSERT INTO comments (user_id, platform_id, content, parent_id)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `

    try {
      const result = await getPool().query(query, [userId, platformId, content, parentId || null])
      return this.mapToComment(result.rows[0])
    } catch (error) {
      logger.error("Error creating comment:", error)
      throw new InternalServerError("Failed to create comment")
    }
  }

  async findById(id: string): Promise<Comment | null> {
    const query = "SELECT * FROM comments WHERE id = $1 AND is_deleted = false;"

    try {
      const result = await getPool().query(query, [id])
      return result.rows.length > 0 ? this.mapToComment(result.rows[0]) : null
    } catch (error) {
      logger.error("Error finding comment:", error)
      throw new InternalServerError("Failed to find comment")
    }
  }

  async findByPlatformId(
    platformId: string,
    filters: CommentFilter = {},
  ): Promise<{ comments: Comment[]; total: number }> {
    const { sortBy = "recent", limit = 20, offset = 0 } = filters

    const sortMap: Record<string, string> = {
      recent: "created_at DESC",
      helpful: "like_count DESC",
    }

    const query = `
      SELECT * FROM comments
      WHERE platform_id = $1 AND parent_id IS NULL AND is_deleted = false
      ORDER BY ${sortMap[sortBy] || "created_at DESC"}
      LIMIT $2 OFFSET $3;
    `

    const countQuery = `
      SELECT COUNT(*) FROM comments
      WHERE platform_id = $1 AND parent_id IS NULL AND is_deleted = false;
    `

    try {
      const [dataResult, countResult] = await Promise.all([
        getPool().query(query, [platformId, limit, offset]),
        getPool().query(countQuery, [platformId]),
      ])

      return {
        comments: dataResult.rows.map((row) => this.mapToComment(row)),
        total: Number.parseInt(countResult.rows[0].count, 10),
      }
    } catch (error) {
      logger.error("Error finding comments:", error)
      throw new InternalServerError("Failed to fetch comments")
    }
  }

  async findReplies(parentId: string, filters: CommentFilter = {}): Promise<{ comments: Comment[]; total: number }> {
    const { sortBy = "recent", limit = 10, offset = 0 } = filters

    const sortMap: Record<string, string> = {
      recent: "created_at DESC",
      helpful: "like_count DESC",
    }

    const query = `
      SELECT * FROM comments
      WHERE parent_id = $1 AND is_deleted = false
      ORDER BY ${sortMap[sortBy] || "created_at DESC"}
      LIMIT $2 OFFSET $3;
    `

    const countQuery = `
      SELECT COUNT(*) FROM comments
      WHERE parent_id = $1 AND is_deleted = false;
    `

    try {
      const [dataResult, countResult] = await Promise.all([
        getPool().query(query, [parentId, limit, offset]),
        getPool().query(countQuery, [parentId]),
      ])

      return {
        comments: dataResult.rows.map((row) => this.mapToComment(row)),
        total: Number.parseInt(countResult.rows[0].count, 10),
      }
    } catch (error) {
      logger.error("Error finding replies:", error)
      throw new InternalServerError("Failed to fetch replies")
    }
  }

  async update(id: string, content: string): Promise<Comment> {
    const query = `
      UPDATE comments
      SET content = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND is_deleted = false
      RETURNING *;
    `

    try {
      const result = await getPool().query(query, [content, id])
      if (result.rows.length === 0) {
        throw new NotFoundError("Comment not found")
      }
      return this.mapToComment(result.rows[0])
    } catch (error) {
      logger.error("Error updating comment:", error)
      throw new InternalServerError("Failed to update comment")
    }
  }

  async softDelete(id: string): Promise<void> {
    const query = `
      UPDATE comments
      SET is_deleted = true, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1;
    `

    try {
      await getPool().query(query, [id])
    } catch (error) {
      logger.error("Error deleting comment:", error)
      throw new InternalServerError("Failed to delete comment")
    }
  }

  async updateLikeCount(commentId: string, likeCount: number): Promise<void> {
    const query = `
      UPDATE comments
      SET like_count = $1
      WHERE id = $2;
    `

    try {
      await getPool().query(query, [likeCount, commentId])
    } catch (error) {
      logger.error("Error updating like count:", error)
      throw new InternalServerError("Failed to update like count")
    }
  }

  async incrementReplyCount(parentId: string): Promise<void> {
    const query = `
      UPDATE comments
      SET reply_count = reply_count + 1
      WHERE id = $1;
    `

    try {
      await getPool().query(query, [parentId])
    } catch (error) {
      logger.error("Error incrementing reply count:", error)
      throw new InternalServerError("Failed to increment reply count")
    }
  }

  private mapToComment(row: any): Comment {
    return {
      id: row.id,
      userId: row.user_id,
      platformId: row.platform_id,
      content: row.content,
      parentId: row.parent_id,
      likeCount: row.like_count,
      replyCount: row.reply_count,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  }
}

export const commentRepository = new CommentRepository()
