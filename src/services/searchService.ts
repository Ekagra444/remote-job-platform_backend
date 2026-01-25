import { platformRepository } from "../repositories/platformRepository"
import logger from "../utils/logger"

export class SearchService {
  async searchPlatforms(query: string, limit = 10, offset = 0): Promise<any> {
    const result = await platformRepository.findAll({
      search: query,
      limit,
      offset,
    })

    logger.info(`Search performed: ${query}`)
    return result
  }

  async filterPlatformsByIndustry(industry: string, limit = 10, offset = 0): Promise<any> {
    return platformRepository.findAll({
      industry,
      limit,
      offset,
    })
  }

  async getTrendingPlatforms(limit = 10): Promise<any> {
    const result = await platformRepository.findAll({
      sortBy: "reviews",
      limit,
    })

    return result
  }

  async getTopRatedPlatforms(limit = 10): Promise<any> {
    const result = await platformRepository.findAll({
      sortBy: "rating",
      limit,
    })

    return result
  }
}

export const searchService = new SearchService()
