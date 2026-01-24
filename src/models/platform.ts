/* 
  Decoupling DB from DTO
*/
export interface JobPlatform {
  id: string
  name: string
  url: string
  description?: string
  logoUrl?: string
  industryTags: string[]
  avgRating: number
  reviewCount: number
  upvoteCount: number
  downvoteCount: number
  createdAt: Date
  updatedAt: Date
}

export interface PlatformDTO {
  id: string
  name: string
  url: string
  description?: string
  logoUrl?: string
  industryTags: string[]
  avgRating: number
  reviewCount: number
  upvoteCount: number
  downvoteCount: number
}

export function toPlatformDTO(platform: JobPlatform): PlatformDTO {
  return {
    id: platform.id,
    name: platform.name,
    url: platform.url,
    description: platform.description,
    logoUrl: platform.logoUrl,
    industryTags: platform.industryTags,
    avgRating: platform.avgRating,
    reviewCount: platform.reviewCount,
    upvoteCount: platform.upvoteCount,
    downvoteCount: platform.downvoteCount,
  }
}
