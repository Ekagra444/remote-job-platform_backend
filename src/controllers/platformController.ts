import type { Request, Response } from "express"
import { platformService } from "../services/platformService"
import { validateData, platformNameSchema } from "../utils/validation"
import { asyncHandler } from "../middleware/errorHandler"
import type { AuthRequest } from "../middleware/auth"
import z from "zod"

export class PlatformController {
  create = asyncHandler(async (req: AuthRequest, res: Response) => {
    const schema = z.object({
      name: platformNameSchema,
      url: z.url(),
      description: z.string().max(1000).optional(),
      logoUrl: z.url().optional(),
      industryTags: z.array(z.string()).optional(),
    })

    const data = validateData(req.body, schema)

    const platform = await platformService.createPlatform(
      data.name,
      data.url,
      data.description,
      data.logoUrl,
      data.industryTags,
    )

    res.status(201).json(platform)
  })

  getById = asyncHandler(async (req: AuthRequest, res: Response) => {
    const schema=z.object({
        id:z.uuid(),
    });
    const {id}=validateData(req.params,schema);
    const platform = await platformService.getPlatformWithRatings(id, req.user?.userId)

    res.status(200).json(platform)
  })

  list = asyncHandler(async (req: Request, res: Response) => {
    const { page = "1", limit = "10", search = "", industry = "", sort = "rating" } = req.query

    const result = await platformService.listPlatforms({
      search: String(search),
      industry: String(industry),
      sortBy: (sort as any) || "rating",
      limit: Math.min(Number.parseInt(String(limit), 10), 100),
      offset: (Number.parseInt(String(page), 10) - 1) * Number.parseInt(String(limit), 10),
    })

    res.status(200).json(result)
  })

  search = asyncHandler(async (req: Request, res: Response) => {
    const { q, limit = "10" } = req.query

    if (!q) {
      res.status(400).json({ error: "Search query required" })
      return
    }

    const result = await platformService.searchPlatforms(String(q), {
      limit: Number.parseInt(String(limit), 10),
    })

    res.status(200).json(result)
  })

  delete = asyncHandler(async (req: AuthRequest, res: Response) => {
    // TODO: Add admin check
    const schema=z.object({
        id:z.uuid(),
    });
    const {id}=validateData(req.params,schema);
    await platformService.deletePlatform(id)

    res.status(200).json({ message: "Platform deleted" })
  })
}

export const platformController = new PlatformController()
