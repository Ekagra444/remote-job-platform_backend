import type { Response } from "express";
import { z } from "zod";

import { commentService } from "../services/commentService";
import { validateData, contentSchema } from "../utils/validation";
import { asyncHandler } from "../middleware/errorHandler";
import type { AuthRequest } from "../middleware/auth";

export class CommentController {
  create = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const schema = z.object({
      content: contentSchema,
      parentId: z.string().uuid(),
    });

    const { content, parentId } = validateData(req.body, schema);
    const paramsSchema = z.object({
      platformId: z.uuid(),
    });
    const { platformId } = validateData(req.params, paramsSchema);
    const comment = await commentService.createComment(
      req.user.userId,
      platformId,
      content,
      parentId,
    );

    res.status(201).json(comment);
  });

  getByPlatform = asyncHandler(async (req: AuthRequest, res: Response) => {
    const page = Number(req.query.page ?? 1);
    const limit = Math.min(Number(req.query.limit ?? 20), 100);
    const sort = (req.query.sort ?? "recent") as any;
    const paramsSchema = z.object({
      platformId: z.uuid(),
    });
    const { platformId } = validateData(req.params, paramsSchema);        
    const result = await commentService.getComments(
      platformId,
      {
        sortBy: sort,
        limit,
        offset: (page - 1) * limit,
      },
      req.user?.userId,
    );

    res.status(200).json(result);
  });

  getReplies = asyncHandler(async (req: AuthRequest, res: Response) => {
    const page = Number(req.query.page ?? 1);
    const limit = Math.min(Number(req.query.limit ?? 10), 100);
    const sort = (req.query.sort ?? "recent") as any;
    const paramsSchema = z.object({
      commentId: z.uuid(),
    });
    const { commentId } = validateData(req.params, paramsSchema);
    const result = await commentService.getReplies(
      commentId,
      {
        sortBy: sort,
        limit,
        offset: (page - 1) * limit,
      },
      req.user?.userId,
    );

    res.status(200).json(result);
  });

  update = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const schema = z.object({
      content: contentSchema,
    });

    const { content } = validateData(req.body, schema);
    const paramsSchema = z.object({
      commentId: z.uuid(),
    });
    const { commentId } = validateData(req.params, paramsSchema);
    const comment = await commentService.updateComment(
      commentId,
      req.user.userId,
      content,
    );

    res.status(200).json(comment);
  });

  delete = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const paramsSchema = z.object({
      commentId: z.uuid(),
    });
    const { commentId } = validateData(req.params, paramsSchema);
    await commentService.deleteComment(
      commentId,
      req.user.userId,
    );

    res.status(200).json({ message: "Comment deleted" });
  });

  like = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const paramsSchema = z.object({
      commentId: z.uuid(),
    });
    const { commentId } = validateData(req.params, paramsSchema);
    const result = await commentService.likeComment(
      commentId,
      req.user.userId,
    );

    res.status(200).json(result);
  });
}

export const commentController = new CommentController();
