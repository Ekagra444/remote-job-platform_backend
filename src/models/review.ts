export interface Review {
  id: string
  userId: string
  platformId: string
  title: string
  description: string
  rating: number
  hired: boolean
  upvoteCount: number
  downvoteCount: number
  commentCount: number
  createdAt: Date
  updatedAt: Date
}

export interface ReviewDTO {
  id: string
  userId: string
  title: string
  description: string
  rating: number
  hired: boolean
  upvoteCount: number
  downvoteCount: number
  commentCount: number
  userVote?: "up" | "down" | null
}

export function toReviewDTO(review: Review, userVote?: "up" | "down" | null): ReviewDTO {
  return {
    id: review.id,
    userId: review.userId,
    title: review.title,
    description: review.description,
    rating: review.rating,
    hired: review.hired,
    upvoteCount: review.upvoteCount,
    downvoteCount: review.downvoteCount,
    commentCount: review.commentCount,
    userVote,
  }
}
