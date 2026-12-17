export function emailLayout(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:32px 0;">
      <tr>
        <td align="center">
          <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;">
            <tr>
              <td style="background:#7a1f2b;padding:18px 32px;border-bottom:3px solid #d4a017;">
                <span style="color:#ffffff;font-size:17px;font-weight:bold;letter-spacing:0.3px;">International Journal of Applied AI &amp; Computing</span>
                <span style="color:#f3d27a;font-size:13px;font-weight:bold;"> (IJAAC)</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h2 style="margin:0 0 16px;color:#7a1f2b;font-size:20px;">${title}</h2>
                <div style="color:#333333;font-size:14px;line-height:1.6;">${bodyHtml}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px;background:#f0f1f3;color:#8a8f98;font-size:12px;">
                This message was sent by the IJAAC editorial system. For any queries, write to ijaac.official@gmail.com.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
