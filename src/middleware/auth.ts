import type { Request, Response, NextFunction } from "express"
import { verifyAccessToken, type TokenPayload } from "../utils/jwt"
import { UnauthorizedError } from "../utils/errors"

export interface AuthRequest extends Request {
  user?: TokenPayload
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  try {
    // Get token from cookies or Authorization header
    const token = req.cookies?.accessToken || req.headers.authorization?.replace("Bearer ", "")

    if (!token) {
      throw new UnauthorizedError("No token provided")
    }

    const payload = verifyAccessToken(token)
    req.user = payload
    next()
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      res.status(401).json({ error: error.message })
    } else {
      res.status(401).json({ error: "Unauthorized" })
    }
  }
}

export function optionalAuthMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  try {
    const token = req.cookies?.accessToken || req.headers.authorization?.replace("Bearer ", "")

    if (token) {
      const payload = verifyAccessToken(token)
      req.user = payload
    }
  } catch (error) {
    // Token invalid or expired, continue without user
  }

  next()
}
