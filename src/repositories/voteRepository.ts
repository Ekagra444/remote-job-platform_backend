import { getPool } from "../config/database"
import logger from "../utils/logger"
import { InternalServerError } from "../utils/errors"

export class VoteRepository {
  async getUserReviewVote(userId: string, reviewId: string): Promise<"up" | "down" | null> {
    const query = `
      SELECT vote_type FROM review_votes
      WHERE user_id = $1 AND review_id = $2;
    `

    try {
      const result = await getPool().query(query, [userId, reviewId])
      return result.rows.length > 0 ? result.rows[0].vote_type : null
    } catch (error) {
      logger.error("Error getting user vote:", error)
      throw new InternalServerError("Failed to get user vote")
    }
  }

  async createOrUpdateVote(userId: string, reviewId: string, voteType: "up" | "down"): Promise<void> {
    const query = `
      INSERT INTO review_votes (user_id, review_id, vote_type)
      VALUES ($1, $2, $3)
      ON CONFLICT (user_id, review_id)
      DO UPDATE SET vote_type = $3;
    `

    try {
      await getPool().query(query, [userId, reviewId, voteType])
    } catch (error) {
      logger.error("Error creating/updating vote:", error)
      throw new InternalServerError("Failed to save vote")
    }
  }

  async removeVote(userId: string, reviewId: string): Promise<void> {
    const query = `
      DELETE FROM review_votes
      WHERE user_id = $1 AND review_id = $2;
    `

    try {
      await getPool().query(query, [userId, reviewId])
    } catch (error) {
      logger.error("Error removing vote:", error)
      throw new InternalServerError("Failed to remove vote")
    }
  }

  async getReviewVoteCounts(reviewId: string): Promise<{ upvotes: number; downvotes: number }> {
    const query = `
      SELECT
        COUNT(CASE WHEN vote_type = 'up' THEN 1 END) as upvotes,
        COUNT(CASE WHEN vote_type = 'down' THEN 1 END) as downvotes
      FROM review_votes
      WHERE review_id = $1;
    `

    try {
      const result = await getPool().query(query, [reviewId])
      return {
        upvotes: Number.parseInt(result.rows[0].upvotes, 10),
        downvotes: Number.parseInt(result.rows[0].downvotes, 10),
      }
    } catch (error) {
      logger.error("Error getting vote counts:", error)
      throw new InternalServerError("Failed to get vote counts")
    }
  }

  async userLikedComment(userId: string, commentId: string): Promise<boolean> {
    const query = `
      SELECT EXISTS(
        SELECT 1 FROM comment_likes
        WHERE user_id = $1 AND comment_id = $2
      );
    `

    try {
      const result = await getPool().query(query, [userId, commentId])
      return result.rows[0].exists
    } catch (error) {
      logger.error("Error checking comment like:", error)
      throw new InternalServerError("Failed to check comment like")
    }
  }

  async toggleCommentLike(userId: string, commentId: string): Promise<{ liked: boolean; totalLikes: number }> {
    const checkQuery = `
      SELECT EXISTS(
        SELECT 1 FROM comment_likes
        WHERE user_id = $1 AND comment_id = $2
      ) as exists;
    `

    try {
      const checkResult = await getPool().query(checkQuery, [userId, commentId])
      const liked = checkResult.rows[0].exists

      if (liked) {
        const deleteQuery = `
          DELETE FROM comment_likes
          WHERE user_id = $1 AND comment_id = $2;
        `
        await getPool().query(deleteQuery, [userId, commentId])
      } else {
        const insertQuery = `
          INSERT INTO comment_likes (user_id, comment_id)
          VALUES ($1, $2);
        `
        await getPool().query(insertQuery, [userId, commentId])
      }

      // Get total likes
      const countQuery = `
        SELECT COUNT(*) as total FROM comment_likes
        WHERE comment_id = $1;
      `
      const countResult = await getPool().query(countQuery, [commentId])

      return {
        liked: !liked,
        totalLikes: Number.parseInt(countResult.rows[0].total, 10),
      }
    } catch (error) {
      logger.error("Error toggling comment like:", error)
      throw new InternalServerError("Failed to toggle comment like")
    }
  }

  async getCommentLikeCount(commentId: string): Promise<number> {
    const query = `
      SELECT COUNT(*) as total FROM comment_likes
      WHERE comment_id = $1;
    `

    try {
      const result = await getPool().query(query, [commentId])
      return Number.parseInt(result.rows[0].total, 10)
    } catch (error) {
      logger.error("Error getting comment like count:", error)
      throw new InternalServerError("Failed to get comment like count")
    }
  }
}

export const voteRepository = new VoteRepository()
