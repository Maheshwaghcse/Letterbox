import { IStartupFounder } from "../models/StartupFounder";
import { IUserProfile } from "../models/UserProfile";

export type EmailTone = "concise" | "warm" | "technical";

export interface GeneratedEmail {
  subject: string;
  body: string;
}

export function generatePersonalizedEmail(
  profile: Pick<
    IUserProfile,
    "name" | "education" | "pastCompanies" | "skills" | "interests" | "targetRoles"
  >,
  founder: IStartupFounder,
  commonalities: string[],
  tone: EmailTone = "concise"
): GeneratedEmail {
  const firstName = founder.founderName.split(" ")[0];
  const userRole = profile.targetRoles[0] || "Founding Engineer";
  const topSkills = profile.skills.slice(0, 3).join(", ") || "TypeScript & full-stack systems";

  // Build truthful commonality hook
  const sharedEdu = profile.education.find((e) =>
    founder.education.some((fe) => fe.toLowerCase().includes(e.toLowerCase()))
  );
  const sharedCompany = profile.pastCompanies.find((c) =>
    founder.pastCompanies.some((fc) => fc.toLowerCase().includes(c.toLowerCase()))
  );
  const sharedSkill = profile.skills.find((s) =>
    founder.skills.some((fs) => fs.toLowerCase() === s.toLowerCase())
  );
  const sharedInterest = profile.interests.find((i) =>
    [...founder.interests, founder.sector].some((fi) =>
      fi.toLowerCase().includes(i.toLowerCase())
    )
  );

  let hook = `I've been following ${founder.company}'s work in ${founder.sector}`;
  if (sharedEdu && sharedCompany) {
    hook = `Fellow ${sharedEdu} alum & ex-${sharedCompany} builder here — I've been following ${founder.company} closely`;
  } else if (sharedEdu) {
    hook = `Fellow ${sharedEdu} alum here — really admire what you're building at ${founder.company}`;
  } else if (sharedCompany) {
    hook = `Fellow ex-${sharedCompany} builder here — been tracking ${founder.company}'s momentum`;
  } else if (sharedInterest) {
    hook = `I've been building around ${sharedInterest} and following ${founder.company}'s work closely`;
  }

  const newsLine = founder.recentNews
    ? `Congrats on ${founder.recentNews.charAt(0).toLowerCase()}${founder.recentNews.slice(1)}`
    : `Your focus on ${founder.companyOneLiner.toLowerCase()} really stood out.`;

  if (tone === "technical") {
    return {
      subject: `${userRole} (${topSkills}) — ${founder.company}`,
      body: `Hi ${firstName},

${hook}. ${newsLine}

I'm a ${userRole} working primarily with ${topSkills}${sharedSkill ? ` (noticed your team also leans into ${sharedSkill})` : ""}. I love shipping zero-to-one products in lean teams and would love to contribute to ${founder.company}'s engineering roadmap.

Open to a quick 10-minute chat this week, or happy to share a 2-minute walkthrough of what I've shipped recently.

Best,
${profile.name}`,
    };
  }

  if (tone === "warm") {
    return {
      subject: `Quick note from a ${sharedEdu || sharedCompany || founder.sector} builder`,
      body: `Hi ${firstName},

${hook}. ${newsLine}

I'm currently exploring ${userRole} roles at high-velocity Indian startups, and ${founder.company} is at the top of my list${commonalities.length ? ` given our overlap in ${commonalities.slice(0, 2).join(" & ").replace(/Alma mater: |Skill: |Focus: |City: /g, "")}` : ""}. My background spans ${topSkills}.

If you're open to it, I'd love to grab 10 minutes or send over a short note on how I could help ${founder.company} right now.

Warmly,
${profile.name}`,
    };
  }

  // Default: concise
  return {
    subject: `${sharedEdu ? `${sharedEdu} alum` : userRole} <> ${founder.company}`,
    body: `Hi ${firstName},

${hook}. ${newsLine}

I build with ${topSkills} and am looking to join an early/high-growth team as a ${userRole}. Would love to share a quick 2-line pitch on how I can help ${founder.company} ship faster.

Worth a brief 10-min chat this week?

Best,
${profile.name}`,
  };
}
