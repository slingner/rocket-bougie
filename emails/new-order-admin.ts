// Email sent to the shop owner (ADMIN_EMAIL) whenever a new order comes in.

interface NewOrderItem {
  title: string
  variant_title: string | null
  quantity: number
  total_price: number
  oversold: boolean // more were sold than were in stock
}

interface NewOrderAdminData {
  orderNumber: number
  customerName: string | null
  customerEmail: string
  items: NewOrderItem[]
  shippingTotal: number
  total: number
  shippingName: string | null
  shippingAddress1: string | null
  shippingAddress2: string | null
  shippingCity: string | null
  shippingState: string | null
  shippingZip: string | null
  adminUrl: string
}

// Customer-entered text goes into this email, so escape it before inserting into HTML
function escape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function newOrderAdminHtml(data: NewOrderAdminData): string {
  const itemRows = data.items.map((item) => `
    <tr>
      <td style="padding: 6px 0; font-family: Helvetica, Arial, sans-serif; font-size: 14px; color: #1a1a1a;">
        ${item.quantity} × ${escape(item.title)}${item.variant_title ? ` <span style="color: #888;">(${escape(item.variant_title)})</span>` : ''}${item.oversold ? '<br /><strong style="color: #991b1b;">Oversold: you may not have enough of this one</strong>' : ''}
      </td>
      <td align="right" style="padding: 6px 0; font-family: Helvetica, Arial, sans-serif; font-size: 14px; color: #1a1a1a;">
        $${item.total_price.toFixed(2)}
      </td>
    </tr>
  `).join('')

  const addressLines = [
    data.shippingName,
    data.shippingAddress1,
    data.shippingAddress2,
    [data.shippingCity, [data.shippingState, data.shippingZip].filter(Boolean).join(' ')].filter(Boolean).join(', '),
  ].filter(Boolean).map((line) => escape(line as string)).join('<br />')

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>New order | Rocket Boogie</title>
</head>
<body style="margin: 0; padding: 0; background-color: #faf9f6; font-family: Georgia, serif; color: #1a1a1a;">

  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #faf9f6; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px;">

          <tr>
            <td style="background-color: #f0ede8; border-radius: 12px; padding: 28px;">
              <p style="margin: 0 0 4px; font-family: Helvetica, Arial, sans-serif; font-size: 12px; font-weight: 600;
                         letter-spacing: 0.08em; text-transform: uppercase; color: #888;">
                New order
              </p>
              <h1 style="margin: 0 0 16px; font-size: 22px; font-weight: 400; letter-spacing: -0.02em;">
                Order #${data.orderNumber} · $${data.total.toFixed(2)}
              </h1>

              <p style="margin: 0 0 16px; font-family: Helvetica, Arial, sans-serif; font-size: 14px; color: #444; line-height: 1.6;">
                ${data.customerName ? `${escape(data.customerName)}<br />` : ''}${escape(data.customerEmail)}
              </p>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 8px; border-top: 1px solid #ddd8d0; border-bottom: 1px solid #ddd8d0;">
                ${itemRows}
                <tr>
                  <td style="padding: 6px 0; font-family: Helvetica, Arial, sans-serif; font-size: 13px; color: #888;">Shipping</td>
                  <td align="right" style="padding: 6px 0; font-family: Helvetica, Arial, sans-serif; font-size: 13px; color: #888;">
                    $${data.shippingTotal.toFixed(2)}
                  </td>
                </tr>
              </table>

              ${addressLines ? `
              <p style="margin: 16px 0 20px; font-family: Helvetica, Arial, sans-serif; font-size: 13px; color: #444; line-height: 1.6;">
                <span style="color: #888;">Ship to</span><br />
                ${addressLines}
              </p>
              ` : ''}

              <a href="${data.adminUrl}"
                style="display: inline-block; background-color: #1a1a1a; color: #faf9f6; text-decoration: none;
                       font-family: Helvetica, Arial, sans-serif; font-size: 13px; font-weight: 600;
                       padding: 10px 22px; border-radius: 8px;">
                Open order in admin →
              </a>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>

</body>
</html>
  `.trim()
}

export function newOrderAdminSubject(orderNumber: number, total: number): string {
  return `New order #${orderNumber} ($${total.toFixed(2)})`
}
