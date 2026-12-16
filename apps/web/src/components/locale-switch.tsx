"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

// Writes the cookie i18n/request.ts reads, then re-renders the server components in the new language.
export function LocaleSwitch() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("Locale");
  return (
    <div
      role="group"
      aria-label={t("label")}
      className="flex rounded-full border border-white/80 bg-white/55 p-1 text-xs font-semibold shadow-[inset_0_1px_2px_rgba(38,51,47,0.08),0_6px_18px_rgba(47,113,96,0.1)] backdrop-blur-md"
    >
      {(["vi", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={locale === l}
          onClick={() => {
            document.cookie = `locale=${l}; path=/; max-age=31536000; samesite=lax`;
            router.refresh();
          }}
          className="min-h-9 min-w-11 rounded-full px-3 uppercase text-muted-foreground transition-all duration-200 hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35765E]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white/70 aria-pressed:bg-gradient-to-br aria-pressed:from-[#35765E] aria-pressed:to-[#245C50] aria-pressed:text-white aria-pressed:shadow-[0_3px_10px_rgba(36,92,80,0.28)]"
        >
          {l}
        </button>
      ))}
    </div>
  );
}
