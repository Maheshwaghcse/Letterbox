import pdfParse from "pdf-parse";

export interface ExtractedProfileData {
  name: string;
  email: string;
  headline: string;
  education: string[];
  pastCompanies: string[];
  skills: string[];
  interests: string[];
  targetRoles: string[];
  preferredCities: string[];
  rawSummary: string;
}

const KNOWN_SKILLS = [
  "TypeScript",
  "JavaScript",
  "React",
  "Next.js",
  "Node.js",
  "Express",
  "MongoDB",
  "PostgreSQL",
  "GraphQL",
  "Socket.IO",
  "Python",
  "PyTorch",
  "TensorFlow",
  "Machine Learning",
  "Deep Learning",
  "LLMs",
  "NLP",
  "AI Agents",
  "Generative AI",
  "Go",
  "Rust",
  "Java",
  "C++",
  "Kubernetes",
  "Docker",
  "AWS",
  "GCP",
  "Redis",
  "Tailwind CSS",
  "Product Management",
  "Product Design",
  "UX Design",
  "Growth",
  "SQL",
  "Distributed Systems",
  "System Architecture",
  "API Design",
  "Playwright",
  "Selenium",
  "Full-Stack",
];

const KNOWN_INSTITUTIONS = [
  "IIT Bombay",
  "IIT Delhi",
  "IIT Madras",
  "IIT Kanpur",
  "IIT Kharagpur",
  "IIT Roorkee",
  "IIT Guwahati",
  "IIT Hyderabad",
  "BITS Pilani",
  "NIT Trichy",
  "NIT Surathkal",
  "NIT Warangal",
  "NIT Allahabad",
  "IIIT Hyderabad",
  "IIIT Bangalore",
  "IIM Ahmedabad",
  "IIM Bangalore",
  "IIM Calcutta",
  "IIM Lucknow",
  "DTU",
  "NSUT",
  "VIT",
  "SRM",
  "MIT Manipal",
  "Stanford University",
  "Carnegie Mellon",
  "Delhi University",
  "Mumbai University",
  "RV College of Engineering",
];

const KNOWN_COMPANIES = [
  "Flipkart",
  "Swiggy",
  "Zomato",
  "Razorpay",
  "CRED",
  "Zerodha",
  "Postman",
  "BrowserStack",
  "Freshworks",
  "Zoho",
  "Google",
  "Microsoft",
  "Amazon",
  "Adobe",
  "Yahoo",
  "Goldman Sachs",
  "McKinsey",
  "Bain",
  "Sequoia",
  "Peak XV",
  "PhonePe",
  "Paytm",
  "Ola",
  "Uber",
  "Atlassian",
  "InMobi",
  "ShareChat",
  "Meesho",
  "Groww",
  "BharatPe",
];

const KNOWN_INTERESTS = [
  "AI Agents",
  "Generative AI",
  "Developer Tools",
  "B2B SaaS",
  "Fintech",
  "Consumer AI",
  "Open Source",
  "Product-Led Growth",
  "Voice AI",
  "Distributed Systems",
  "Quick Commerce",
  "ClimateTech",
  "Electric Vehicles",
  "DeepTech",
  "API Economy",
  "Agentic Coding",
  "Security Automation",
  "Design Craft",
];

const KNOWN_CITIES = [
  "Bengaluru",
  "Bangalore",
  "Mumbai",
  "Delhi",
  "Delhi NCR",
  "Gurgaon",
  "Gurugram",
  "Noida",
  "Hyderabad",
  "Chennai",
  "Pune",
];

// Product/service/program names that contain a company name and should NOT be
// misclassified as past employers.
const FALSE_POSITIVE_PRODUCT_PHRASES = [
  /\bgoogle\s+(cloud|analytics|maps|fonts|colab|gemini|scholar|workspace|play|ads|drive|docs|sheets|meet|auth|oauth|signin|sign-in|summer\s+of\s+code|developer|code\s+jam)\b/gi,
  /\bamazon\s+(web\s+services|s3|ec2|rds|lambda|ses|sns|sqs|bedrock|prime)\b/gi,
  /\bmicrosoft\s+(azure|excel|word|powerpoint|office|teams|vscode|visual\s+studio|365)\b/gi,
  /\badobe\s+(photoshop|illustrator|xd|premiere|after\s+effects|acrobat|creative\s+cloud)\b/gi,
];

function stripFalsePositiveProducts(text: string): string {
  let cleaned = text;
  for (const pattern of FALSE_POSITIVE_PRODUCT_PHRASES) {
    cleaned = cleaned.replace(pattern, " ");
  }
  return cleaned;
}

