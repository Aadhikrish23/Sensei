import type { Request, Response, NextFunction } from "express";
import { identify, SignedOut } from "../lib/identity.js";
import { runInWorkspace } from "../lib/workspace.js";

const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  let who;
  try {
    who = await identify(req);
  } catch (error) {
    if (error instanceof SignedOut) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
    return next(error);
  }

  req.user = { id: who.userId };
  runInWorkspace(who.workspaceId, next);
};

export default authenticate;
