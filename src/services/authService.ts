import { userRepository } from "../repositories/userRepository"
import { hashPassword, comparePassword } from "../utils/password"
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../utils/jwt"
import { ConflictError, UnauthorizedError } from "../utils/errors"
import { toUserDTO } from "../models/user"
import logger from "../utils/logger"

export class AuthService {
  async register(
    email: string,
    username: string,
    password: string,
  ): Promise<{ user: any; accessToken: string; refreshToken: string }> {
    // Check if user already exists
    const existingUser = await userRepository.findByEmail(email)
    if (existingUser) {
      throw new ConflictError("Email already registered")
    }

    const existingUsername = await userRepository.findByUsername(username)
    if (existingUsername) {
      throw new ConflictError("Username already taken")
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Create user
    const user = await userRepository.create(email, username, passwordHash)
    const userDTO = toUserDTO(user)

    // Generate tokens
    const accessToken = generateAccessToken(user.id, user.email)
    const refreshToken = generateRefreshToken(user.id, user.email)

    logger.info(`User registered: ${email}`)

    return { user: userDTO, accessToken, refreshToken }
  }

  async login(email: string, password: string): Promise<{ user: any; accessToken: string; refreshToken: string }> {
    // Find user
    const user = await userRepository.findByEmail(email)
    if (!user) {
      throw new UnauthorizedError("Invalid email or password")
    }

    // Compare passwords
    const validPassword = await comparePassword(password, user.passwordHash)
    if (!validPassword) {
      throw new UnauthorizedError("Invalid email or password")
    }

    const userDTO = toUserDTO(user)

    // Generate tokens
    const accessToken = generateAccessToken(user.id, user.email)
    const refreshToken = generateRefreshToken(user.id, user.email)

    logger.info(`User logged in: ${email}`)

    return { user: userDTO, accessToken, refreshToken }
  }

  async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string }> {
    const payload = verifyRefreshToken(refreshToken)
    const accessToken = generateAccessToken(payload.userId, payload.email)

    return { accessToken }
  }

  async getUserProfile(userId: string): Promise<any> {
    const user = await userRepository.findById(userId)
    if (!user) {
      throw new UnauthorizedError("User not found")
    }

    return toUserDTO(user)
  }
}

export const authService = new AuthService()
