import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { inlineButton, inlineKeyboard } from "../toolkit/index.js";
import { getDomainStorage } from "../bot.js";

const AVAILABLE_CHAINS = ["ethereum", "bitcoin", "polygon", "arbitrum"];

function buildChainKeyboard(selectedChains: string[]) {
  const rows = AVAILABLE_CHAINS.map((chain) => {
    const active = selectedChains.includes(chain);
    const label = active ? `• ${chain}` : chain;
    return [inlineButton(label, `chain:toggle:${chain}`)];
  });
  rows.push([inlineButton("⬅️ Back to menu", "menu:main")]);
  return inlineKeyboard(rows);
}

const composer = new Composer<Ctx>();

composer.command("add_chain", async (ctx) => {
  const storage = getDomainStorage();
  const job = await storage.getScanJob(ctx.chat!.id);
  const chains = job?.targetChains ?? ["ethereum"];

  await ctx.reply(
    `⛓ Select blockchains\n\n` +
    `Ethereum is always included. Tap to toggle additional chains:`,
    { reply_markup: buildChainKeyboard(chains) },
  );
});

composer.callbackQuery("chains:show", async (ctx) => {
  await ctx.answerCallbackQuery();
  const storage = getDomainStorage();
  const job = await storage.getScanJob(ctx.chat!.id);
  const chains = job?.targetChains ?? ["ethereum"];

  await ctx.editMessageText(
    `⛓ Select blockchains\n\n` +
    `Ethereum is always included. Tap to toggle additional chains:`,
    { reply_markup: buildChainKeyboard(chains) },
  );
});

composer.callbackQuery(/^chain:toggle:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const chain = ctx.match[1];
  const storage = getDomainStorage();

  const existing = await storage.getScanJob(ctx.chat!.id);
  let chains = existing?.targetChains ?? ["ethereum"];

  if (chain === "ethereum") {
    // Ethereum is always on
    return;
  }

  if (chains.includes(chain)) {
    chains = chains.filter((c) => c !== chain);
  } else {
    // Max 3 chains total (ethereum + 2 optional)
    if (chains.length >= 3) {
      await ctx.answerCallbackQuery({ text: "Max 3 chains allowed", show_alert: true });
      return;
    }
    chains.push(chain);
  }

  const job = {
    chatId: ctx.chat!.id,
    schedule: existing?.schedule ?? "paused",
    targetChains: chains,
    targetAddresses: existing?.targetAddresses ?? [],
    status: existing?.status ?? "paused",
    lastScanAt: existing?.lastScanAt,
    nextScanAt: existing?.nextScanAt,
  };

  await storage.setScanJob(job);

  await ctx.editMessageText(
    `⛓ Select blockchains\n\n` +
    `Ethereum is always included. Tap to toggle additional chains:\n\n` +
    `Active: ${chains.join(", ")}`,
    { reply_markup: buildChainKeyboard(chains) },
  );
});

export default composer;
