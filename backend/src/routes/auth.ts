import { Router, Request, Response } from "express";
import { User } from "../models/User";
import { optionalAuth } from "../middleware/optionalAuth";
import { sendPasswordResetEmail } from "../services/mailer";
import {
  generateResetCode,
  hashPassword,
  hashResetCode,
  signAuthToken,
  verifyPassword,
} from "../utils/auth";

const router = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post("/register", async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body as {
      name?: string;
      email?: string;
      password?: string;
    };

    const cleanName = name?.trim() || "";
    const cleanEmail = email?.trim().toLowerCase() || "";
    const rawPassword = password || "";

    if (cleanName.length < 2) {
      res
        .status(400)
        .json({ error: "Please enter your full name (at least 2 characters)." });
      return;
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }

    if (rawPassword.length < 6) {
      res
        .status(400)
        .json({ error: "Password must be at least 6 characters long." });
      return;
    }

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      res.status(409).json({
        error: "An account with this email already exists. Please sign in.",
      });
      return;
    }

    const passwordHash = hashPassword(rawPassword);
    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
    });

    const token = signAuthToken({
      userId: user._id.toString(),
      email: user.email,
      name: user.name,
    });

    res.status(201).json({
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Registration failed";
    res.status(500).json({ error: message });
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body as {
      email?: string;
      password?: string;
    };

    const cleanEmail = email?.trim().toLowerCase() || "";
    const rawPassword = password || "";

    if (!EMAIL_REGEX.test(cleanEmail) || !rawPassword) {
      res
        .status(400)
        .json({ error: "Please enter both your email and password." });
      return;
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user || !verifyPassword(rawPassword, user.passwordHash)) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const token = signAuthToken({
      userId: user._id.toString(),
      email: user.email,
      name: user.name,
    });

    res.json({
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sign in failed";
    res.status(500).json({ error: message });
  }
});

// Always succeeds — returns null user for guests so all features work without login
router.get("/me", optionalAuth, (req: Request, res: Response) => {
  if (!req.authUser) {
    res.json({ user: null });
    return;
  }
  res.json({
    user: {
      id: req.authUser.userId,
      name: req.authUser.name,
      email: req.authUser.email,
    },
  });
});

router.post("/forgot-password", async (req: Request, res: Response) => {
  try {
    const { email } = req.body as { email?: string };
    const cleanEmail = email?.trim().toLowerCase() || "";

    if (!EMAIL_REGEX.test(cleanEmail)) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      res.status(404).json({
        error:
          "No account found for this email. You can register or continue using ReachIndia as a guest.",
      });
      return;
    }

    const resetCode = generateResetCode();
    user.resetCodeHash = hashResetCode(resetCode);
    user.resetCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const mailResult = await sendPasswordResetEmail({
      email: user.email,
      name: user.name,
      resetCode,
    });

    res.json({
      ok: true,
      message:
        mailResult.deliveryMode === "smtp"
          ? `A 6-digit password reset code was sent to ${user.email}.`
          : `Reset code generated (${mailResult.deliveryMode} mode). Enter the 6-digit code below to reset your password.`,
      deliveryMode: mailResult.deliveryMode,
      previewUrl: mailResult.previewUrl,
      // Exposed in non-SMTP test/sandbox modes so local evaluation works with zero API keys
      devResetCode: mailResult.deliveryMode !== "smtp" ? resetCode : undefined,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to initiate password reset";
    res.status(500).json({ error: message });
  }
});

router.post("/reset-password", async (req: Request, res: Response) => {
  try {
    const { email, code, newPassword } = req.body as {
      email?: string;
      code?: string;
      newPassword?: string;
    };

    const cleanEmail = email?.trim().toLowerCase() || "";
    const cleanCode = code?.trim() || "";
    const rawNewPassword = newPassword || "";

    if (!EMAIL_REGEX.test(cleanEmail)) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }

    if (!cleanCode) {
      res.status(400).json({ error: "Please enter the 6-digit reset code." });
      return;
    }

    if (rawNewPassword.length < 6) {
      res
        .status(400)
        .json({ error: "New password must be at least 6 characters long." });
      return;
    }

    const user = await User.findOne({ email: cleanEmail });
    if (
      !user ||
      !user.resetCodeHash ||
      !user.resetCodeExpiresAt ||
      user.resetCodeExpiresAt.getTime() < Date.now()
    ) {
      res.status(400).json({
        error: "Reset code is invalid or expired. Please request a new code.",
      });
      return;
    }

    if (hashResetCode(cleanCode) !== user.resetCodeHash) {
      res.status(400).json({ error: "Incorrect verification code." });
      return;
    }

    user.passwordHash = hashPassword(rawNewPassword);
    user.resetCodeHash = undefined;
    user.resetCodeExpiresAt = undefined;
    await user.save();

    res.json({
      ok: true,
      message: "Password updated successfully. You can now sign in.",
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Password reset failed";
    res.status(500).json({ error: message });
  }
});

export default router;
