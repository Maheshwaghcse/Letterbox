import dns from "dns";

export interface EmailVerificationResult {
  domain: string;
  inferredEmail: string;
  candidateEmails: string[];
  mxVerified: boolean;
  mxRecords: string[];
  verificationStatus: "verified_mx" | "pattern_only" | "unverified";
  notes: string;
}

export function generateCandidateEmails(
  founderName: string,
  domain: string
): string[] {
  const parts = founderName
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const first = parts[0] || "founder";
  const last = parts.length > 1 ? parts[parts.length - 1] : "";
  const firstInitial = first[0] || "f";

  const candidates = [`${first}@${domain}`];
  if (last) {
    candidates.push(`${first}.${last}@${domain}`);
    candidates.push(`${firstInitial}${last}@${domain}`);
    candidates.push(`${first}${last[0]}@${domain}`);
  }
  return Array.from(new Set(candidates));
}

export async function verifyDomainMx(
  domain: string,
  inferredEmail: string,
  candidateEmails: string[]
): Promise<EmailVerificationResult> {
  try {
    const mxPromise = dns.promises.resolveMx(domain);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("DNS MX lookup timeout")), 3500)
    );

    const records = await Promise.race([mxPromise, timeoutPromise]);
    const sorted = records
      .sort((a, b) => a.priority - b.priority)
      .map((r) => `${r.exchange} (prio ${r.priority})`);

    const hasMx = sorted.length > 0;
    return {
      domain,
      inferredEmail,
      candidateEmails,
      mxVerified: hasMx,
      mxRecords: sorted,
      verificationStatus: hasMx ? "verified_mx" : "unverified",
      notes: hasMx
        ? `Live DNS MX verified (${sorted[0]}). Pattern ${inferredEmail} ready for SMTP handshake.`
        : `No MX records found for ${domain}.`,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "DNS lookup failed";
    return {
      domain,
      inferredEmail,
      candidateEmails,
      mxVerified: false,
      mxRecords: [],
      verificationStatus: "pattern_only",
      notes: `DNS MX check unavailable (${message}); falling back to pattern inference (${inferredEmail}).`,
    };
  }
}
