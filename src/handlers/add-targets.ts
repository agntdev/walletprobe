import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { inlineButton, inlineKeyboard } from "../toolkit/index.js";
import { getDomainStorage } from "../bot.js";

const composer = new Composer<Ctx>();

function isValidAddress(address: string): boolean {
  // Basic validation: hex address (0x...) or base58-like (no 0x prefix)
  const hexPattern = /^0x[0-9a-fA-F]{40}$/;
  const base58Pattern = /^[1-9A-HJ-NP-Za-km-z]{26,35}$/;
  return hexPattern.test(address) || base58Pattern.test(address);
}

function buildTargetsKeyboard(addresses: string[]) {
  const rows: Array<Array<{ text: string; callback_data: string }>> = [];
  for (const addr of addresses) {
    const short = `${addr.slice(0, 6)}…${addr.slice(-4)}`;
    rows.push([inlineButton(short, `target:view:${addr}`)]);
  }
  rows.push([inlineButton("➕ Add address", "target:add")]);
  rows.push([inlineButton("⬅️ Back to menu", "menu:main")]);
  return inlineKeyboard(rows);
}

composer.command("add_targets", async (ctx) => {
  const storage = getDomainStorage();
  const job = await storage.getScanJob(ctx.chat!.id);
  const addresses = job?.targetAddresses ?? [];

  if (addresses.length === 0) {
    await ctx.reply(
      `🎯 Target addresses\n\n` +
      `No targets configured yet. Tap ➕ Add to submit wallet addresses.`,
      { reply_markup: buildTargetsKeyboard(addresses) },
    );
    return;
  }

  await ctx.reply(
    `🎯 Target addresses\n\n` +
    `${addresses.length} target(s) configured:`,
    { reply_markup: buildTargetsKeyboard(addresses) },
  );
});

composer.callbackQuery("targets:show", async (ctx) => {
  await ctx.answerCallbackQuery();
  const storage = getDomainStorage();
  const job = await storage.getScanJob(ctx.chat!.id);
  const addresses = job?.targetAddresses ?? [];

  if (addresses.length === 0) {
    await ctx.editMessageText(
      `🎯 Target addresses\n\n` +
      `No targets configured yet. Tap ➕ Add to submit wallet addresses.`,
      { reply_markup: buildTargetsKeyboard(addresses) },
    );
    return;
  }

  await ctx.editMessageText(
    `🎯 Target addresses\n\n` +
    `${addresses.length} target(s) configured:`,
    { reply_markup: buildTargetsKeyboard(addresses) },
  );
});

composer.callbackQuery("target:add", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply(
    `Send a wallet address to add as a scan target.\n\n` +
    `Supported formats:\n` +
    `• Ethereum: 0x followed by 40 hex characters\n` +
    `• Bitcoin: 26–35 base58 characters`,
    {
      reply_markup: {
        force_reply: true,
        input_field_placeholder: "Paste wallet address…",
      },
    },
  );
  ctx.session.step = "awaiting_target";
});

composer.on("message:text", async (ctx, next) => {
  if (ctx.session.step !== "awaiting_target") return next();

  const address = ctx.message.text.trim();

  if (!isValidAddress(address)) {
    await ctx.reply(
      `That doesn't look like a valid address. Check the format and try again.`,
    );
    return;
  }

  const storage = getDomainStorage();
  const existing = await storage.getScanJob(ctx.chat!.id);
  const addresses = existing?.targetAddresses ?? [];

  if (addresses.includes(address)) {
    await ctx.reply(`That address is already in your target list.`);
    ctx.session.step = "idle";
    return;
  }

  const job = {
    chatId: ctx.chat!.id,
    schedule: existing?.schedule ?? "paused",
    targetChains: existing?.targetChains ?? ["ethereum"],
    targetAddresses: [...addresses, address],
    status: existing?.status ?? "paused",
    lastScanAt: existing?.lastScanAt,
    nextScanAt: existing?.nextScanAt,
  };

  await storage.setScanJob(job);
  ctx.session.step = "idle";

  const short = `${address.slice(0, 6)}…${address.slice(-4)}`;
  await ctx.reply(
    `Added ${short} to your targets.`,
    { reply_markup: buildTargetsKeyboard(job.targetAddresses) },
  );
});

export default composer;
