import { commentRepository } from "../repositories/commentRepository"
import { platformRepository } from "../repositories/platformRepository"
import { voteRepository } from "../repositories/voteRepository"
import { NotFoundError, ForbiddenError, ConflictError } from "../utils/errors"
import logger from "../utils/logger"

export class CommentService {
  async createComment(userId: string, platformId: string, content: string, parentId?: string|null): Promise<any> {
    // Verify platform exists
    const platform = await platformRepository.findById(platformId)
    if (!platform) {
      throw new NotFoundError("Platform not found")
    }

    // If replying to a comment, verify it exists
    if (parentId) {
      const parent = await commentRepository.findById(parentId)
      if (!parent) {
        throw new NotFoundError("Parent comment not found")
      }
      if(parent.platformId!=platformId){
        throw new ConflictError("Parent comment belongs to another platform")
      }
    }

    const comment = await commentRepository.create(userId, platformId, content, parentId??null)

    // If it's a reply, update parent reply count
    if (parentId) {
      await commentRepository.incrementReplyCount(parentId)
    }

    logger.info(`Comment created: ${comment.id}`)
    return comment
  }

  async getComments(platformId: string, filters: any = {}, userId?: string): Promise<any> {
    // Verify platform exists
    const platform = await platformRepository.findById(platformId)
    if (!platform) {
      throw new NotFoundError("Platform not found")
    }

    const { comments, total } = await commentRepository.findByPlatformId(platformId, filters)

    // Add user like info if userId provided
    const commentsWithLikes = await Promise.all(
      comments.map(async (comment) => {
        let userLiked = false
        if (userId) {
          userLiked = await voteRepository.userLikedComment(userId, comment.id)
        }
        return { ...comment, userLiked }
      }),
    )

    return { comments: commentsWithLikes, total }
  }

  async getReplies(commentId: string, filters: any = {}, userId?: string): Promise<any> {
    // Verify comment exists
    const comment = await commentRepository.findById(commentId)
    if (!comment) {
      throw new NotFoundError("Comment not found")
    }

    const { comments, total } = await commentRepository.findReplies(commentId, filters)

    // Add user like info
    const repliesWithLikes = await Promise.all(
      comments.map(async (reply) => {
        let userLiked = false
        if (userId) {
          userLiked = await voteRepository.userLikedComment(userId, reply.id)
        }
        return { ...reply, userLiked }
      }),
    )

    return { comments: repliesWithLikes, total }
  }

  async updateComment(commentId: string, userId: string, content: string): Promise<any> {
    const comment = await commentRepository.findById(commentId)
    if (!comment) {
      throw new NotFoundError("Comment not found")
    }

    if (comment.userId !== userId) {
      throw new ForbiddenError("Not authorized to update this comment")
    }

    const updated = await commentRepository.update(commentId, content)
    logger.info(`Comment updated: ${commentId}`)
    return updated
  }

  async deleteComment(commentId: string, userId: string): Promise<void> {
    const comment = await commentRepository.findById(commentId)
    if (!comment) {
      throw new NotFoundError("Comment not found")
    }

    if (comment.userId !== userId) {
      throw new ForbiddenError("Not authorized to delete this comment")
    }

    await commentRepository.softDelete(commentId)
    logger.info(`Comment deleted: ${commentId}`)
  }

  async likeComment(commentId: string, userId: string): Promise<any> {
    const comment = await commentRepository.findById(commentId)
    if (!comment) {
      throw new NotFoundError("Comment not found")
    }

    const { liked, totalLikes } = await voteRepository.toggleCommentLike(userId, commentId)

    await commentRepository.updateLikeCount(commentId, totalLikes)

    logger.info(`Comment liked: ${commentId} by ${userId}`)
    return { liked, totalLikes }
  }
}

export const commentService = new CommentService()
