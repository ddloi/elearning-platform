import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { requireActor, errorResponse } from '@/lib/server/auth';
import { AccessError, requireRole } from '@/lib/security';

export async function POST(request: Request) {
  try {
    requireRole(await requireActor(request), ['admin']);
    const { to, subject, html } = await request.json();

    if (typeof to !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) || typeof subject !== 'string' || subject.length > 200 || typeof html !== 'string' || html.length > 20000) {
      return NextResponse.json(
        { error: 'Missing required fields (to, subject, html)' },
        { status: 400 }
      );
    }
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) throw new AccessError('Email thông báo chưa được cấu hình.', 503);

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465, // true for 465, false for other ports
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
