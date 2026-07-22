import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { mainMenuKeyboard, registerMainMenuItem } from "../toolkit/index.js";
import { getDomainStorage } from "../bot.js";

// Register main menu items for each feature.
registerMainMenuItem({ label: "📅 Schedule", data: "schedule:show", order: 10 });
registerMainMenuItem({ label: "⛓ Chains", data: "chains:show", order: 20 });
registerMainMenuItem({ label: "🎯 Targets", data: "targets:show", order: 30 });
registerMainMenuItem({ label: "📊 Reports", data: "reports:show", order: 40 });

const WELCOME = "👋 Welcome! Tap a button below to get started.";

const composer = new Composer<Ctx>();

composer.command("start", async (ctx) => {
  const storage = getDomainStorage();
  const job = await storage.getScanJob(ctx.chat!.id);

  let statusLine = "No scans configured yet — tap 📅 Schedule to set one up.";
  if (job) {
    const chainList = job.targetChains.length > 0 ? job.targetChains.join(", ") : "none";
    const targetCount = job.targetAddresses.length;
    statusLine =
      `Scan: ${job.schedule} | Chains: ${chainList} | Targets: ${targetCount}\n` +
      `Status: ${job.status}`;
  }

  await ctx.reply(`${WELCOME}\n\n${statusLine}`, { reply_markup: mainMenuKeyboard() });
});

// "Back to menu" — re-render the main menu in place from any sub-view.
composer.callbackQuery("menu:main", async (ctx) => {
  await ctx.answerCallbackQuery();
  const storage = getDomainStorage();
  const job = await storage.getScanJob(ctx.chat!.id);

  let statusLine = "No scans configured yet — tap 📅 Schedule to set one up.";
  if (job) {
    const chainList = job.targetChains.length > 0 ? job.targetChains.join(", ") : "none";
    const targetCount = job.targetAddresses.length;
    statusLine =
      `Scan: ${job.schedule} | Chains: ${chainList} | Targets: ${targetCount}\n` +
      `Status: ${job.status}`;
  }

  await ctx.editMessageText(`${WELCOME}\n\n${statusLine}`, {
    reply_markup: mainMenuKeyboard(),
  });
});

export default composer;
