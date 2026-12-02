import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({
      message: "Musisz być zalogowany",
    });
  }

  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error("Brak JWT_SECRET w zmiennych środowiskowych");
  }

  try {
    const payload = jwt.verify(token, jwtSecret);

    req.userId = (payload as { userId: string }).userId;

    next();
  } catch {
    return res.status(401).json({
      message: "Sesja wygasła. Zaloguj się ponownie",
    });
  }
}
