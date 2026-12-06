import { Router, Request, Response } from "express";
import multer from "multer";
import { UserProfile } from "../models/UserProfile";
import { StartupFounder } from "../models/StartupFounder";
import { Outreach, OutreachStatus } from "../models/Outreach";
import { extractTextFromBuffer, parseProfileText } from "../services/cvParser";
import { rankFounders, scoreFounderMatch } from "../services/matchingEngine";
import {
  generateCandidateEmails,
  verifyDomainMx,
} from "../services/emailVerifier";
import {
  EmailTone,
  generatePersonalizedEmail,
} from "../services/emailPersonalizer";
import { sendSafeTestEmail } from "../services/mailer";
import { emitSocketEvent } from "../sockets/socketHandler";
import { optionalAuth } from "../middleware/optionalAuth";

const router = Router();
router.use(optionalAuth);

async function findActiveProfile(
  userId?: string,
  explicitProfileId?: string
) {
  if (explicitProfileId) {
    return UserProfile.findById(explicitProfileId);
  }
  if (userId) {
    const ownProfile = await UserProfile.findOne({ userId }).sort({
      createdAt: -1,
    });
    if (ownProfile) return ownProfile;
  }
  return UserProfile.findOne({
    $or: [{ userId: null }, { userId: { $exists: false } }],
  }).sort({ createdAt: -1 });
}
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.get("/health", async (_req: Request, res: Response) => {
  const founderCount = await StartupFounder.countDocuments();
  const profileCount = await UserProfile.countDocuments();
  const outreachCount = await Outreach.countDocuments();
  res.json({
    ok: true,
    founderCount,
    profileCount,
    outreachCount,
    timestamp: new Date().toISOString(),
  });
});

// 1. Add / Parse Background (CV upload or manual form)
router.post(
  "/profile/parse-cv",
  upload.single("cv"),
  async (req: Request, res: Response) => {
    try {
      emitSocketEvent("cv:parsing", {
        stage: "extracting",
        message: "Reading background & extracting structured facts...",
      });

      let rawText = typeof req.body.rawText === "string" ? req.body.rawText : "";
      let sourceType: "cv_upload" | "manual" = "manual";
      let fileName: string | undefined;

      if (req.file) {
        sourceType = "cv_upload";
        fileName = req.file.originalname;
        const extracted = await extractTextFromBuffer(
          req.file.buffer,
          req.file.mimetype,
          req.file.originalname
        );
        rawText = `${extracted}\n${rawText}`.trim();
      }

      const parseList = (val: unknown): string[] | undefined => {
        if (Array.isArray(val)) return val.map(String).filter(Boolean);
        if (typeof val === "string" && val.trim()) {
          try {
            const parsed = JSON.parse(val);
            if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
          } catch {
            return val
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
          }
        }
        return undefined;
      };

      const extractedData = parseProfileText(rawText, {
        name: req.body.name,
        email: req.body.email,
        headline: req.body.headline,
        education: parseList(req.body.education),
        pastCompanies: parseList(req.body.pastCompanies),
        skills: parseList(req.body.skills),
        interests: parseList(req.body.interests),
        targetRoles: parseList(req.body.targetRoles),
        preferredCities: parseList(req.body.preferredCities),
      });

      const profile = await UserProfile.create({
        ...extractedData,
        userId: req.authUser?.userId || null,
        sourceType,
        fileName,
      });

      emitSocketEvent("cv:parsed", {
        profileId: profile._id,
        name: profile.name,
        skillsCount: profile.skills.length,
        educationCount: profile.education.length,
      });

      res.status(201).json({ profile });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to parse profile";
      res.status(400).json({ error: message });
    }
  }
);

router.get("/profile/latest", async (req: Request, res: Response) => {
  const profile = await findActiveProfile(req.authUser?.userId);
  res.json({ profile });
});

router.patch("/profile/:id", async (req: Request, res: Response) => {
  try {
    const profile = await UserProfile.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!profile) {
      res.status(404).json({ error: "Profile not found" });
      return;
    }
    res.json({ profile });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update profile";
    res.status(400).json({ error: message });
  }
});

