import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError.js";

// The refresh cookie is sent from any site, so routes that act on it accept
// only our own pages. Browsers always name the page's origin on a POST;
// programs without one hold no cookie of somebody else's.
export const onlyFrom =
  (allowed: string[]) => (req: Request, _res: Response, next: NextFunction) => {
    const { origin } = req.headers;
    next(
      origin && !allowed.includes(origin)
        ? new AppError("This page may not use the account service", 403, "BAD_ORIGIN")
        : undefined,
    );
  };
