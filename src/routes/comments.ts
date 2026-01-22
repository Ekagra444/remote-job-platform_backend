import { Router } from "express"
import { commentController } from "../controllers/commentController"
import { authMiddleware, optionalAuthMiddleware } from "../middleware/auth"

const router = Router({ mergeParams: true })

// Create comment
router.post("/", authMiddleware, commentController.create)

// Get comments by platform
router.get("/", optionalAuthMiddleware, commentController.getByPlatform)

// Get replies to a comment
router.get("/:commentId/replies", optionalAuthMiddleware, commentController.getReplies)

// Update comment
router.put("/:commentId", authMiddleware, commentController.update)

// Delete comment
router.delete("/:commentId", authMiddleware, commentController.delete)

// Like comment
router.post("/:commentId/like", authMiddleware, commentController.like)

export default router
