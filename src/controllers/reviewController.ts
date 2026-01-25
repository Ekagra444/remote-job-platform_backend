import type { Response } from "express"
import { z } from "zod"
import { reviewService } from "../services/reviewService"
import { validateData, contentSchema, ratingSchema } from "../utils/validation"
import { asyncHandler } from "../middleware/errorHandler"
import type { AuthRequest } from "../middleware/auth"

export class ReviewController {
  create = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" })
      return
    }

    const schema = z.object({
      title: z.string().max(255),
      description: contentSchema,
      rating: ratingSchema,
      hired: z.boolean().default(false),
    })

    const data = validateData(schema, req.body)
    const paramsSchema = z.object({
      platformId:z.uuid()
    })
    const {platformId}=validateData(req.params,paramsSchema)
    const review = await reviewService.createReview(
      req.user.userId,
      platformId,
      data.title,
      data.description,
      data.rating,
      data.hired,
    )

    res.status(201).json(review)
  })

  getByPlatform = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { page = "1", limit = "10", sort = "recent" } = req.query
    const paramsSchema = z.object({
      platformId:z.uuid()
    })
    const {platformId}=validateData(req.params,paramsSchema)
    const result = await reviewService.getReviewsByPlatform(
      platformId,
      {
        sortBy: sort as any,
        limit: Math.min(parseInt(String(limit), 10), 100),
        offset:
          (parseInt(String(page), 10) - 1) *
          parseInt(String(limit), 10),
      },
      req.user?.userId,
    )

    res.status(200).json(result)
  })

  getById = asyncHandler(async (req: AuthRequest, res: Response) => {
      const paramsSchema = z.object({
      reviewId:z.uuid()
    })
    const {reviewId}=validateData(req.params,paramsSchema)
    const review = await reviewService.getReview(
      reviewId,
      req.user?.userId,
    )

    res.status(200).json(review)
  })

  update = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" })
      return
    }

    const schema = z
      .object({
        title: z.string().max(255).optional(),
        description: z.string().max(5000).optional(),
        rating: ratingSchema.optional(),
        hired: z.boolean().optional(),
      })
      .refine(
        (data) => Object.keys(data).length > 0,
        { message: "At least one field must be provided" },
      )

    const data = validateData(schema, req.body)
    const reviewParams=z.object({reviewId:z.uuid()})
    const {reviewId}=validateData(req.params,reviewParams)
    const review = await reviewService.updateReview(
      reviewId,
      req.user.userId,
      data,
    )

    res.status(200).json(review)
  })

  delete = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" })
      return
    }
    const reviewParams=z.object({reviewId:z.uuid()})
    const {reviewId}=validateData(req.params,reviewParams)
    await reviewService.deleteReview(
      reviewId,
      req.user.userId,
    )

    res.status(200).json({ message: "Review deleted" })
  })

  vote = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" })
      return
    }

    const schema = z.object({
      voteType: z.enum(["up", "down"]),
    })

    const { voteType } = validateData(schema, req.body)
    const reviewParams=z.object({reviewId:z.uuid()})
    const {reviewId}=validateData(req.params,reviewParams)
    const result = await reviewService.voteReview(
      reviewId,
      req.user.userId,
      voteType,
    )

    res.status(200).json(result)
  })
}

export const reviewController = new ReviewController()
