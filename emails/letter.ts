import { SITE_URL } from '@/lib/site'

/** An email with one button, on the same card and stamp as components/LetterCard.tsx. */
export function letterHtml({ title, text, button, url, note }: {
  title: string
  text: string
  button: string
  url: string
  note: string
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#faf9f6;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#faf9f6;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
          <tr>
            <td align="center" style="padding-bottom:32px;">
              <a href="${SITE_URL}" style="text-decoration:none;">
                <img src="${SITE_URL}/logo.png" alt="Rocket Boogie Co." height="48" style="display:block;" />
              </a>
            </td>
          </tr>
          <tr>
            <td bgcolor="#8FD6EE" style="background:#8FD6EE;border-radius:16px;padding:32px 28px;color:#17324A;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td valign="middle" style="font-family:Georgia,serif;font-size:34px;line-height:1.1;letter-spacing:-0.02em;color:#17324A;padding-right:16px;">
                    ${title}
                  </td>
                  <td valign="top" align="right" width="128">
                    <img src="${SITE_URL}/stamp.png" alt="" width="128" height="137" style="display:block;" />
                  </td>
                </tr>
              </table>
              <p style="font-size:16px;color:#17324A;line-height:1.6;margin:20px 0 24px;">
                ${text}
              </p>
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" bgcolor="#EAA221" style="background:#EAA221;border:1.5px solid #8a6415;border-radius:10px;">
                    <a href="${url}" style="display:inline-block;padding:14px 36px;font-size:16px;font-weight:600;color:#1a1a1a;text-decoration:none;font-family:'Helvetica Neue',Arial,sans-serif;">
                      ${button}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="font-size:13px;color:#6b6861;line-height:1.6;padding:20px 28px 0;">
              ${note}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}
