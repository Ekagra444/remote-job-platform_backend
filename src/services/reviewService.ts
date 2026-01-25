import { reviewRepository } from "../repositories/reviewRepository"
import { platformRepository } from "../repositories/platformRepository"
import { voteRepository } from "../repositories/voteRepository"
import { platformService } from "./platformService"
import { NotFoundError, ForbiddenError } from "../utils/errors"
import logger from "../utils/logger"

export class ReviewService {
  async createReview(
    userId: string,
    platformId: string,
    title: string,
    description: string,
    rating: number,
    hired: boolean,
  ): Promise<any> {
    // Verify platform exists
    const platform = await platformRepository.findById(platformId)
    if (!platform) {
      throw new NotFoundError("Platform not found")
    }

    const review = await reviewRepository.create(userId, platformId, title, description, rating, hired)

    // Update platform ratings
    await platformService.updatePlatformRatings(platformId)

    logger.info(`Review created: ${review.id}`)
    return review
  }

  async getReview(reviewId: string, userId?: string): Promise<any> {
    const review = await reviewRepository.findById(reviewId)
    if (!review) {
      throw new NotFoundError("Review not found")
    }

    let userVote = null
    if (userId) {
      userVote = await voteRepository.getUserReviewVote(userId, reviewId)
    }

    return { ...review, userVote }
  }

  async getReviewsByPlatform(platformId: string, filters: any = {}, userId?: string): Promise<any> {
    // Verify platform exists
    const platform = await platformRepository.findById(platformId)
    if (!platform) {
      throw new NotFoundError("Platform not found")
    }

    const { reviews, total } = await reviewRepository.findByPlatformId(platformId, filters)

    // Add user vote to each review if userId provided
    const reviewsWithVotes = await Promise.all(
      reviews.map(async (review) => {
        let userVote = null
        if (userId) {
          userVote = await voteRepository.getUserReviewVote(userId, review.id)
        }
        return { ...review, userVote }
      }),
    )

    return { reviews: reviewsWithVotes, total }
  }

  async updateReview(reviewId: string, userId: string, updates: any): Promise<any> {
    const review = await reviewRepository.findById(reviewId)
    if (!review) {
      throw new NotFoundError("Review not found")
    }

    if (review.userId !== userId) {
      throw new ForbiddenError("Not authorized to update this review")
    }

    const updated = await reviewRepository.update(reviewId, updates)

    // Update platform ratings if rating changed
    if (updates.rating !== undefined) {
      await platformService.updatePlatformRatings(review.platformId)
    }

    logger.info(`Review updated: ${reviewId}`)
    return updated
  }

  async deleteReview(reviewId: string, userId: string): Promise<void> {
    const review = await reviewRepository.findById(reviewId)
    if (!review) {
      throw new NotFoundError("Review not found")
    }

    if (review.userId !== userId) {
      throw new ForbiddenError("Not authorized to delete this review")
    }

    await reviewRepository.delete(reviewId)

    // Update platform ratings
    await platformService.updatePlatformRatings(review.platformId)

    logger.info(`Review deleted: ${reviewId}`)
  }

  async voteReview(reviewId: string, userId: string, voteType: "up" | "down"): Promise<any> {
    const review = await reviewRepository.findById(reviewId)
    if (!review) {
      throw new NotFoundError("Review not found")
    }

    // Check current vote
    const currentVote = await voteRepository.getUserReviewVote(userId, reviewId)

    if (currentVote === voteType) {
      // Remove vote
      await voteRepository.removeVote(userId, reviewId)
    } else {
      // Create or update vote
      await voteRepository.createOrUpdateVote(userId, reviewId, voteType)
    }

    // Update vote counts
    const { upvotes, downvotes } = await voteRepository.getReviewVoteCounts(reviewId)
    await reviewRepository.updateVoteCounts(reviewId, upvotes, downvotes)

    logger.info(`Review voted: ${reviewId} by ${userId}`)

    return { upvotes, downvotes }
  }
}

export const reviewService = new ReviewService()
