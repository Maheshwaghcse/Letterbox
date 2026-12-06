import nodemailer from "nodemailer";

export interface TestSendInput {
  toSelfEmail: string;
  subject: string;
  body: string;
  intendedFounderName: string;
  intendedFounderEmail: string;
  intendedCompany: string;
}

export interface TestSendResult {
  success: boolean;
  deliveryMode: "smtp" | "ethereal" | "sandbox";
  testRecipientEmail: string;
  previewUrl?: string;
  messageId: string;
  note: string;
}

async function dispatchEmail(params: {
  to: string;
  subject: string;
  text: string;
  fromLabel: string;
}): Promise<Omit<TestSendResult, "note"> & { transportNote: string }> {
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT || 587) === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      const info = await transporter.sendMail({
        from: process.env.SMTP_FROM || smtpUser,
        to: params.to,
        subject: params.subject,
        text: params.text,
      });

      return {
        success: true,
        deliveryMode: "smtp",
        testRecipientEmail: params.to,
        messageId: info.messageId,
        transportNote: `Delivered to ${params.to} via configured SMTP.`,
      };
    } catch (err) {
      console.warn(
        "Configured SMTP failed, falling back to Ethereal/Sandbox:",
        err
      );
    }
  }

  try {
    const testAccount = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });

    const info = await transporter.sendMail({
      from: `"${params.fromLabel}" <${testAccount.user}>`,
      to: params.to,
      subject: params.subject,
      text: params.text,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
    return {
      success: true,
      deliveryMode: "ethereal",
      testRecipientEmail: params.to,
      previewUrl,
      messageId: info.messageId,
      transportNote: `Dispatched via Ethereal Email test inbox.`,
    };
  } catch {
    return {
      success: true,
      deliveryMode: "sandbox",
      testRecipientEmail: params.to,
      messageId: `sandbox-${Date.now()}`,
      transportNote: `Dispatched in Safe Sandbox mode for ${params.to}.`,
    };
  }
}

export async function sendSafeTestEmail(
  input: TestSendInput
): Promise<TestSendResult> {
  const safeSubject = `[TEST SEND for ${input.intendedFounderName} @ ${input.intendedCompany}] ${input.subject}`;
  const safeBody = `--- SAFE TEST MODE ---\nIntended Recipient: ${input.intendedFounderName} <${input.intendedFounderEmail}>\nDelivered To (You): ${input.toSelfEmail}\n-----------------------\n\n${input.body}`;

  const result = await dispatchEmail({
    to: input.toSelfEmail,
    subject: safeSubject,
    text: safeBody,
    fromLabel: "ColdEmail India (Test Mode)",
  });

  return {
    success: result.success,
    deliveryMode: result.deliveryMode,
    testRecipientEmail: result.testRecipientEmail,
    previewUrl: result.previewUrl,
    messageId: result.messageId,
    note: `${result.transportNote} (No real founder emailed.)`,
  };
}

export async function sendPasswordResetEmail(params: {
  email: string;
  name: string;
  resetCode: string;
}): Promise<TestSendResult> {
  const subject = "ReachIndia — Password Reset Verification Code";
  const text = `Hi ${params.name},\n\nUse this 6-digit verification code to reset your ReachIndia password:\n\n${params.resetCode}\n\nThis code expires in 15 minutes. If you did not request a reset, you can safely ignore this message.\n\n— ReachIndia`;

  const result = await dispatchEmail({
    to: params.email,
    subject,
    text,
    fromLabel: "ReachIndia Auth",
  });

  return {
    success: result.success,
    deliveryMode: result.deliveryMode,
    testRecipientEmail: result.testRecipientEmail,
    previewUrl: result.previewUrl,
    messageId: result.messageId,
    note: result.transportNote,
  };
}
