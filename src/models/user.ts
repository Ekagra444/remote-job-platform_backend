export interface User {
  id: string
  email: string
  username: string
  passwordHash: string
  avatarUrl?: string
  bio?: string
  reputation: number
  createdAt: Date
  updatedAt: Date
}

export interface UserDTO {
  id: string
  email: string
  username: string
  avatarUrl?: string
  bio?: string
  reputation: number
}

export function toUserDTO(user: User): UserDTO {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    reputation: user.reputation,
  }
}
