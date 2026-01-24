import jwt from "jsonwebtoken"
import { config } from "../config/env"
import { UnauthorizedError } from "./errors"

export interface TokenPayload {
  userId: string
  email: string
  iat?: number
  exp?: number
}

export function generateAccessToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, config.jwt.secret, {
    expiresIn:Number( config.jwt.expirity),
  })
}

export function generateRefreshToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, config.jwt.refreshSecret, {
    expiresIn: Number(config.jwt.refreshExpiry),
  })
}

export function verifyAccessToken(token: string): TokenPayload {
  try {
    return jwt.verify(token, config.jwt.secret) as TokenPayload
  } catch (error) {
    throw new UnauthorizedError("Invalid or expired token")
  }
}

export function verifyRefreshToken(token: string): TokenPayload {
  try {
    return jwt.verify(token, config.jwt.refreshSecret) as TokenPayload
  } catch (error) {
    throw new UnauthorizedError("Invalid or expired refresh token")
  }
}