// 2. Find the Right People (Ranked Indian Startup Founders)
router.get("/founders", async (req: Request, res: Response) => {
  try {
    const { sector, city, search, profileId } = req.query;
    const filter: Record<string, unknown> = {};

    if (typeof sector === "string" && sector && sector !== "All") {
      filter.sector = { $regex: sector, $options: "i" };
    }
    if (typeof city === "string" && city && city !== "All") {
      filter.city = { $regex: city, $options: "i" };
    }
    if (typeof search === "string" && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { founderName: { $regex: q, $options: "i" } },
        { company: { $regex: q, $options: "i" } },
        { sector: { $regex: q, $options: "i" } },
        { skills: { $regex: q, $options: "i" } },
      ];
    }

    const founders = await StartupFounder.find(filter);

    const profile = await findActiveProfile(
      req.authUser?.userId,
      typeof profileId === "string" && profileId ? profileId : undefined
    );

    if (profile) {
      const ranked = rankFounders(profile, founders).map((item) => ({
        ...item.founder.toObject(),
        matchScore: item.matchScore,
        commonalities: item.commonalities,
        matchReasons: item.matchReasons,
      }));
      res.json({ founders: ranked, profileId: profile._id });
      return;
    }

    res.json({
      founders: founders.map((f) => ({
        ...f.toObject(),
        matchScore: 50,
        commonalities: [],
        matchReasons: [`Building ${f.company} in ${f.sector} (${f.city})`],
      })),
      profileId: null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load founders";
    res.status(500).json({ error: message });
  }
});

router.post("/match/rank", async (req: Request, res: Response) => {
  try {
    const { profileId } = req.body;
    const profile = await findActiveProfile(
      req.authUser?.userId,
      typeof profileId === "string" ? profileId : undefined
    );

    if (!profile) {
      res.status(404).json({ error: "No user profile found. Add your background first." });
      return;
    }

    const founders = await StartupFounder.find();
    emitSocketEvent("matching:progress", {
      total: founders.length,
      processed: 0,
      message: `Scoring ${founders.length} Indian startup founders against ${profile.name}'s background...`,
    });

    const ranked = rankFounders(profile, founders);

    emitSocketEvent("matching:complete", {
      total: ranked.length,
      topMatch: ranked[0]
        ? {
            founderName: ranked[0].founder.founderName,
            company: ranked[0].founder.company,
            score: ranked[0].matchScore,
          }
        : null,
    });

    res.json({
      profile,
      results: ranked.map((r) => ({
        ...r.founder.toObject(),
        matchScore: r.matchScore,
        commonalities: r.commonalities,
        matchReasons: r.matchReasons,
      })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Matching failed";
    res.status(500).json({ error: message });
  }
});

// 3. Profile View + Email Verification
router.get("/founders/:id", async (req: Request, res: Response) => {
  try {
    const founder = await StartupFounder.findById(req.params.id);
    if (!founder) {
      res.status(404).json({ error: "Founder not found" });
      return;
    }

    const profile = await findActiveProfile(req.authUser?.userId);
    const match = profile ? scoreFounderMatch(profile, founder) : null;

    res.json({
      founder: {
        ...founder.toObject(),
        matchScore: match?.matchScore ?? 50,
        commonalities: match?.commonalities ?? [],
        matchReasons: match?.matchReasons ?? [],
      },
      profile,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load founder";
    res.status(400).json({ error: message });
  }
});

router.post("/founders/:id/verify-email", async (req: Request, res: Response) => {
  try {
    const founder = await StartupFounder.findById(req.params.id);
    if (!founder) {
      res.status(404).json({ error: "Founder not found" });
      return;
    }

    emitSocketEvent("email:verifying", {
      founderId: founder._id,
      domain: founder.domain,
    });

    const candidates = founder.candidateEmails.length
      ? founder.candidateEmails
      : generateCandidateEmails(founder.founderName, founder.domain);

    const result = await verifyDomainMx(
      founder.domain,
      founder.inferredEmail,
      candidates
    );

    founder.mxVerified = result.mxVerified;
    founder.mxRecords = result.mxRecords;
    founder.verificationStatus = result.verificationStatus;
    founder.candidateEmails = result.candidateEmails;
    await founder.save();

    emitSocketEvent("email:verified", {
      founderId: founder._id,
      verificationStatus: result.verificationStatus,
      mxVerified: result.mxVerified,
    });

    res.json({ verification: result, founder });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Verification failed";
    res.status(500).json({ error: message });
  }
});

// 4. Review & Personalize Email + Safe Test Send
router.post("/outreach/draft", async (req: Request, res: Response) => {
  try {
    const { founderId, profileId, tone = "concise", regenerate = false } = req.body as {
      founderId: string;
      profileId?: string;
      tone?: EmailTone;
      regenerate?: boolean;
    };

    const founder = await StartupFounder.findById(founderId);
    if (!founder) {
      res.status(404).json({ error: "Founder not found" });
      return;
    }

    const profile = await findActiveProfile(
      req.authUser?.userId,
      profileId
    );

    if (!profile) {
      res.status(404).json({ error: "User profile not found. Please add your background first." });
      return;
    }

    if (!regenerate) {
      const existing = await Outreach.findOne({
        founderId: founder._id,
        profileId: profile._id,
      }).populate("founderId");
      if (existing) {
        res.json({ outreach: existing });
        return;
      }
    }

    const match = scoreFounderMatch(profile, founder);
    const email = generatePersonalizedEmail(
      profile,
      founder,
      match.commonalities,
      tone
    );

    const outreach = await Outreach.findOneAndUpdate(
      { founderId: founder._id, profileId: profile._id },
      {
        $set: {
          userId: req.authUser?.userId || null,
          matchScore: match.matchScore,
          matchReasons: match.matchReasons,
          commonalities: match.commonalities,
          subject: email.subject,
          body: email.body,
          tone,
        },
        $setOnInsert: {
          status: "draft",
          events: [
            {
              type: "draft_created",
              note: `Personalised draft generated (${tone} tone)`,
              timestamp: new Date(),
            },
          ],
        },
      },
      { upsert: true, new: true }
    ).populate("founderId");

    emitSocketEvent("outreach:status", {
      outreachId: outreach._id,
      status: outreach.status,
      founderName: founder.founderName,
      company: founder.company,
    });

    res.status(201).json({ outreach });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to draft email";
    res.status(400).json({ error: message });
  }
});

// 5. Track Outreach
router.get("/outreach", async (req: Request, res: Response) => {
  try {
    const filter = req.authUser?.userId
      ? { userId: req.authUser.userId }
      : { $or: [{ userId: null }, { userId: { $exists: false } }] };
    const items = await Outreach.find(filter)
      .populate("founderId")
      .populate("profileId")
      .sort({ updatedAt: -1 });
    res.json({ outreach: items });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load outreach";
    res.status(500).json({ error: message });
  }
});

router.patch("/outreach/:id", async (req: Request, res: Response) => {
  try {
    const { subject, body, status } = req.body as {
      subject?: string;
      body?: string;
      status?: OutreachStatus;
    };

    const outreach = await Outreach.findById(req.params.id).populate("founderId");
    if (!outreach) {
      res.status(404).json({ error: "Outreach record not found" });
      return;
    }

    if (typeof subject === "string") outreach.subject = subject;
    if (typeof body === "string") outreach.body = body;
    if (status && status !== outreach.status) {
      outreach.status = status;
      outreach.events.push({
        type: `status_${status}`,
        note: `Status updated to ${status.replace("_", " ")}`,
        timestamp: new Date(),
      });
    }

    await outreach.save();

    emitSocketEvent("outreach:status", {
      outreachId: outreach._id,
      status: outreach.status,
    });

    res.json({ outreach });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update outreach";
    res.status(400).json({ error: message });
  }
});

router.post("/outreach/:id/send-test", async (req: Request, res: Response) => {
  try {
    const { testRecipientEmail, subject, body } = req.body as {
      testRecipientEmail?: string;
      subject?: string;
      body?: string;
    };

    const outreach = await Outreach.findById(req.params.id).populate("founderId");
    if (!outreach) {
      res.status(404).json({ error: "Outreach record not found" });
      return;
    }

    const profile = await UserProfile.findById(outreach.profileId);
    const recipient = testRecipientEmail?.trim() || profile?.email?.trim();
    if (!recipient) {
      res.status(400).json({
        error: "Please enter your own email address for the safe test send.",
      });
      return;
    }

    if (typeof subject === "string") outreach.subject = subject;
    if (typeof body === "string") outreach.body = body;

    const founder = outreach.founderId as unknown as {
      founderName: string;
      inferredEmail: string;
      company: string;
    };

    const sendResult = await sendSafeTestEmail({
      toSelfEmail: recipient,
      subject: outreach.subject,
      body: outreach.body,
      intendedFounderName: founder.founderName,
      intendedFounderEmail: founder.inferredEmail,
      intendedCompany: founder.company,
    });

    outreach.status = "sent";
    outreach.testRecipientEmail = recipient;
    outreach.previewUrl = sendResult.previewUrl;
    outreach.deliveryMode = sendResult.deliveryMode;
    outreach.sentAt = new Date();
    outreach.events.push({
      type: "test_sent",
      note: sendResult.note,
      timestamp: new Date(),
    });
    await outreach.save();

    emitSocketEvent("outreach:status", {
      outreachId: outreach._id,
      status: outreach.status,
      deliveryMode: sendResult.deliveryMode,
      previewUrl: sendResult.previewUrl,
      founderName: founder.founderName,
      company: founder.company,
    });

    res.json({ outreach, sendResult });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Test send failed";
    res.status(500).json({ error: message });
  }
});

export default router;
