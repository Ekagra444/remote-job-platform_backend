import type { Request, Response, NextFunction } from "express"
import { AppError } from "../utils/errors"
import logger from "../utils/logger"

export function errorHandler(error: Error, req: Request, res: Response, next: NextFunction): void {
  logger.error("Error:", error)

  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      error: error.message,
      statusCode: error.statusCode,
    })
  } else {
    res.status(500).json({
      error: "Internal Server Error",
      statusCode: 500,
    })
  }
}

export function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}
