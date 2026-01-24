/* 
  Decoupling DB from DTO
*/
export interface Comment {
  id: string
  userId: string
  platformId: string
  content: string
  parentId?: string
  likeCount: number
  replyCount: number
  createdAt: Date
  updatedAt: Date
}

export interface CommentDTO {
  id: string
  userId: string
  content: string
  parentId?: string
  likeCount: number
  replyCount: number
  userLiked?: boolean
  createdAt: Date
}

export function toCommentDTO(comment: Comment, userLiked?: boolean): CommentDTO {
  return {
    id: comment.id,
    userId: comment.userId,
    content: comment.content,
    parentId: comment.parentId,
    likeCount: comment.likeCount,
    replyCount: comment.replyCount,
    userLiked,
    createdAt: comment.createdAt,
  }
}
