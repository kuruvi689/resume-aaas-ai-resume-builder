export interface EducationEntry {
  degree: string;
  institution: string;
  year: string;
  grade: string;
}

export interface ExperienceEntry {
  title: string;
  company: string;
  duration: string;
  bullets: string; // Newline separated
}

export interface ProjectEntry {
  name: string;
  tech: string;
  description: string;
}

export interface CertificationEntry {
  name: string;
  issuer: string;
  description: string;
}

export interface ResumeData {
  name: string;
  title: string;
  phone: string;
  email: string;
  address: string;
  linkedin: string;
  github: string;
  about: string;
  education: EducationEntry[];
  experience: ExperienceEntry[];
  technical_skills: string; // Comma separated
  soft_skills: string; // Comma separated
  languages: string; // Comma separated
  projects: ProjectEntry[];
  certifications: CertificationEntry[];
  activities: string; // Newline separated
  declaration: string;
}

export interface AIAnalysis {
  atsScore: number;
  plagScore: number;
  suggestions: string[];
  keywordRecommendations: string[];
  sectionAnalysis: {
    [key: string]: { score: number; feedback: string };
  };
}

export interface Resume {
  id: string;
  userId: string;
  data: ResumeData;
  templateId: string;
  createdAt: any;
  updatedAt: any;
  analysis?: AIAnalysis;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  isPremium: boolean;
  resumesCreated: number;
  role: 'admin' | 'user';
  institutionalCredits?: number;   // undefined means 0 — not yet granted
}

export interface UsageTracking {
  userId: string;
  lastAnalysisAt: any;
  analysisCount: number;
}
