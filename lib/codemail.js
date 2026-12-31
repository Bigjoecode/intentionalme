// The email a buyer gets with their access code.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function codeMail({ site, help, codes, name }) {
  const hi = name ? `Hello ${name.split(/\s+/)[0]},` : 'Hello,';
  const many = codes.length > 1, first = codes[0];
  const open = `${site}/#code=${encodeURIComponent(first.code)}`;
  const subject = many ? 'Your Intentional ME access codes' : `Your Intentional ME ${first.year} access code`;
  const list = codes.map(c => many ? `${c.code}  (for ${c.year})` : c.code).join('\n');
  const text = `${hi}

Thank you for getting Intentional ME${many ? '' : ` ${first.year} Edition`}. ${many ? 'Your access codes are' : 'Your access code is'}:

${list}

How to start:
1. Open ${site} on your phone.
2. Add it to your home screen:
   iPhone: in Safari tap Share, then "Add to Home Screen".
   Android: in Chrome tap the menu (three dots), then "Install app".
3. Open Intentional ME from your home screen and choose "Sign in with my access code".

Or tap this link to open the app with your code filled in:
${open}

Keep this email: your code signs you in on your other devices too (up to 5).

Need help? Just reply to this email or write to ${help}.

Intentional ME: your personal companion for purposeful living.
`;
  const codeBoxes = codes.map(c => `<tr><td style="padding:6px 0"><div style="font:700 24px/1.2 'Courier New',monospace;letter-spacing:2px;color:#0e2a2a;background:#f4efe2;border:1px dashed #c9a24a;border-radius:12px;padding:16px 12px;text-align:center">${esc(c.code)}</div>${many ? `<div style="font:13px Arial,sans-serif;color:#6b6b6b;text-align:center;padding-top:4px">for ${c.year}</div>` : ''}</td></tr>`).join('');
  const step = (n, body) => `<tr><td style="padding:8px 0;font:15px/1.5 Arial,sans-serif;color:#2b2b2b"><span style="display:inline-block;width:26px;height:26px;border-radius:13px;background:#0e3b3b;color:#f1d58a;text-align:center;font:700 14px/26px Arial,sans-serif;margin-right:10px">${n}</span>${body}</td></tr>`;
  const html = `<!DOCTYPE html><html><body style="margin:0;background:#efeae0;padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:20px;overflow:hidden">
<tr><td style="background:#0e3b3b;padding:28px 28px 22px;text-align:center">
<img src="${site}/icons/icon-192.png" width="64" height="64" alt="" style="border-radius:16px;display:block;margin:0 auto 12px">
<div style="font:700 13px Arial,sans-serif;letter-spacing:3px;color:#f1d58a">INTENTIONAL ME</div>
<div style="font:700 24px/1.3 Georgia,serif;color:#ffffff;padding-top:8px">${many ? 'Your access codes are here' : `Your ${first.year} access code is here`}</div></td></tr>
<tr><td style="padding:26px 28px 8px;font:15px/1.6 Arial,sans-serif;color:#2b2b2b">${esc(hi)}<br>Thank you for getting Intentional ME${many ? '' : ` ${first.year} Edition`}. Here ${many ? 'are your codes' : 'is your code'}:</td></tr>
<tr><td style="padding:4px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${codeBoxes}</table></td></tr>
<tr><td style="padding:18px 28px 6px;text-align:center"><a href="${esc(open)}" style="display:inline-block;background:#c9a24a;color:#0e2a2a;font:700 16px Arial,sans-serif;text-decoration:none;padding:14px 26px;border-radius:999px">Open Intentional ME</a>
<div style="font:12px Arial,sans-serif;color:#8a8a8a;padding-top:8px">Opens the app with your code filled in.</div></td></tr>
<tr><td style="padding:18px 28px 4px"><div style="font:700 16px Arial,sans-serif;color:#0e3b3b;padding-bottom:4px">How to start</div><table role="presentation" cellpadding="0" cellspacing="0">
${step(1, `Open <a href="${site}" style="color:#0e3b3b">${esc(site.replace(/^https:\/\//, ''))}</a> on your phone.`)}
${step(2, 'Add it to your home screen. <b>iPhone:</b> in Safari tap Share, then “Add to Home Screen”. <b>Android:</b> in Chrome tap ⋮, then “Install app”.')}
${step(3, 'Open Intentional ME from your home screen and choose <b>“Sign in with my access code”</b>.')}
</table></td></tr>
<tr><td style="padding:14px 28px 26px;font:13px/1.6 Arial,sans-serif;color:#6b6b6b">Keep this email: your code also signs you in on your other devices (up to 5).<br>Need help? Reply to this email or write to <a href="mailto:${esc(help)}" style="color:#0e3b3b">${esc(help)}</a>.</td></tr>
<tr><td style="background:#f4efe2;padding:14px 28px;text-align:center;font:12px Arial,sans-serif;color:#7a6a40">Intentional ME: your personal companion for purposeful living.</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}
