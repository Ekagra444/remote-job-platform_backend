import { platformRepository, type PlatformFilter } from "../repositories/platformRepository"
import { reviewRepository } from "../repositories/reviewRepository"
import { voteRepository } from "../repositories/voteRepository"
import { NotFoundError, ConflictError } from "../utils/errors"
import logger from "../utils/logger"

export class PlatformService {
  async createPlatform(
    name: string,
    url: string,
    description?: string,
    logoUrl?: string,
    industryTags: string[] = [],
  ): Promise<any> {
    // Check if platform already exists
    const existing = await platformRepository.findByName(name)
    if (existing) {
      throw new ConflictError("Platform already exists")
    }

    const platform = await platformRepository.create(name, url, description, logoUrl, industryTags)

    logger.info(`Platform created: ${name}`)
    return platform
  }

  async getPlatformWithRatings(platformId: string, userId?: string): Promise<any> {
    const platform = await platformRepository.findById(platformId)
    if (!platform) {
      throw new NotFoundError("Platform not found")
    }

    // Get reviews count and rating details
    const { reviews } = await reviewRepository.findByPlatformId(platformId, {
      limit: 1,
    })

    return {
      ...platform,
      userVote: userId ? await this.getUserVoteForPlatform(platformId, userId) : null,
    }
  }

  async listPlatforms(filters: PlatformFilter = {}): Promise<any> {
    return platformRepository.findAll(filters)
  }

  async searchPlatforms(query: string, filters: Partial<PlatformFilter> = {}): Promise<any> {
    return platformRepository.findAll({
      search: query,
      ...filters,
    })
  }

  async updatePlatformRatings(platformId: string): Promise<void> {
    const platform = await platformRepository.findById(platformId)
    if (!platform) {
      throw new NotFoundError("Platform not found")
    }

    // Get review counts
    const { reviews, total } = await reviewRepository.findByPlatformId(platformId, { limit: 1000 })

    if (total === 0) {
      await platformRepository.updateRating(platformId, 0, 0, 0, 0)
      return
    }

    // Calculate average rating
    const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0)
    const avgRating = Math.round((totalRating / total) * 100) / 100

    // Get vote counts
    let upvoteCount = 0
    let downvoteCount = 0

    for (const review of reviews) {
      const votes = await voteRepository.getReviewVoteCounts(review.id)
      upvoteCount += votes.upvotes
      downvoteCount += votes.downvotes
    }

    await platformRepository.updateRating(platformId, avgRating, total, upvoteCount, downvoteCount)

    logger.info(`Platform ratings updated: ${platformId}`)
  }

  async getUserVoteForPlatform(platformId: string, userId: string): Promise<"up" | "down" | null> {
    // Get first review and check vote
    const { reviews } = await reviewRepository.findByPlatformId(platformId, {
      limit: 1,
    })

    if (reviews.length === 0) return null

    return voteRepository.getUserReviewVote(userId, reviews[0].id)
  }

  async deletePlatform(platformId: string): Promise<void> {
    await platformRepository.delete(platformId)
    logger.info(`Platform deleted: ${platformId}`)
  }
}

export const platformService = new PlatformService()
