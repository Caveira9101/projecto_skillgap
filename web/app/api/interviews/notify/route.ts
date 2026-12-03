import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      to,
      candidateName,
      companyName,
      jobTitle,
      scheduledAt,
      interviewer,
      mode,
      location,
      platform,
      meetingUrl,
    } = body || {};

    if (!to) {
      return NextResponse.json(
        { ok: false, error: 'Missing candidate email address.' },
        { status: 400 }
      );
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    const fromAddress = process.env.EMAIL_FROM || 'SkillGap <noreply@skillgap.ink>';

    if (!resendApiKey) {
      return NextResponse.json(
        { ok: false, error: 'RESEND_API_KEY is not configured in environment variables.' },
        { status: 500 }
      );
    }

    const modeText = mode === 'presencial' ? 'In-Person / Presencial' : 'Online';
    const detailsLine =
      mode === 'presencial'
        ? `<p><strong>Location / Local:</strong> ${location || '-'}</p>`
        : `<p><strong>Platform / Plataforma:</strong> ${platform || '-'}</p>
           <p><strong>Meeting Link / Link:</strong> <a href="${meetingUrl || '#'}">${meetingUrl || '-'}</a></p>`;

    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #111;">
        <h2>SkillGap — Interview Scheduled / Entrevista Agendada</h2>
        <p>Hello <strong>${candidateName || 'Candidate'}</strong>,</p>
        <p>An interview has been scheduled for you on <strong>SkillGap</strong>:</p>
        <p><strong>Company / Empresa:</strong> ${companyName || 'SkillGap Partner Company'}</p>
        <p><strong>Role / Cargo:</strong> ${jobTitle || '-'}</p>
        <p><strong>Date &amp; Time / Data e Hora:</strong> ${scheduledAt || '-'}</p>
        <p><strong>Interviewer / Entrevistador:</strong> ${interviewer || 'HR Team'}</p>
        <p><strong>Mode / Modalidade:</strong> ${modeText}</p>
        ${detailsLine}
      </div>
    `;

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [to],
        subject: `SkillGap — Interview Scheduled (${jobTitle || 'Role'})`,
        html,
      }),
    });

    if (!resendRes.ok) {
      const errText = await resendRes.text();
      return NextResponse.json(
        { ok: false, error: `Resend error: ${errText}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Unexpected error sending email.' },
      { status: 500 }
    );
  }
}