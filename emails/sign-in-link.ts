import { SITE_URL } from '@/lib/site'

export function signInLinkSubject(): string {
  return 'Your Rocket Boogie sign-in link'
}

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
            <td style="background:#ffffff;border-radius:16px;padding:40px 36px;border:1px solid #e8e4de;">
              <p style="font-family:Georgia,serif;font-size:26px;font-weight:400;letter-spacing:-0.02em;color:#1a1a1a;margin:0 0 12px;">
                Sign in to your account
              </p>
              <p style="font-size:15px;color:#1a1a1a;opacity:0.65;line-height:1.7;margin:0 0 28px;">
                Use the button below to sign in. The link works once and expires in 15 minutes.
              </p>
              <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                <tr>
                  <td align="center" style="background:#EAA221;border:1.5px solid #8a6415;border-radius:100px;">
                    <a href="${url}" style="display:inline-block;padding:14px 32px;font-size:15px;font-weight:600;color:#1a1a1a;text-decoration:none;font-family:'Helvetica Neue',Arial,sans-serif;">
                      Sign in
                    </a>
                  </td>
                </tr>
              </table>
              <p style="font-size:13px;color:#1a1a1a;opacity:0.5;line-height:1.7;margin:0;">
                If you didn't ask for this, you can ignore this email. Nobody can sign in without the link.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}
