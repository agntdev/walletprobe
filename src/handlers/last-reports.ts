import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { inlineButton, inlineKeyboard } from "../toolkit/index.js";
import { getDomainStorage } from "../bot.js";

const composer = new Composer<Ctx>();

composer.command("last_reports", async (ctx) => {
  const storage = getDomainStorage();
  const reports = await storage.listReports(ctx.chat!.id);

  if (reports.length === 0) {
    await ctx.reply(
      `📊 Vulnerability reports\n\n` +
      `No reports yet. Reports are generated when scans find issues.\n` +
      `Set up a schedule and targets to start scanning.`,
      { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]) },
    );
    return;
  }

  const rows = reports.slice(0, 5).map((report) => {
    const short = report.findingsSummary.slice(0, 40);
    return [inlineButton(short, `report:detail:${report.id}`)];
  });
  rows.push([inlineButton("⬅️ Back to menu", "menu:main")]);

  await ctx.reply(
    `📊 Vulnerability reports\n\n` +
    `${reports.length} report(s) available:`,
    { reply_markup: inlineKeyboard(rows) },
  );
});

composer.callbackQuery("reports:show", async (ctx) => {
  await ctx.answerCallbackQuery();
  const storage = getDomainStorage();
  const reports = await storage.listReports(ctx.chat!.id);

  if (reports.length === 0) {
    await ctx.editMessageText(
      `📊 Vulnerability reports\n\n` +
      `No reports yet. Reports are generated when scans find issues.\n` +
      `Set up a schedule and targets to start scanning.`,
      { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]) },
    );
    return;
  }

  const rows = reports.slice(0, 5).map((report) => {
    const short = report.findingsSummary.slice(0, 40);
    return [inlineButton(short, `report:detail:${report.id}`)];
  });
  rows.push([inlineButton("⬅️ Back to menu", "menu:main")]);

  await ctx.editMessageText(
    `📊 Vulnerability reports\n\n` +
    `${reports.length} report(s) available:`,
    { reply_markup: inlineKeyboard(rows) },
  );
});

composer.callbackQuery(/^report:detail:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const reportId = ctx.match[1];
  const storage = getDomainStorage();
  const report = await storage.getReport(ctx.chat!.id, reportId);

  if (!report) {
    await ctx.reply(`Report not found.`);
    return;
  }

  const findingsText = report.findings
    .map((f) => `• [${f.severity.toUpperCase()}] ${f.description}`)
    .join("\n");

  const actionsText = report.recommendedActions
    .map((a) => `• ${a}`)
    .join("\n");

  await ctx.editMessageText(
    `📊 Report: ${report.findingsSummary}\n\n` +
    `Findings:\n${findingsText}\n\n` +
    `Recommended actions:\n${actionsText}`,
    {
      reply_markup: inlineKeyboard([
        [
          inlineButton("🔄 Rescan", `rescan:${reportId}`),
          inlineButton("📄 Export", `export:${reportId}`),
        ],
        [inlineButton("⬅️ Back to reports", "reports:show")],
      ]),
    },
  );
});

export default composer;
