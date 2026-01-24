import { getPool } from "../config/database"
import type { User } from "../models/user"
import logger from "../utils/logger"
import { NotFoundError, InternalServerError } from "../utils/errors"

export class UserRepository {
  async create(email: string, username: string, passwordHash: string): Promise<User> {
    const query = `
      INSERT INTO users (email, username, password_hash)
      VALUES ($1, $2, $3)
      RETURNING *;
    `

    try {
      const result = await getPool().query(query, [email, username, passwordHash])
      return this.mapToUser(result.rows[0])
    } catch (error) {
      logger.error("Error creating user:", error)
      throw new InternalServerError("Failed to create user")
    }
  }

  async findByEmail(email: string): Promise<User | null> {
    const query = "SELECT * FROM users WHERE email = $1;"

    try {
      const result = await getPool().query(query, [email])
      return result.rows.length > 0 ? this.mapToUser(result.rows[0]) : null
    } catch (error) {
      logger.error("Error finding user by email:", error)
      throw new InternalServerError("Failed to find user")
    }
  }

  async findById(id: string): Promise<User | null> {
    const query = "SELECT * FROM users WHERE id = $1;"

    try {
      const result = await getPool().query(query, [id])
      return result.rows.length > 0 ? this.mapToUser(result.rows[0]) : null
    } catch (error) {
      logger.error("Error finding user by id:", error)
      throw new InternalServerError("Failed to find user")
    }
  }

  async findByUsername(username: string): Promise<User | null> {
    const query = "SELECT * FROM users WHERE username = $1;"

    try {
      const result = await getPool().query(query, [username])
      return result.rows.length > 0 ? this.mapToUser(result.rows[0]) : null
    } catch (error) {
      logger.error("Error finding user by username:", error)
      throw new InternalServerError("Failed to find user")
    }
  }

  async updateProfile(userId: string, updates: Partial<User>): Promise<User> {
    const allowedFields = ["avatar_url", "bio"]
    const setClause = Object.keys(updates)
      .filter((key) => allowedFields.includes(key))
      .map((key, index) => `${this.camelToSnake(key)} = $${index + 1}`)
      .join(", ")

    if (!setClause) {
      throw new Error("No valid fields to update")
    }

    const values = Object.values(updates).filter((_, index) => allowedFields.includes(Object.keys(updates)[index]))

    const query = `
      UPDATE users
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${values.length + 1}
      RETURNING *;
    `

    try {
      const result = await getPool().query(query, [...values, userId])
      if (result.rows.length === 0) {
        throw new NotFoundError("User not found")
      }
      return this.mapToUser(result.rows[0])
    } catch (error) {
      logger.error("Error updating user profile:", error)
      throw new InternalServerError("Failed to update user profile")
    }
  }

  async updateReputation(userId: string, delta: number): Promise<void> {
    const query = `
      UPDATE users
      SET reputation = reputation + $1
      WHERE id = $2;
    `

    try {
      await getPool().query(query, [delta, userId])
    } catch (error) {
      logger.error("Error updating reputation:", error)
      throw new InternalServerError("Failed to update reputation")
    }
  }

  private mapToUser(row: any): User {
    return {
      id: row.id,
      email: row.email,
      username: row.username,
      passwordHash: row.password_hash,
      avatarUrl: row.avatar_url,
      bio: row.bio,
      reputation: row.reputation,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  }

  private camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
  }
}

export const userRepository = new UserRepository()
