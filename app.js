const SAMPLES = {
  subs: `vendor,amount,cadence,last_used_days,status
OpenAI API,140,monthly,45,active
Midjourney Pro,60,monthly,62,active
Cursor Pro,20,monthly,1,active
Unused Vector DB,95,monthly,90,active`,
  invoices: `client,invoice_id,amount,days_overdue,status
Acme Corp,INV-104,2400,34,unpaid
Beta Labs,INV-109,1250,18,unpaid
Gamma Studio,INV-112,800,0,paid`
};

const inputEl = document.getElementById("csv-input");
const cardsEl = document.getElementById("summary-cards");
const listEl = document.getElementById("leaks-list");
const badgeEl = document.getElementById("badge-burn");

function parseCsv(text) {
  const lines = text.trim().split("\n").filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map(h => h.trim().toLowerCase());
  return lines.slice(1).map(line => {
    const cols = line.split(",").map(c => c.trim());
    const obj = {};
    headers.forEach((h, i) => (obj[h] = cols[i] ?? ""));
    return obj;
  });
}

function audit() {
  const rows = parseCsv(inputEl.value);
  const leaks = [];
  let monthlyBurn = 0;
  let overdueTotal = 0;

  for (const r of rows) {
    const amt = Number(r.amount) || 0;
    if (r.vendor && Number(r.last_used_days) >= 30 && r.status === "active") {
      monthlyBurn += amt;
      leaks.push({
        title: `Zombie Sub: ${r.vendor} ($${amt}/mo)`,
        detail: `Unused for ${r.last_used_days} days. Annualized waste: $${(amt * 12).toLocaleString()}/yr.`,
        template: `Subject: Cancel ${r.vendor} Subscription\n\nHi ${r.vendor} Support,\nPlease cancel our active subscription effective immediately and confirm no further charges.\n\nThanks!`
      });
    } else if (r.client && Number(r.days_overdue) > 0 && r.status === "unpaid") {
      overdueTotal += amt;
      leaks.push({
        title: `Overdue Invoice: ${r.client} (${r.invoice_id} — $${amt})`,
        detail: `${r.days_overdue} days overdue.`,
        template: `Subject: Payment Reminder: ${r.invoice_id} ($${amt})\n\nHi ${r.client} team,\nFriendly reminder that ${r.invoice_id} for $${amt} is ${r.days_overdue} days past due. Please share an updated payment ETA.\n\nBest regards`
      });
    }
  }

  badgeEl.textContent = monthlyBurn > 0 ? `$${monthlyBurn}/mo leak` : `$${overdueTotal.toLocaleString()} overdue`;
  cardsEl.innerHTML = `
    <div class="card"><div class="lbl">Rows Scanned</div><div class="val">${rows.length}</div></div>
    <div class="card"><div class="lbl">Leaks Found</div><div class="val">${leaks.length}</div></div>
    <div class="card"><div class="lbl">Recoverable</div><div class="val">$${(monthlyBurn * 12 + overdueTotal).toLocaleString()}</div></div>
  `;

  if (leaks.length === 0) {
    listEl.innerHTML = `<div class="leak ok">✅ No zombie subscriptions or overdue invoices detected.</div>`;
    return;
  }

  listEl.innerHTML = leaks.map((l, idx) => `
    <div class="leak">
      <strong>${l.title}</strong>
      <div>${l.detail}</div>
      <button onclick="copyTpl(${idx})">Copy Action Email</button>
    </div>
  `).join("");
  window._leakTemplates = leaks.map(l => l.template);
}

window.copyTpl = async (idx) => {
  await navigator.clipboard.writeText(window._leakTemplates[idx]);
};

document.querySelectorAll(".chip").forEach(btn => {
  btn.addEventListener("click", () => {
    inputEl.value = SAMPLES[btn.dataset.sample];
    audit();
  });
});
document.getElementById("btn-audit").addEventListener("click", audit);

inputEl.value = SAMPLES.subs;
audit();
