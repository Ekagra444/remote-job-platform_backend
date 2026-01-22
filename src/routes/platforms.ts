import { Router } from "express"
import { platformController } from "../controllers/platformController"
import { optionalAuthMiddleware, authMiddleware } from "../middleware/auth"

const router = Router()

// List all platforms with filters
router.get("/", optionalAuthMiddleware, platformController.list)

// Search platforms
router.get("/search", platformController.search)

// Get single platform
router.get("/:id", optionalAuthMiddleware, platformController.getById)

// Create platform (admin only)
router.post("/", authMiddleware, platformController.create)

// Delete platform (admin only)
router.delete("/:id", authMiddleware, platformController.delete)

export default router
