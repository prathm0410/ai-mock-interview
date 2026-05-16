import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import Interview from "../models/Interview.js";
import model from "../utils/gemini.js";

async function extractPdfText(buffer) {
  const pdf = await pdfjsLib.getDocument({
  data: new Uint8Array(buffer),
}).promise;
  let text = "";

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();

    const pageText = content.items.map((item) => item.str).join(" ");
    text += pageText + "\n";
  }

  return text;
}

export const createInterview = async (req, res) => {
  try {
    const { role } = req.body;

    if (!req.file) {
      return res.status(400).json({
        message: "Resume PDF required",
      });
    }

    const resumeText = await extractPdfText(req.file.buffer);

    const prompt = `
You are a technical interviewer.

Candidate target role: ${role}

Candidate resume:
${resumeText}

Generate exactly 10 technical interview questions.

Return ONLY valid JSON.

Format:
[
  {"question":"Question 1"},
  {"question":"Question 2"}
]
`;

    const result = await model.generateContent(prompt);
    const response = await result.response.text();

    const cleaned = response
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const questions = JSON.parse(cleaned);

    const interview = await Interview.create({
      user: req.user._id,
      role,
      resumeText,
      questions,
    });

    res.status(201).json(interview);

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Interview generation failed",
    });
  }
};