function matchDictionary(text: string, dictionary: string[]): string[] {
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const item of dictionary) {
    const escaped = item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(
      `(^|[^a-z0-9])${escaped.toLowerCase()}([^a-z0-9]|$)`,
      "i"
    );
    if (regex.test(lower)) {
      found.push(item);
    }
  }
  return Array.from(new Set(found));
}

function normalizeCities(cities: string[]): string[] {
  const mapped = cities.map((c) => {
    if (c === "Bangalore") return "Bengaluru";
    if (c === "Delhi" || c === "Gurgaon" || c === "Gurugram" || c === "Noida") {
      return "Delhi NCR";
    }
    return c;
  });
  return Array.from(new Set(mapped));
}

type SectionKey =
  | "header"
  | "education"
  | "experience"
  | "projects"
  | "skills"
  | "interests"
  | "other";

function classifyHeading(line: string): SectionKey | null {
  const clean = line
    .replace(/[:\-–—|_•*]/g, " ")
    .trim()
    .toLowerCase();
  if (!clean || clean.length > 40) return null;

  if (/^(education|academic|academics|qualification|qualifications)$/.test(clean)) {
    return "education";
  }
  if (
    /^(experience|work experience|employment|work history|internships|professional experience)$/.test(
      clean
    )
  ) {
    return "experience";
  }
  if (/^(projects|personal projects|key projects)$/.test(clean)) {
    return "projects";
  }
  if (/^(skills|technical skills|tech stack|core competencies)$/.test(clean)) {
    return "skills";
  }
  if (/^(interests|hobbies|focus areas)$/.test(clean)) {
    return "interests";
  }
  if (
    /^(certifications|certificates|achievements|awards|publications|extracurricular|volunteer|links|profiles)$/.test(
      clean
    )
  ) {
    return "other";
  }
  return null;
}

function splitIntoSections(cleanText: string): Record<SectionKey, string> {
  const sections: Record<SectionKey, string[]> = {
    header: [],
    education: [],
    experience: [],
    projects: [],
    skills: [],
    interests: [],
    other: [],
  };

  let current: SectionKey = "header";
  for (const rawLine of cleanText.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const heading = classifyHeading(line);
    if (heading) {
      current = heading;
      continue;
    }
    sections[current].push(line);
  }

  return {
    header: sections.header.join("\n"),
    education: sections.education.join("\n"),
    experience: sections.experience.join("\n"),
    projects: sections.projects.join("\n"),
    skills: sections.skills.join("\n"),
    interests: sections.interests.join("\n"),
    other: sections.other.join("\n"),
  };
}

const ROLE_KEYWORDS =
  /\b(intern|engineer|developer|architect|lead|manager|founder|co-founder|cofounder|analyst|consultant|designer|associate|fellow|scientist|sde|swe)\b/i;

