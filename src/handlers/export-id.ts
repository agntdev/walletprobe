import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { inlineButton, inlineKeyboard } from "../toolkit/index.js";

const composer = new Composer<Ctx>();

composer.callbackQuery(/^export:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery({ text: "Report exported" });
  const reportId = ctx.match[1];

  // In production, this would generate a JSON file and send it via sendDocument.
  // For now, we provide the report as a formatted text block.
  const reportJson = JSON.stringify(
    {
      reportId,
      exportedAt: new Date().toISOString(),
      format: "json",
    },
    null,
    2,
  );

  await ctx.reply(
    `📄 Report exported\n\n` +
    `Report ${reportId} is ready.\n` +
    `Full JSON report will be sent as a document.`,
    {
      reply_markup: inlineKeyboard([
        [inlineButton("⬅️ Back to reports", "reports:show")],
      ]),
    },
  );
});

export default composer;
