// Daily email to the shop owner listing paid orders that still haven't been marked fulfilled.

interface UnshippedOrder {
  orderNumber: number
  customerName: string | null
  total: number
  daysWaiting: number
  adminUrl: string
}

function escape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function unshippedReminderHtml(orders: UnshippedOrder[], ordersListUrl: string): string {
  const rows = orders.map((order) => `
    <tr>
      <td style="padding: 8px 0; border-bottom: 1px solid #ddd8d0; font-family: Helvetica, Arial, sans-serif; font-size: 14px;">
        <a href="${order.adminUrl}" style="color: #1a1a1a; font-weight: 600;">#${order.orderNumber}</a>
        ${order.customerName ? `<span style="color: #444;"> · ${escape(order.customerName)}</span>` : ''}
      </td>
      <td align="right" style="padding: 8px 0; border-bottom: 1px solid #ddd8d0; font-family: Helvetica, Arial, sans-serif; font-size: 13px; color: #888;">
        ${order.daysWaiting} ${order.daysWaiting === 1 ? 'day' : 'days'} · $${order.total.toFixed(2)}
      </td>
    </tr>
  `).join('')

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Orders waiting to ship | Rocket Boogie</title>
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
                Reminder
              </p>
              <h1 style="margin: 0 0 16px; font-size: 22px; font-weight: 400; letter-spacing: -0.02em;">
                ${orders.length} ${orders.length === 1 ? 'order is' : 'orders are'} waiting to ship
              </h1>

              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 20px; border-top: 1px solid #ddd8d0;">
                ${rows}
              </table>

              <a href="${ordersListUrl}"
                style="display: inline-block; background-color: #1a1a1a; color: #faf9f6; text-decoration: none;
                       font-family: Helvetica, Arial, sans-serif; font-size: 13px; font-weight: 600;
                       padding: 10px 22px; border-radius: 8px;">
                Open orders in admin →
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

export function unshippedReminderSubject(count: number): string {
  return `${count} ${count === 1 ? 'order' : 'orders'} waiting to ship`
}
