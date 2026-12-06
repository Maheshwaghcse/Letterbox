import { IStartupFounder } from "../models/StartupFounder";
import { IUserProfile } from "../models/UserProfile";

export interface RankedFounderResult {
  founder: IStartupFounder;
  matchScore: number;
  commonalities: string[];
  matchReasons: string[];
}

function intersectNormalized(a: string[], b: string[]): string[] {
  const bMap = new Map<string, string>();
  for (const item of b) {
    bMap.set(item.toLowerCase().trim(), item);
  }
  const matches: string[] = [];
  for (const item of a) {
    const key = item.toLowerCase().trim();
    if (bMap.has(key)) {
      matches.push(bMap.get(key)!);
    } else {
      for (const [bKey, bVal] of bMap.entries()) {
        if (key.length >= 3 && (bKey.includes(key) || key.includes(bKey))) {
          matches.push(bVal);
          break;
        }
      }
    }
  }
  return Array.from(new Set(matches));
}

export function scoreFounderMatch(
  profile: Pick<
    IUserProfile,
    "education" | "pastCompanies" | "skills" | "interests" | "preferredCities" | "targetRoles"
  >,
  founder: IStartupFounder
): RankedFounderResult {
  let score = 18; // Base relevance for curated Indian startup pool
  const commonalities: string[] = [];
  const matchReasons: string[] = [];

  const sharedEdu = intersectNormalized(profile.education, founder.education);
  if (sharedEdu.length > 0) {
    score += Math.min(24, sharedEdu.length * 16);
    commonalities.push(...sharedEdu.map((e) => `Alma mater: ${e}`));
    matchReasons.push(`Shared educational background at ${sharedEdu.join(", ")}`);
  }

  const sharedCompanies = intersectNormalized(
    profile.pastCompanies,
    founder.pastCompanies
  );
  if (sharedCompanies.length > 0) {
    score += Math.min(22, sharedCompanies.length * 15);
    commonalities.push(...sharedCompanies.map((c) => `Ex-${c}`));
    matchReasons.push(`Both have experience at ${sharedCompanies.join(", ")}`);
  }

  const sharedSkills = intersectNormalized(profile.skills, founder.skills);
  if (sharedSkills.length > 0) {
    score += Math.min(24, sharedSkills.length * 7);
    commonalities.push(...sharedSkills.slice(0, 4).map((s) => `Skill: ${s}`));
    matchReasons.push(
      `Strong stack overlap in ${sharedSkills.slice(0, 3).join(", ")}`
    );
  }

  const sharedInterests = intersectNormalized(
    profile.interests,
    [...founder.interests, founder.sector]
  );
  if (sharedInterests.length > 0) {
    score += Math.min(18, sharedInterests.length * 8);
    commonalities.push(...sharedInterests.slice(0, 3).map((i) => `Focus: ${i}`));
    matchReasons.push(
      `Aligned focus on ${sharedInterests.slice(0, 2).join(" & ")}`
    );
  }

  if (
    profile.preferredCities.some(
      (c) => c.toLowerCase() === founder.city.toLowerCase()
    )
  ) {
    score += 8;
    commonalities.push(`City: ${founder.city}`);
    matchReasons.push(`Based in your preferred hub (${founder.city})`);
  }

  // Bonus for early/high-velocity stages if user targets Founding Engineer
  const wantsFounding = profile.targetRoles.some((r) =>
    r.toLowerCase().includes("founding")
  );
  if (
    wantsFounding &&
    ["Seed", "Series A", "Series B"].some((s) => founder.stage.includes(s))
  ) {
    score += 6;
    matchReasons.push(`${founder.stage} stage fits a Founding/Early-Engineer role`);
  }

  if (matchReasons.length === 0) {
    matchReasons.push(
      `${founder.company} is building in ${founder.sector} (${founder.city})`
    );
  }

  const clampedScore = Math.max(15, Math.min(99, Math.round(score)));

  return {
    founder,
    matchScore: clampedScore,
    commonalities: Array.from(new Set(commonalities)).slice(0, 6),
    matchReasons: matchReasons.slice(0, 4),
  };
}

export function rankFounders(
  profile: Pick<
    IUserProfile,
    "education" | "pastCompanies" | "skills" | "interests" | "preferredCities" | "targetRoles"
  >,
  founders: IStartupFounder[]
): RankedFounderResult[] {
  return founders
    .map((f) => scoreFounderMatch(profile, f))
    .sort((a, b) => b.matchScore - a.matchScore);
}