const DATE_RANGE_REGEX =
  /\b((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{4}|\d{4})\s*[-–—to]+\s*((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{4}|\d{4}|present|current)\b/i;

function cleanCompanyCandidate(raw: string): string {
  return raw
    .replace(DATE_RANGE_REGEX, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/[•|–—]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractCompaniesFromExperience(
  experienceText: string,
  fallbackText: string
): string[] {
  const found: string[] = [];

  if (experienceText.trim()) {
    const sanitizedExp = stripFalsePositiveProducts(experienceText);
    found.push(...matchDictionary(sanitizedExp, KNOWN_COMPANIES));

    for (const line of sanitizedExp.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.length > 100) continue;
      // Skip bullet descriptions
      if (/^[•\-*▪]/.test(trimmed)) continue;

      // Pattern 1: "Role, Company" or "Role at Company" or "Role @ Company"
      const atMatch = trimmed.match(
        /^.+?(?:\s+at\s+|\s*@\s*)([A-Z][A-Za-z0-9.&'\-\s]{1,40})/
      );
      if (atMatch?.[1]) {
        const candidate = cleanCompanyCandidate(atMatch[1]);
        if (candidate && candidate.length >= 2 && !ROLE_KEYWORDS.test(candidate)) {
          found.push(candidate);
          continue;
        }
      }

      // Pattern 2: "Role | Company | Dates" or "Company | Role" or "Role, Company (Details)"
      const parts = trimmed
        .split(/\s*[|,–—]\s*/)
        .map((p) => cleanCompanyCandidate(p))
        .filter((p) => p.length >= 2 && p.length <= 45);

      if (parts.length >= 2) {
        const nonRolePart = parts.find(
          (p) =>
            !ROLE_KEYWORDS.test(p) &&
            !/^(remote|india|bengaluru|bangalore|mumbai|delhi|hyderabad|chennai|pune)$/i.test(
              p
            ) &&
            /[A-Za-z]/.test(p)
        );
        if (nonRolePart) {
          found.push(nonRolePart);
        }
      }
    }
  } else {
    // No explicit Experience heading found — only match known companies after
    // stripping product/tool phrases like "Google Cloud" or "Google Gemini".
    const sanitizedFallback = stripFalsePositiveProducts(fallbackText);
    found.push(...matchDictionary(sanitizedFallback, KNOWN_COMPANIES));
  }

  return Array.from(new Set(found)).slice(0, 8);
}

function extractEducation(educationText: string, fullText: string): string[] {
  const found = matchDictionary(fullText, KNOWN_INSTITUTIONS);

  if (educationText.trim()) {
    for (const line of educationText.split("\n")) {
      const trimmed = line.trim();
      if (
        /(university|institute|college|school|iit|nit|iiit|bits|iim)/i.test(
          trimmed
        )
      ) {
        const cleaned = trimmed
          .replace(DATE_RANGE_REGEX, "")
          .replace(/\(\s*\)/g, "")
          .replace(/\b(b\.?tech|m\.?tech|b\.?e\.?|b\.?sc|m\.?sc|bca|mca|mba|bba|ph\.?d)\b[^,|–—]*/gi, "")
          .replace(/\b(in\s+computer\s+science|cgpa[:\s]*[\d.\/]+)\b/gi, "")
          .replace(/^[,|\-–—\s]+|[,|\-–—\s]+$/g, "")
          .trim();

        const parts = cleaned
          .split(/\s*[|,–—]\s*/)
          .map((p) => p.trim())
          .filter((p) =>
            /(university|institute|college|school|iit|nit|iiit|bits|iim)/i.test(p)
          );

        for (const p of parts) {
          if (p.length >= 3 && p.length <= 70) {
            found.push(p);
          }
        }
      }
    }
  }

  return Array.from(new Set(found)).slice(0, 6);
}

export async function extractTextFromBuffer(
  buffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<string> {
  const lowerName = fileName.toLowerCase();
  if (mimeType === "application/pdf" || lowerName.endsWith(".pdf")) {
    const parsed = await pdfParse(buffer);
    return parsed.text || "";
  }
  return buffer.toString("utf-8");
}

export function parseProfileText(
  rawText: string,
  overrides?: Partial<ExtractedProfileData>
): ExtractedProfileData {
  const cleanText = rawText.replace(/\r/g, "\n").trim();
  const lines = cleanText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const sections = splitIntoSections(cleanText);

  const emailMatch = cleanText.match(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/
  );

  const firstLineName =
    lines[0] && lines[0].length < 60 && !lines[0].includes("@")
      ? lines[0].split(/[|•]/)[0].trim()
      : "";

  const inferredName =
    overrides?.name?.trim() || firstLineName || "Applicant Builder";

  const skills = overrides?.skills?.length
    ? overrides.skills
    : matchDictionary(cleanText, KNOWN_SKILLS);

  const education = overrides?.education?.length
    ? overrides.education
    : extractEducation(sections.education, cleanText);

  const pastCompanies = overrides?.pastCompanies?.length
    ? overrides.pastCompanies
    : extractCompaniesFromExperience(sections.experience, cleanText);

  const interests = overrides?.interests?.length
    ? overrides.interests
    : matchDictionary(cleanText, KNOWN_INTERESTS);

  const preferredCities = overrides?.preferredCities?.length
    ? normalizeCities(overrides.preferredCities)
    : normalizeCities(matchDictionary(cleanText, KNOWN_CITIES));

  const targetRoles = overrides?.targetRoles?.length
    ? overrides.targetRoles
    : ["Founding Engineer", "Full-Stack Engineer", "AI Product Engineer"];

  const headline =
    overrides?.headline?.trim() ||
    `${targetRoles[0]} • ${skills.slice(0, 4).join(", ") || "Full-Stack & AI"}`;

  return {
    name: inferredName,
    email: overrides?.email?.trim() || emailMatch?.[0] || "",
    headline,
    education,
    pastCompanies,
    skills,
    interests,
    targetRoles,
    preferredCities,
    rawSummary: cleanText.slice(0, 1200),
  };
}
