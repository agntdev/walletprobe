import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { inlineButton, inlineKeyboard } from "../toolkit/index.js";
import { getDomainStorage } from "../bot.js";

const composer = new Composer<Ctx>();

const SCHEDULE_OPTIONS = [
  { label: "Daily", data: "schedule:set:daily" },
  { label: "Weekly", data: "schedule:set:weekly" },
  { label: "Paused", data: "schedule:set:paused" },
];

function buildScheduleKeyboard(currentSchedule: string) {
  return inlineKeyboard([
    SCHEDULE_OPTIONS.map((opt) =>
      inlineButton(
        opt.data.split(":")[2] === currentSchedule ? `• ${opt.label}` : opt.label,
        opt.data,
      ),
    ),
    [inlineButton("⬅️ Back to menu", "menu:main")],
  ]);
}

composer.command("set_schedule", async (ctx) => {
  const storage = getDomainStorage();
  const job = await storage.getScanJob(ctx.chat!.id);
  const current = job?.schedule ?? "paused";

  const statusText =
    `📅 Scan schedule\n\n` +
    `Current: ${current.charAt(0).toUpperCase() + current.slice(1)}\n\n` +
    `Pick how often scans should run:`;

  await ctx.reply(statusText, {
    reply_markup: buildScheduleKeyboard(current),
  });
});

composer.callbackQuery("schedule:show", async (ctx) => {
  await ctx.answerCallbackQuery();
  const storage = getDomainStorage();
  const job = await storage.getScanJob(ctx.chat!.id);
  const current = job?.schedule ?? "paused";

  const statusText =
    `📅 Scan schedule\n\n` +
    `Current: ${current.charAt(0).toUpperCase() + current.slice(1)}\n\n` +
    `Pick how often scans should run:`;

  await ctx.editMessageText(statusText, {
    reply_markup: buildScheduleKeyboard(current),
  });
});

composer.callbackQuery(/^schedule:set:(daily|weekly|paused)$/, async (ctx) => {
  await ctx.answerCallbackQuery({ text: "Schedule updated" });
  const schedule = ctx.match[1] as "daily" | "weekly" | "paused";
  const storage = getDomainStorage();

  const existing = await storage.getScanJob(ctx.chat!.id);
  const job = {
    chatId: ctx.chat!.id,
    schedule,
    targetChains: existing?.targetChains ?? ["ethereum"],
    targetAddresses: existing?.targetAddresses ?? [],
    status: schedule === "paused" ? "paused" as const : "active" as const,
    lastScanAt: existing?.lastScanAt,
    nextScanAt: undefined,
  };

  await storage.setScanJob(job);

  await ctx.editMessageText(
    `📅 Scan schedule\n\n` +
    `Updated to: ${schedule.charAt(0).toUpperCase() + schedule.slice(1)}\n\n` +
    `Scans will run ${schedule === "paused" ? "only when triggered manually" : schedule}.`,
    { reply_markup: buildScheduleKeyboard(schedule) },
  );
});

export default composer;
