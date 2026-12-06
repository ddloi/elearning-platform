import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { requireActor, errorResponse, readJsonObject } from '@/lib/server/auth';
import { AccessError, requireRole, sendEmailSchema } from '@/lib/security';

export async function POST(request: Request) {
  try {
    requireRole(await requireActor(request), ['admin']);
    const parsed = sendEmailSchema.safeParse(await readJsonObject(request));
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Missing or invalid required fields (to, subject, html)' },
        { status: 400 }
      );
    }
    const { to, subject, html } = parsed.data;
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) throw new AccessError('Email thông báo chưa được cấu hình.', 503);

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465, // true for 465, false for other ports
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"E-Learning Platform" <noreply@elearning.com>',
      to,
      subject,
      html,
    });

    return NextResponse.json({ success: true, messageId: info.messageId }, { status: 200 });
  } catch (error: unknown) {
    return errorResponse(error);
  }
}
