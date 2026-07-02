import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: Number(process.env.SMTP_PORT ?? 587) === 465,
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
});

export async function sendMail(to: string, subject: string, html: string) {
  if (!process.env.SMTP_HOST) {
    console.warn(`[mailer] SMTP not configured — would have emailed ${to}: ${subject}`);
    return;
  }
  await transporter.sendMail({
    from: process.env.MAIL_FROM ?? "Store <no-reply@example.com>",
    to,
    subject,
    html
  });
}

// Build the delivery email body from fulfilled items.
export function deliveryEmailHtml(orderNumber: string, orderUrl: string, items: {
  title: string;
  type: string;
  value?: string;      // key/token, shown only if safe to email
  link?: string;       // access/download link
}[]) {
  const rows = items
    .map((it) => {
      const detail = it.value
        ? `<code style="background:#f1f3f9;padding:4px 8px;border-radius:6px">${it.value}</code>`
        : it.link
        ? `<a href="${it.link}">Access your item</a>`
        : "Available in your account";
      return `<tr><td style="padding:8px 0">${it.title}<br><small>${it.type}</small></td>
              <td style="padding:8px 0;text-align:right">${detail}</td></tr>`;
    })
    .join("");

  return `
  <div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto">
    <h2>Your order ${orderNumber} is ready ⚡</h2>
    <p>Thanks for your purchase. Your digital items are below and in your account.</p>
    <table style="width:100%;border-collapse:collapse">${rows}</table>
    <p style="margin-top:24px">
      <a href="${orderUrl}" style="background:#5B8CFF;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none">
        View order &amp; downloads
      </a>
    </p>
    <p style="color:#888;font-size:12px">Keep this email safe. Some items can only be revealed once.</p>
  </div>`;
}
