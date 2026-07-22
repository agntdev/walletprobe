import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { inlineButton, inlineKeyboard } from "../toolkit/index.js";

const composer = new Composer<Ctx>();

composer.callbackQuery(/^rescan:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery({ text: "Rescan started" });
  const findingId = ctx.match[1];

  await ctx.editMessageText(
    `🔄 Rescan triggered\n\n` +
    `Re-scanning finding ${findingId}…\n` +
    `You'll receive an update when the scan completes.`,
    {
      reply_markup: inlineKeyboard([
        [inlineButton("⬅️ Back to reports", "reports:show")],
      ]),
    },
  );
});

export default composer;
