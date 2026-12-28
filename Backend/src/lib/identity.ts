// Who is asking, and in which workspace. Standalone this is Sensei's own access
// token; a mounted module is given Hina's answer with setIdentity.
import type { Request } from "express";
import jwt from "jsonwebtoken";
import prisma from "./prisma.js";

export type Identity = { userId: string; workspaceId: string };
type Resolve = (req: Request) => Identity | Promise<Identity>;

// Thrown for a request that carries no usable sign-in.
export class SignedOut extends Error {}

// A person's workspace never changes, so it is only looked up once.
const workspaces = new Map<string, string>();

const fromAccessToken: Resolve = async (req) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw new SignedOut();

  let userId: string;
  try {
    const decoded = jwt.verify(
      header.split(" ")[1],
      process.env.ACCESS_TOKEN_SECRET as string,
    ) as { id: string };
    userId = decoded.id;
  } catch {
    throw new SignedOut();
  }

  let workspaceId = workspaces.get(userId);
  if (!workspaceId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { workspaceId: true },
    });
    // A token outlives its account by a few minutes; what it then tries to
    // write is refused by the database.
    workspaceId = user?.workspaceId ?? "";
    if (workspaceId) workspaces.set(userId, workspaceId);
  }
  return { userId, workspaceId };
};

let resolve: Resolve = fromAccessToken;

export const setIdentity = (next: Resolve) => {
  resolve = next;
};

export const identify = (req: Request) => resolve(req);
