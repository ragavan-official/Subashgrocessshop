const maskEmail = (rawEmail) => {
  const clean = String(rawEmail || '').trim().toLowerCase();
  const [local, domain] = clean.split('@');
  if (!local || !domain) return '***';
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(5, Math.max(2, local.length - 3)))}${local.slice(-1)}@${domain}`;
};

const escapeHtml = (str) =>
  String(str || '').replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&#39;';
      default:
        return ch;
    }
  });

/**
 * Sends a 6-digit password-reset OTP via Resend Email API.
 * Requires RESEND_API_KEY in server/.env (and optional EMAIL_FROM / RESEND_FROM).
 */
const sendEmailOtp = async ({ email, name, otp }) => {
  const recipient = String(email || '').trim().toLowerCase();
  if (!recipient || !/^\S+@\S+\.\S+$/.test(recipient)) {
    const err = new Error('Please provide a valid email address.');
    err.statusCode = 400;
    throw err;
  }

  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    if (process.env.NODE_ENV === 'production') {
      const err = new Error('Email OTP service (RESEND_API_KEY) is not configured on the server.');
      err.statusCode = 503;
      throw err;
    }

    console.log(`[DEV EMAIL OTP] To: ${recipient} | Code: ${otp}`);
    return {
      provider: 'dev-fallback',
      sent: false,
      devMode: true,
      devOtp: otp,
      maskedEmail: maskEmail(recipient),
    };
  }

  const from = (
    process.env.EMAIL_FROM ||
    process.env.RESEND_FROM ||
    'Subash Groceries Shop <noreply@ssgroceryshop.com>'
  ).trim();
  const safeName = escapeHtml(name || 'Customer');

  const text = `Hi ${name || 'Customer'},\n\nYour Subash Groceries Shop password reset OTP is: ${otp}\n\nThis code is valid for 10 minutes. Do not share this code with anyone.\n\nIf you did not request a password reset, you can safely ignore this email.`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #f0fdf4; border-radius: 16px; border: 1px solid #bbf7d0;">
      <div style="background: #ffffff; border-radius: 14px; padding: 28px; box-shadow: 0 8px 24px rgba(22,163,74,0.08);">
        <h2 style="margin: 0 0 8px; color: #15803d; font-size: 20px;">Subash Groceries Shop</h2>
        <p style="margin: 0 0 18px; color: #475569; font-size: 14px;">Password Reset Verification Code</p>
        <p style="margin: 0 0 14px; color: #1e293b; font-size: 14px;">Hi <strong>${safeName}</strong>,</p>
        <p style="margin: 0 0 18px; color: #334155; font-size: 14px;">Use the 6-digit OTP below to reset your password:</p>
        <div style="background: #ecfdf5; border: 1px dashed #16a34a; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 18px;">
          <span style="font-family: 'Courier New', monospace; font-size: 30px; font-weight: 800; letter-spacing: 8px; color: #14532d;">${otp}</span>
        </div>
        <p style="margin: 0 0 8px; color: #64748b; font-size: 12px;">This code is valid for <strong>10 minutes</strong>. Do not share it with anyone.</p>
        <p style="margin: 0; color: #94a3b8; font-size: 11px;">If you did not request this, you can safely ignore this email.</p>
      </div>
    </div>
  `;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [recipient],
      subject: `${otp} is your Subash Groceries password reset OTP`,
      text,
      html,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg =
      data?.message || data?.error?.message || `Resend email API failed (${res.status})`;
    const err = new Error(errMsg);
    err.statusCode = res.status >= 400 && res.status < 500 ? res.status : 502;
    throw err;
  }

  return {
    provider: 'resend',
    sent: true,
    devMode: false,
    maskedEmail: maskEmail(recipient),
    emailId: data?.id || null,
  };
};

module.exports = { sendEmailOtp, maskEmail };
