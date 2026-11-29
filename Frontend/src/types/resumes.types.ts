export interface Resume {
  id: string;
  title: string;
  createdAt: string;
  updatedAt?: string;
  parsedData?:string;
}

export interface UploadResumeResponse {
  message: string;
  data: Resume;
}

export interface GetResumesResponse {
  data: Resume[];
}

export interface DeleteResumeResponse {
  message: string;
}

export interface RenameResumeResponse {
  message: string;
  data: {
    id: string;
    title: string;
    updatedAt: string;
  };
}

export type ResumeAnalysisValue =
  | string
  | number
  | boolean
  | string[]
  | Record<string, unknown>[]
  | Record<string, unknown>;

export type ResumeAnalysis = Record<string, ResumeAnalysisValue>;

export interface AnalyzeResumeResponse {
  parsedData: ResumeAnalysis;
}