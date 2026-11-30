/**
 * Builds BoP emails in the branded design (matches the welcome email, bop-web/src/lib/welcome-email.ts).
 * Pure (no secrets), so the composer's live preview uses exactly the same code as real sends.
 */

export type CampaignType = "launch" | "news";

export const CAMPAIGN_TYPES: Record<CampaignType, { label: string; description: string }> = {
  launch: {
    label: "Launch announcement",
    description: "Goes to everyone on the waitlist: telling them BoP has launched is what they signed up for.",
  },
  news: {
    label: "News & events (promotional)",
    description: "Only people who opted in to news emails. Korean law: “(광고)” in the subject, no sending 21:00–08:00 KST.",
  },
};

/** Required prefix for promotional email subjects under Korean law (정보통신망법 제50조). */
export const AD_PREFIX = "(광고) ";

export const SUBJECT_MAX = 150;
export const HEADLINE_MAX = 80;
export const BODY_MAX = 20000;
export const IMAGE_URL_MAX = 500;

const SITE = "https://www.bop.global";
const COMPANY_EN = "BoP Labs Co., Ltd. · Unit 6011, 6F, Noon Square, 14 Myeongdong-gil, Jung-gu, Seoul, South Korea";
const COMPANY_KO = "주식회사 비오피랩스 · 서울 중구 명동길 14 Noon Square 6층 6011호";
const CONTACT = "tech@bop.global";

export type Draft = { type: CampaignType; subject: string; headline: string; body: string; imageUrl: string };
export type RenderInput = Draft & { firstName: string; unsubscribeUrl: string };

export function finalSubject(type: CampaignType, subject: string) {
  const s = subject.trim();
  return type === "news" && !s.startsWith(AD_PREFIX.trim()) ? AD_PREFIX + s : s;
}

/** An image must be a hosted https link (embedded images are hidden by Gmail and bloat the email). */
export function validImageUrl(url: string) {
  if (!url) return true;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && url.length <= IMAGE_URL_MAX;
  } catch {
    return false;
  }
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const fill = (text: string, firstName: string) => text.replace(/\{\{\s*firstName\s*\}\}/g, firstName || "there");

/** Plain text → HTML paragraphs: blank lines split paragraphs, single newlines become <br>, URLs become links. */
function bodyHtml(text: string) {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((para) => {
      const html = esc(para)
        .replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/g, (url) => `<a href="${url}" style="color:#141414;">${url}</a>`)
        .replace(/\n/g, "<br>");
      return `<p style="margin:0 0 16px 0;">${html}</p>`;
    })
    .join("");
}

export function renderEmail({ type, subject, headline, body, imageUrl, firstName, unsubscribeUrl }: RenderInput) {
  const subj = finalSubject(type, subject);
  const head = fill(headline, firstName).trim();
  const text = fill(body, firstName).trim();
  const preheader = text.replace(/\s+/g, " ").slice(0, 110);
  const why =
    type === "news"
      ? "You’re getting this because you opted in to BoP news when you joined the BoP waitlist."
      : "You’re getting this because you joined the BoP waitlist.";
  const unsubKo = type === "news" ? "수신을 원하지 않으시면 수신거부를 눌러 주세요." : "더 이상 이메일을 받지 않으시려면 수신거부를 눌러 주세요.";
  const image = validImageUrl(imageUrl) && imageUrl ? imageUrl : "";

  const html = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light">
  <title>${esc(subj)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Afacad+Flux:wght@300;400;500&family=Manrope:wght@400;500;600;800&display=swap" rel="stylesheet">
  <style>
    body { margin:0; padding:0; background:#F1F1EE; }
    table { border-collapse:collapse; }
    a { color:#141414; }
    @media (max-width:620px) {
      .container { width:100% !important; }
      .px { padding-left:24px !important; padding-right:24px !important; }
      .h1 { font-size:40px !important; line-height:44px !important; }
      .hero-pad { padding-top:48px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#F1F1EE;-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#F1F1EE;">${esc(preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F1F1EE;">
    <tr><td align="center" style="padding:0 12px;">
      <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">
        <tr><td class="px" style="padding:32px 40px 0 40px;">
          <img src="${SITE}/email/bop-logo-ink.png" width="71" height="24" alt="BoP" style="display:block;width:71px;height:24px;border:0;outline:none;text-decoration:none;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:20px;font-weight:800;color:#15161A;">
        </td></tr>
${
  head
    ? `        <tr><td class="px h1 hero-pad" align="center" style="padding:72px 40px 0 40px;font-family:'Afacad Flux',Manrope,Helvetica,Arial,sans-serif;font-size:52px;line-height:56px;font-weight:400;letter-spacing:-1.3px;color:#141414;">
          ${esc(head)}
        </td></tr>
`
    : ""
}${
  image
    ? `        <tr><td align="center" style="padding:40px 20px 0 20px;">
          <img src="${esc(image)}" width="560" alt="" style="display:block;width:100%;max-width:560px;height:auto;border:0;outline:none;">
        </td></tr>
`
    : ""
}        <tr><td class="px" style="padding:40px 40px 0 40px;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:16px;line-height:26px;color:#3C3C3A;">
          ${bodyHtml(text)}
        </td></tr>
        <tr><td class="px" align="center" style="padding:56px 40px 0 40px;font-family:'Afacad Flux',Manrope,Helvetica,Arial,sans-serif;font-size:22px;line-height:28px;color:#141414;">
          Let’s get BoP’d.
        </td></tr>
        <tr><td class="px" align="center" style="padding:6px 40px 0 40px;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:13px;color:#8A8A86;">
          The BoP team
        </td></tr>
        <tr><td class="px" style="padding:72px 40px 0 40px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #DEDED9;"><tr>
            <td style="padding:20px 0 40px 0;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:11px;line-height:18px;color:#8A8A86;">
              ${esc(why)}<br>
              <a href="${esc(unsubscribeUrl)}" style="color:#8A8A86;">Unsubscribe · 수신거부</a>
              &nbsp;&middot;&nbsp;
              <a href="${SITE}/privacy" style="color:#8A8A86;">Privacy</a>
              &nbsp;&middot;&nbsp; &copy; BoP 2026 &middot; Business or Pleasure<br>
              ${esc(unsubKo)}<br>
              ${esc(COMPANY_EN)}<br>${esc(COMPANY_KO)} · ${CONTACT}
            </td>
          </tr></table>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const plain = `${head ? head + "\n\n" : ""}${text}

Let’s get BoP’d.
The BoP team

—
${why}
Unsubscribe · 수신거부: ${unsubscribeUrl}
Privacy: ${SITE}/privacy
${unsubKo}
${COMPANY_EN}
${COMPANY_KO} · ${CONTACT}
`;

  return { subject: subj, html, text: plain };
}
