import { Prisma } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";

interface UpdateJDParams {
  title?: string;
  rawText?: string;
  roleCategory?: string;
}
async function createJD(
  userId: string,
  title: string,
  rawText: string,
  roleCategory?: string,
) {
  const jdData = await prisma.jobDescription.create({
    data: {
      userId,
      title,
      rawText,
      roleCategory: roleCategory,
    },
  });

  return jdData;
}
async function getUserJDs(userId: string) {
  const jdData = await prisma.jobDescription.findMany({
    where: {
      userId: userId,
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      createdAt: true,
      updatedAt: true,
      parsedData: true,
    },
  });

  return jdData;
}

async function getJDById(userId: string, JDId: string) {
  const jdData = await prisma.jobDescription.findFirst({
    where: {
      userId: userId,
      id: JDId,
    },
    select: {
      id: true,
      title: true,
      rawText: true,
      createdAt: true,
      updatedAt: true,
      parsedData: true,
    },
  });
  if (!jdData) {
    throw new AppError("Job description not found", 404, "JD_NOT_FOUND");
  }
  return jdData;
}

async function updateJD(userId: string, JDId: string, data: UpdateJDParams) {
  const existJDData = await prisma.jobDescription.findFirst({
    where: {
      userId: userId,
      id: JDId,
    },
  });
  if (!existJDData) {
    throw new AppError("Job description not found", 404, "JD_NOT_FOUND");
  }

  const select = { id: true, title: true, updatedAt: true };
  const newText =
    data.rawText !== undefined && data.rawText !== existJDData.rawText;

  if (!newText) {
    return prisma.jobDescription.update({ where: { id: JDId }, data, select });
  }

  // The questions of a running interview come from the analysis.
  const running = await prisma.interviewSession.count({
    where: { jdId: JDId, completed: false },
  });
  if (running) {
    throw new AppError(
      "An interview in progress uses this job description. Finish or end it before changing the text.",
      409,
      "JD_IN_USE",
    );
  }

  // What was worked out from the old text goes: the analysis, the role it
  // found, and matches against it.
  const [jdData] = await prisma.$transaction([
    prisma.jobDescription.update({
      where: { id: JDId },
      data: {
        ...data,
        parsedData: Prisma.DbNull,
        topicMatrix: Prisma.DbNull,
        ...(existJDData.parsedData && !data.roleCategory
          ? { roleCategory: null }
          : {}),
      },
      select,
    }),
    prisma.resumeJDMatch.deleteMany({ where: { jdId: JDId } }),
  ]);

  return jdData;
}

async function deleteJD(userId: string, JDId: string) {
  const existJDData = await prisma.jobDescription.findFirst({
    where: {
      id: JDId,
      userId: userId,
    },
  });
  if (!existJDData) {
    throw new AppError("Job description not found", 404, "JD_NOT_FOUND");
  }

  const sessionCount = await prisma.interviewSession.count({
    where: { jdId: JDId },
  });

  if (sessionCount > 0) {
    throw new AppError(
      `Cannot delete: this job description is used in ${sessionCount} interview session(s)`,
      400,
      "JD_IN_USE",
    );
  }
  const jdData = await prisma.jobDescription.delete({
    where: {
      id: JDId,
    },
  });
  return jdData;
}

export default { createJD, getUserJDs, getJDById, updateJD, deleteJD };
