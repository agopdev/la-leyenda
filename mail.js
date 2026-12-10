(() => {
  "use strict";
  const S = window.LEGEND_SECRETS || {};
  const enabled = !!(S.emailjsPublicKey && S.emailjsServiceId && S.emailjsTemplateId);
  const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function layout({ eyebrow, title, paragraphs = [], code, button, footer }) {
    const p = (t) => `<p style="font-size:16px;line-height:1.65;color:#d9e6ea;margin:0 0 14px">${esc(t)}</p>`;
    return `<div style="background:#04080c;padding:32px 14px;font-family:Georgia,'Times New Roman',serif">
<div style="max-width:520px;margin:0 auto;background:#0b1820;border:1px solid #1d4b5a;border-radius:14px;padding:30px 24px;text-align:center">
<div style="font-family:Arial,sans-serif;font-size:12px;letter-spacing:4px;text-transform:uppercase;color:#5fe1ff">${esc(eyebrow)}</div>
<h1 style="font-size:26px;line-height:1.3;color:#f1c96b;margin:12px 0 20px;font-weight:normal">${esc(title)}</h1>
${paragraphs.map(p).join("\n")}
${code ? `<div style="font-size:42px;letter-spacing:12px;color:#f1c96b;margin:22px 0;font-weight:bold">${esc(code)}</div>` : ""}
${button ? `<a href="${esc(button.url)}" style="display:inline-block;margin-top:12px;padding:15px 28px;border-radius:10px;background:#f1c96b;color:#2a1a02;text-decoration:none;font-weight:bold;font-family:Arial,sans-serif;font-size:16px">${esc(button.label)}</a>` : ""}
${footer ? `<p style="font-size:13px;line-height:1.5;color:#7f97a0;margin:24px 0 0">${esc(footer)}</p>` : ""}
</div></div>`;
  }

  function letter({ title, paragraphs = [], signature }) {
    return `<div style="background:#1a1208;padding:32px 14px;font-family:Georgia,'Times New Roman',serif">
<div style="max-width:520px;margin:0 auto;background:#f6e7c4;border-radius:6px;padding:32px 26px;color:#3b2a12">
<h1 style="font-size:24px;font-weight:normal;margin:0 0 20px;text-align:center">${esc(title)}</h1>
${paragraphs.map((t) => `<p style="font-size:17px;line-height:1.75;margin:0 0 16px">${esc(t)}</p>`).join("\n")}
<p style="font-size:17px;font-style:italic;text-align:right;margin:24px 0 0">${esc(signature)}</p>
</div></div>`;
  }

  async function send({ to, subject, html, photo }) {
    if (!enabled || !to) return false;
    const params = { to_email: to, subject, html };
    if (photo) params.photo = photo;
    try {
      const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ service_id: S.emailjsServiceId, template_id: S.emailjsTemplateId, user_id: S.emailjsPublicKey, template_params: params })
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  window.LegendMail = { enabled, player: S.playerEmail || "", alert: S.alertEmail || "", send, layout, letter };
})();
