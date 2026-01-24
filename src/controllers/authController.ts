import type { Request, Response } from "express";
import { z } from "zod";

import { authService } from "../services/authService";
import { validateData, emailSchema, passwordSchema, usernameSchema } from "../utils/validation";
import { asyncHandler } from "../middleware/errorHandler";
import type { AuthRequest } from "../middleware/auth";
import { config } from "../config/env";

export class AuthController {
  register = asyncHandler(async (req: Request, res: Response) => {
    const schema = z.object({
      email: emailSchema,
      username: usernameSchema,
      password: passwordSchema,
    });

    const obj:z.infer<typeof schema> = validateData(req.body, schema);
    const { email, username, password } = obj;
    const { user, accessToken, refreshToken } =
      await authService.register(email, username, password);

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: config.server.nodeEnv === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      user,
      accessToken,
      message: "User registered successfully",
    });
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const schema = z.object({
      email: emailSchema,
      password: passwordSchema,
    });

    const obj1:z.infer<typeof schema> = validateData(req.body, schema);
    const { email, password }=obj1;
    const { user, accessToken, refreshToken } =
      await authService.login(email, password);

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: config.server.nodeEnv === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      user,
      accessToken,
      message: "Logged in successfully",
    });
  });

  refresh = asyncHandler(async (req: Request, res: Response) => {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      res.status(401).json({ error: "Refresh token not found" });
      return;
    }

    const { accessToken } =
      await authService.refreshAccessToken(refreshToken);

    res.status(200).json({ accessToken });
  });

  logout = asyncHandler(async (_req: Request, res: Response) => {
    res.clearCookie("refreshToken");
    res.status(200).json({ message: "Logged out successfully" });
  });

  getProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const user = await authService.getUserProfile(req.user.userId);
    res.status(200).json(user);
  });
}

export const authController = new AuthController();
