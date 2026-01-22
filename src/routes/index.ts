import { Router } from "express"
import authRoutes from "./auth"
import platformRoutes from "./platforms"
import reviewRoutes from "./reviews"
import commentRoutes from "./comments"

const router = Router()

router.use("/auth", authRoutes)
router.use("/platforms", platformRoutes)
router.use("/platforms/:platformId/reviews", reviewRoutes)
router.use("/platforms/:platformId/comments", commentRoutes)

export default router
