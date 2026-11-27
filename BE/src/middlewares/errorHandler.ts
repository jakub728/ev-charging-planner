import type { Request, Response, NextFunction } from "express";

export const errorHandler = (
  err: Error & { statusCode?: number },
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  console.error(err);

  const statusCode = err.statusCode ?? 500;

  res.status(statusCode).json({
    error: statusCode === 500 ? "Internal server error" : err.message,
  });
};
