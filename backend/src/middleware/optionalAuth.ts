import { Request, Response, NextFunction } from "express";
import { verifyAuthToken } from "../utils/auth";

export interface AuthenticatedUser {
  userId: string;
  email: string;
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
    }
  }
}

export function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    const token = header.slice(7).trim();
    const payload = verifyAuthToken(token);
    if (payload) {
      req.authUser = {
        userId: payload.userId,
        email: payload.email,
        name: payload.name,
      };
    }
  }
  next();
}
