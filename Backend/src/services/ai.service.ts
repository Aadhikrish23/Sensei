import aiClient from "../lib/aiClient.js";
import prisma from "../lib/prisma.js";
import crypto from "crypto";
import { buildTopicMatrix } from "./topicMatrixBuilder.js";
import resumeService from "./resume.service.js";
import { AppError } from "../utils/AppError.js";
import { shareInFlight } from "../utils/shareInFlight.js";
import type { JobDescription, Resume } from "../generated/prisma/client.js";

async function parseJobDescription(
  jdId: string,
  userId: string,
  requestId: string,
) {
  // 1️⃣ Get JD from DB
  const jd = await prisma.jobDescription.findFirst({
    where: {
      id: jdId,
      userId: userId,
    },
  });

  if (!jd) {
throw new AppError("Job description not found", 404, "JD_NOT_FOUND");  }

  if (jd.parsedData) {
    return {
      parsedData: jd.parsedData,
    };
  }

  return shareInFlight(`jd:${jd.id}:${jd.updatedAt.getTime()}`, () =>
    analyzeJD(jd, requestId),
  );
}

async function analyzeJD(jd: JobDescription, requestId: string) {
  // 2️⃣ Call FastAPI AI service
  const response = await aiClient.post(
    "/parse-jd",
    {
      rawText: jd.rawText,
    },
    {
      headers: {
        "x-request-id": requestId,
        "x-ai-type": "resume_analysis",
      },
    },
  );
  const parsedData = response.data;
  const topicMatrix = buildTopicMatrix(parsedData.topics || []);

  // 3️⃣ Update JD with parsed data
  const { count } = await prisma.jobDescription.updateMany({
    // Not if the text was edited meanwhile: this analysis is of the old one.
    where: {
      id: jd.id,
      rawText: jd.rawText,
    },
    data: {
      parsedData: parsedData,
      roleCategory: parsedData.role || jd.roleCategory,
      topicMatrix: topicMatrix,
    },
  });

  if (!count) {
    throw new AppError(
      "The job description changed while it was being analyzed. Analyze it again.",
      409,
      "JD_CHANGED",
    );
  }

  return prisma.jobDescription.findUniqueOrThrow({ where: { id: jd.id } });
}

async function parseResume(
  resumeId: string,
  userId: string,
  requestId: string,
) {
  const Resume = await prisma.resume.findFirst({
    where: {
      id: resumeId,
      userId: userId,
    },
  });

  if (!Resume) {
throw new AppError("Resume not found", 404, "RESUME_NOT_FOUND");  }

  if (Resume.parsedData) {
    return {
      parsedData: Resume.parsedData,
    };
  }

  return shareInFlight(`resume:${Resume.id}`, () =>
    analyzeResume(Resume, requestId),
  );
}

async function analyzeResume(Resume: Resume, requestId: string) {
  const response = await aiClient.post(
    "/parse-resume",
    {
      rawText: Resume.extractedText,
    },
    {
      headers: {
        "x-request-id": requestId,
        "x-ai-type": "resume_analysis",
      },
    },
  );
  const parsedData = response.data;

  if (!parsedData.name && !parsedData.email && !parsedData.phone) {
    await resumeService.deleteResumeService(Resume.id, Resume.userId);
throw new AppError(
  "Uploaded file is not a valid resume",
  400,
  "INVALID_RESUME"
);  }

  const topicMatrix = buildTopicMatrix(parsedData.topics || []);
  const updatedResume = await prisma.resume.update({
    where: {
      id: Resume.id,
    },
    data: {
      parsedData: parsedData,
      topicMatrix: topicMatrix,
    },
  });
  return updatedResume;
}

async function match_jd_resume(
  resumeId: string,
  jdId: string,
  userId: string,
  requestId: string,
) {
  const resume = await prisma.resume.findFirst({
    where: {
      id: resumeId,
      userId: userId,
    },
  });

  if (!resume) {
throw new AppError("Resume not found", 404, "RESUME_NOT_FOUND");  }

  // 2️⃣ Fetch job description
  const jd = await prisma.jobDescription.findFirst({
    where: {
      id: jdId,
      userId: userId,
    },
  });

  if (!jd) {
throw new AppError("Job description not found", 404, "JD_NOT_FOUND");  }

  if (!resume.parsedData || !jd.parsedData) {
throw new AppError(
  "Resume or Job Description not analyzed yet",
  400,
  "DATA_NOT_PARSED"
);  }

  const resumeVersionHash = generateHash(resume.parsedData);
  const jdVersionHash = generateHash(jd.parsedData);

  const existingMatch = await prisma.resumeJDMatch.findFirst({
    where: {
      userId,
      resumeId: resume.id,
      jdId: jd.id,
      resumeVersionHash,
      jdVersionHash,
    },
  });
  if (existingMatch) {
    return existingMatch;
  }

  return shareInFlight(
    `match:${resume.id}:${jd.id}:${resumeVersionHash}:${jdVersionHash}`,
    () => matchWithAI(resume, jd, resumeVersionHash, jdVersionHash, requestId),
  );
}

async function matchWithAI(
  resume: Resume,
  jd: JobDescription,
  resumeVersionHash: string,
  jdVersionHash: string,
  requestId: string,
) {
  const { userId, id: resumeId } = resume;
  const jdId = jd.id;

  const aiResponse = await aiClient.post(
    "/match-resume-jd",
    {
      resume_data: resume.parsedData,
      jd_data: jd.parsedData,
    },
    {
      headers: {
        "x-request-id": requestId,
        "x-ai-type": "evaluation",
      },
    },
  );

  const aiResult = aiResponse.data;

  const strongSkills = aiResult.strongSkills || [];
  const missingSkills = aiResult.missingSkills || [];

  const partiallyMatchedSkills = aiResult.partiallyMatchedSkills || [];

  const improvementSuggestions =
    aiResult.improvement_suggestions || aiResult.improvementSuggestions || [];

  const matchPercentage = aiResult.matchPercentage || 0;

  // 5️⃣ Save Match Result
  const matchResult = await prisma.resumeJDMatch.upsert({
    where: {
      resumeId_jdId: {
        resumeId: resumeId,
        jdId: jdId,
      },
    },
    update: {
      matchPercentage,
      strongSkills,
      missingSkills,
      partiallyMatchedSkills,
      improvementSuggestions,
      resumeVersionHash,
      jdVersionHash,
      analyzedAt: new Date(),
    },
    create: {
      userId,
      resumeId,
      jdId,
      matchPercentage,
      strongSkills,
      missingSkills,
      partiallyMatchedSkills,
      improvementSuggestions,
      resumeVersionHash,
      jdVersionHash,
    },
  });
  return matchResult;
}

export default { parseJobDescription, parseResume, match_jd_resume };

function generateHash(data: any) {
  return crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
}
