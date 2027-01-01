import { SITE_URL } from '@/lib/site'

export function signInLinkSubject(): string {
  return 'Your Rocket Boogie sign-in link'
}

// Same card and stamp as components/LetterCard.tsx
export function signInLinkHtml(url: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${signInLinkSubject()}</title>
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
                    Sign in to your account
                  </td>
                  <td valign="top" align="right" width="128">
                    <img src="${SITE_URL}/stamp.png" alt="" width="128" height="137" style="display:block;" />
                  </td>
                </tr>
              </table>
              <p style="font-size:16px;color:#17324A;line-height:1.6;margin:20px 0 24px;">
                Use the button below to sign in. The link works once and expires in 15 minutes.
              </p>
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" bgcolor="#EAA221" style="background:#EAA221;border:1.5px solid #8a6415;border-radius:10px;">
                    <a href="${url}" style="display:inline-block;padding:14px 36px;font-size:16px;font-weight:600;color:#1a1a1a;text-decoration:none;font-family:'Helvetica Neue',Arial,sans-serif;">
                      Sign in
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="font-size:13px;color:#6b6861;line-height:1.6;padding:20px 28px 0;">
              If you didn't ask for this, you can ignore this email. Nobody can sign in without the link.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}
