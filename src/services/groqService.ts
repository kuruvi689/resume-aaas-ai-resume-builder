import Groq from "groq-sdk";
import { ResumeData, AIAnalysis } from "../types";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  dangerouslyAllowBrowser: true,
});

export const analyzeResume = async (resumeData: ResumeData, jobDescription?: string): Promise<AIAnalysis> => {
  const prompt = `
    Analyze the following resume data and provide a detailed assessment.
    If a job description is provided, tailor the analysis to it.
    
    Resume Data:
    ${JSON.stringify(resumeData, null, 2)}
    
    Job Description:
    ${jobDescription || "Not provided"}
    
    Respond ONLY with a JSON object in the following format:
    {
      "atsScore": number (0-100),
      "plagScore": number (0-100, lower is better),
      "suggestions": string[],
      "keywordRecommendations": string[],
      "sectionAnalysis": {
        "personal": { "score": number, "feedback": string },
        "about": { "score": number, "feedback": string },
        "education": { "score": number, "feedback": string },
        "experience": { "score": number, "feedback": string },
        "skills": { "score": number, "feedback": string },
        "projects": { "score": number, "feedback": string },
        "certifications": { "score": number, "feedback": string },
        "activities": { "score": number, "feedback": string }
      }
    }
  `;

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You are an expert AI Resume Builder and Career Coach. Your goal is to help users create professional, ATS-optimized resumes.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
    });

    const content = chatCompletion.choices[0]?.message?.content;
    if (!content) throw new Error("No response from Groq");

    return JSON.parse(content) as AIAnalysis;
  } catch (error) {
    console.error("Groq Analysis Error:", error);
    throw error;
  }
};

export const suggestImprovements = async (section: string, content: any): Promise<string[]> => {
  const prompt = `
    Suggest 3-5 professional improvements for the following resume section: ${section}.
    Content: ${JSON.stringify(content, null, 2)}
    
    Respond ONLY with a JSON array of strings.
  `;

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You are a professional resume writer. Provide concise, impactful suggestions using strong action verbs.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
    });

    const responseContent = chatCompletion.choices[0]?.message?.content;
    if (!responseContent) throw new Error("No response from Groq");

    const parsed = JSON.parse(responseContent);
    // Handle potential object wrapper if model doesn't return raw array
    if (Array.isArray(parsed)) return parsed;
    if (parsed.suggestions && Array.isArray(parsed.suggestions)) return parsed.suggestions;
    return [];
  } catch (error) {
    console.error("Groq Suggestion Error:", error);
    throw error;
  }
};

export const parseResumeWithAI = async (rawText: string): Promise<ResumeData> => {
  const prompt = `
    Extract the following information from the raw resume text and format it into the specified JSON structure.
    If a field is missing, use an empty string or empty array as appropriate.
    
    Raw Text:
    ${rawText}
    
    JSON Structure:
    {
      "name": "string",
      "title": "string",
      "phone": "string",
      "email": "string",
      "address": "string",
      "linkedin": "string",
      "github": "string",
      "about": "string",
      "education": [
        { "degree": "string", "institution": "string", "year": "string", "grade": "string" }
      ],
      "experience": [
        { "title": "string", "company": "string", "duration": "string", "bullets": "string (newline separated)" }
      ],
      "technical_skills": "string (comma separated)",
      "soft_skills": "string (comma separated)",
      "languages": "string (comma separated)",
      "projects": [
        { "name": "string", "tech": "string", "description": "string" }
      ],
      "certifications": [
        { "name": "string", "issuer": "string", "description": "string" }
      ],
      "activities": "string (newline separated)"
    }
  `;

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "You are a highly accurate data extraction assistant. Extract resume data precisely into the requested JSON format.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
    });

    const content = chatCompletion.choices[0]?.message?.content;
    if (!content) throw new Error("No response from Groq");

    return JSON.parse(content) as ResumeData;
  } catch (error) {
    console.error("Groq Parsing Error:", error);
    throw error;
  }
};
