import { Router } from "express"
import { reviewController } from "../controllers/reviewController"
import { authMiddleware, optionalAuthMiddleware } from "../middleware/auth"

const router = Router({ mergeParams: true })

// Create review
router.post("/", authMiddleware, reviewController.create)

// Get reviews by platform
router.get("/", optionalAuthMiddleware, reviewController.getByPlatform)

// Get single review
router.get("/:reviewId", optionalAuthMiddleware, reviewController.getById)

// Update review
router.put("/:reviewId", authMiddleware, reviewController.update)

// Delete review
router.delete("/:reviewId", authMiddleware, reviewController.delete)

// Vote on review
router.post("/:reviewId/vote", authMiddleware, reviewController.vote)

export default router
