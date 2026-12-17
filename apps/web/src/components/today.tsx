"use client";

import { dailySeries, localDay, rednessShare, streak, trendDirection, windowDays, ZONES } from "@skinsense/domain";
import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useReducer, useState, type ReactNode } from "react";
import { useAppHref } from "@/components/app-nav";
import { LoadState } from "@/components/load-state";
import { RoutineChecklist, type RoutineApi } from "@/components/routine-checklist";
import { Skeleton } from "@/components/ui/skeleton";
import { FLAT_TOLERANCE, type loadTrends, type TrendData } from "@/lib/trends";
import { ExportClinicalRecordModal } from "@/components/export-clinical-record-modal";
import { Stethoscope } from "lucide-react";

// The route binds these: Supabase-backed when signed in, generated sample data in the demo.
export type TodayApi = { loadTrends: typeof loadTrends; routine: RoutineApi };

// Canvas WebToday (1440) / PhoneToday (390): the night photo band, a labelled gradient until real photos exist.

const PHOTO =
  "bg-[radial-gradient(60%_50%_at_70%_18%,rgba(232,213,157,0.24),transparent_70%),radial-gradient(90%_70%_at_20%_70%,#DCEBE3,transparent_75%),linear-gradient(180deg,#EAF3ED,#F7F8F2)] md:bg-[radial-gradient(40%_55%_at_78%_18%,rgba(232,213,157,0.24),transparent_70%),radial-gradient(60%_80%_at_18%_75%,#DCEBE3,transparent_75%),linear-gradient(180deg,#EAF3ED,#F7F8F2)]";

const SCRIM =
  "bg-[linear-gradient(180deg,rgba(247,248,242,0.05),#F7F8F2)]";

const CARD =
  "rounded-3xl border border-[#D3DFD9] bg-white shadow-[0_8px_28px_rgba(36,92,80,0.07)]";

const GLASS =
  "rounded-3xl border border-white/80 bg-white/80 shadow-[0_12px_36px_rgba(36,92,80,0.10)] backdrop-blur-[18px]";

const LABEL =
  "text-[11px] font-semibold tracking-[0.12em] uppercase text-[#367565]";

const LINK =
  "flex min-h-11 items-center text-[13px] underline underline-offset-4";

function Band({ photo }: { photo: boolean }) {
  const t = useTranslations("Today");
if (!photo) return <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[360px] bg-[radial-gradient(ellipse_at_15%_10%,#DCEBE3_0%,transparent_55%),radial-gradient(ellipse_at_90%_10%,#F2E9C9_0%,transparent_50%),linear-gradient(135deg,#EAF3ED_0%,#F7F8F2_58%,#FEFFFC_100%)] md:h-[420px]" />;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[420px] md:h-[480px]">
      <div className={`absolute inset-0 ${PHOTO}`} />
      <svg className="absolute inset-0 size-full opacity-[0.22] mix-blend-overlay md:hidden">
        <filter id="today-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#today-grain)" />
      </svg>
      <div className={`absolute inset-0 ${SCRIM}`} />
    </div>
  );
}

function Frame({ photo, date, loading = false, children }: { photo: boolean; date?: string; loading?: boolean; children: ReactNode }) {
  const t = useTranslations("Today");
  const tc = useTranslations("Common");
  return (
    <div className="relative flex flex-1 flex-col motion-safe:animate-in fade-in">
      <Band photo={photo} />
      <div className="relative mx-auto flex w-full max-w-[1240px] flex-1 flex-col gap-4 px-[18px] pt-10 pb-24 md:gap-5 md:px-8 md:pt-12 md:pb-14 xl:px-10" role={loading ? "status" : undefined}>
        <header className="flex flex-col gap-0.5 px-1 pb-[18px] md:px-0 md:pb-6">
          <span className="min-h-[17px] text-[11.5px] font-medium tracking-[0.14em] uppercase">{date}</span>
          <h1 className="font-display text-[54px] leading-[60px] font-light text-[#20352F]">{t("title")}</h1>
          {loading && <span className="pt-1.5 text-[13px] font-light text-muted-foreground">{tc("loading")}</span>}
        </header>
        {children}
      </div>
    </div>
  );
}

function StreakCard({ title, days, today, success = false }: { title: string; days: Set<string>; today: string; success?: boolean }) {
  const t = useTranslations("Today");
  const count = streak(days, today);
  
return (
  <div
    className={`flex flex-col px-[18px] py-3.5 md:min-h-[176px] md:justify-between md:px-[22px] md:py-[18px] rounded-3xl border shadow-[0_8px_28px_rgba(36,92,80,0.08)] transition-all duration-200 hover:-translate-y-1 ${
      success
        ? "border-[#BFDCCF] bg-gradient-to-br from-[#E3EFE9] to-[#D5EAE0]"
        : "border-[#D8E2DA] bg-gradient-to-br from-[#FEFFFC] to-[#EAF2EC]"
    }`}
  >
    <h2 className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#367565]">
      {title}
    </h2>

    <p className="font-display text-[52px] leading-[1.15] font-light text-[#245C50]">
      {count}
      <span className="font-sans text-[13px] font-medium whitespace-nowrap text-[#61776C]">
        {" "}{t("nights", { count })}
      </span>
    </p>
  </div>
);

}

// Canvas WebLoading / AndroidLoading: blocks the size of the real cards so nothing jumps when data lands.
const BLOCK = "rounded-2xl bg-foreground/7 motion-reduce:animate-none";
function Loading() {
  return (
    <div className="flex flex-col gap-3 md:grid md:grid-cols-12 md:gap-4">
      <Skeleton className={`h-[196px] md:col-span-7 md:h-44 ${BLOCK}`} />
      <div className="grid grid-cols-2 gap-3 md:col-span-12 md:gap-4">
        <Skeleton className={`h-[100px] md:h-44 ${BLOCK}`} />
        <Skeleton className={`h-[100px] md:h-44 ${BLOCK}`} />
      </div>
      <Skeleton className={`flex flex-col gap-[18px] px-5 py-[22px] md:col-span-5 md:h-[300px] ${BLOCK} bg-foreground/5`}>
        {["56%", "80%", "68%", "74%"].map((width, i) => (
          <span key={width} className={`block rounded-lg md:hidden ${i === 0 ? "h-3.5 bg-foreground/9" : "h-2.5 bg-foreground/7"}`} style={{ width }} />
        ))}
      </Skeleton>
      <Skeleton className={`hidden md:col-span-7 md:block md:h-[300px] ${BLOCK} bg-foreground/5`} />
    </div>
  );
}

export function Today({ api }: { api: TodayApi }) {
  const t = useTranslations("Today");
  const tt = useTranslations("Trends");
  const tc = useTranslations("Capture");
  const format = useFormatter();
  const appHref = useAppHref();
  // Set after mount: the server's "today" would mismatch the visitor's on hydration.
  const [today, setToday] = useState<string>();
  const [data, setData] = useState<TrendData | null>(); // undefined loading, null failed
  const [attempt, retry] = useReducer((n: number) => n + 1, 0);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((res) => {
        if (res.authenticated && res.user?.role) {
          setUserRole(res.user.role);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => setToday(localDay(new Date())), []);
  useEffect(() => {
    if (!today) return;
    let cancelled = false;
    // 90 days in one load: the streaks and the 7-day directions both derive from it.
    api.loadTrends(windowDays(90, today)[0]).then(
      (loaded) => !cancelled && setData(loaded),
      () => !cancelled && setData(null),
    );
    return () => {
      cancelled = true;
    };
  }, [api, today, attempt]);

  const date = today && format.dateTime(new Date(today), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

  if (data === undefined || !today) {
    return (
      <Frame photo={false} date={date} loading>
        <Loading />
      </Frame>
    );
  }
  if (data === null) {
    return (
      <Frame photo={false} date={date}>
        <LoadState failed onRetry={() => { setData(undefined); retry(); }} />
      </Frame>
    );
  }

  const photoDay = new Map(data.photos.map((p) => [p.id, localDay(new Date(p.taken_at))]));
  const last = data.photos.at(-1);
  const tonight = last !== undefined && photoDay.get(last.id) === today;
  const week = windowDays(7, today);
  // ponytail: every Photo counts as camera-sourced until gallery import (spec row 25) adds photos.source.
  const captureDays = new Set(photoDay.values());
  const routineDays = new Set(data.entries.filter((e) => e.completed_labels.length > 0).map((e) => e.night));
  const latest = last ? data.readings.filter((r) => r.photo_id === last.id) : [];

  return (
    <Frame photo={last !== undefined} date={date}>
      {userRole === "specialist" && (
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-emerald-600/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-950 dark:text-emerald-100 shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="flex size-2 rounded-full bg-emerald-600 animate-pulse shrink-0" />
            <span>
              Bác sĩ đang xem giao diện <strong>Soi Da AI (Trang chủ)</strong>. Bệnh án bệnh nhân gửi về được quản lý tại Cổng Bác sĩ.
            </span>
          </div>
          <Link
            href="/specialist"
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl bg-[#2F7160] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#234835] transition"
          >
            <Stethoscope className="size-3.5" />
            <span>Mở Cổng Bác sĩ Chuyên khoa</span>
          </Link>
        </div>
      )}

      {userRole === "admin" && (
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-purple-600/30 bg-purple-500/10 p-3.5 text-xs text-purple-950 dark:text-purple-100 shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="flex size-2 rounded-full bg-purple-600 animate-pulse shrink-0" />
            <span>
              Super Admin đang xem giao diện <strong>Soi Da AI (Trang chủ)</strong>.
            </span>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl bg-purple-800 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-purple-900 transition"
          >
            👉 Mở Bảng Quản Trị
          </Link>
        </div>
      )}

      <div className="flex flex-col gap-4 md:grid md:grid-cols-12 md:items-start md:gap-5">
        <section className={`flex flex-col gap-4 rounded-3xl border p-5 shadow-[0_14px_36px_rgba(92,76,160,0.14)] md:col-span-12 md:gap-[18px] md:p-7 ${last ? GLASS : "border-[#C8D9D2] bg-white"}`}>
          <div className="flex flex-col gap-1.5">
            <h2 className={`font-display text-[28px] leading-[1.2] font-normal text-[#20352F]`}>{tonight ? t("tonightSaved") : t("noTonight")}</h2>
            <p className={`font-light text-[#66716D] ${last ? "text-[13px]" : "text-[13.5px] leading-normal md:text-sm"}`}>
              {last
                ? t("last", {
                    when: format.dateTime(new Date(last.taken_at), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
                    count: data.spots.filter((s) => s.photo_id === last.id).length,
                  })
                : t("noPhoto")}
            </p>
          </div>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4 flex-wrap">
            <Link
              href={appHref("/capture")}
              className="flex h-[52px] items-center justify-center gap-2.5 rounded-xl bg-[#FF897A] text-[15px] font-semibold text-[#542B2B] shadow-[0_7px_20px_rgba(255,137,122,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FF7668] hover:shadow-[0_12px_26px_rgba(255,137,122,0.34)] active:translate-y-0 active:scale-[0.99] md:h-12 md:px-6"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <rect x="3" y="7" width="18" height="13" rx="2.5" />
                <path d="M8 7l1.6-2.5h4.8L16 7" />
                <circle cx="12" cy="13.2" r="3.4" />
              </svg>
              {tonight ? t("captureAnother") : t("captureTonight")}
            </Link>

            <button
              type="button"
              onClick={() => setIsExportModalOpen(true)}
              className="flex h-[52px] items-center justify-center gap-2 rounded-xl border border-[#B8CEC5] bg-white px-4 text-[14px] font-semibold text-[#245C50] shadow-[0_4px_14px_rgba(50,40,100,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/25 active:translate-y-0 md:h-12 cursor-pointer"
            >
              <Stethoscope className="size-4.5" />
              <span>{t("exportRecord")}</span>
            </button>

            {last && (
              <Link href={appHref(`/spots/${last.id}`)} className="flex min-h-11 items-center text-sm underline underline-offset-4">
                {t("markSpots")}
              </Link>
            )}
          </div>
        </section>

        <div className="grid grid-cols-2 gap-3 md:col-span-12 md:gap-4">
          <StreakCard title={t("captureStreak")} days={captureDays} today={today} />
          <StreakCard title={t("routineStreak")} days={routineDays} today={today} success />
        </div>

        <section className="today-routine-panel rounded-3xl border border-[#C9DAD3] bg-white p-3 md:p-5 shadow-[0_8px_28px_rgba(118,103,200,0.08)] md:col-span-12">
          <RoutineChecklist api={api.routine} embedded />
        </section>

        <section className="rounded-3xl border border-[#C9DAD3] bg-white p-5 shadow-[0_8px_24px_rgba(36,92,80,0.06)] md:col-span-12 md:flex md:items-center md:justify-between md:px-7 md:py-6">
          <div className="space-y-1">
            <h2 className="font-display text-[26px] leading-tight text-[#20352F]">Chọn cho da bạn</h2>
            <p className="text-sm text-[#6B7771]">Khám phá sản phẩm chăm sóc da tại cửa hàng SkinSense.</p>
          </div>
          <Link href="/shop" className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-[#245C50] px-5 text-sm font-semibold text-[#245C50] transition hover:bg-[#E3EFE9] md:mt-0">
            Xem cửa hàng <span aria-hidden className="ml-2">→</span>
          </Link>
        </section>

        {last && (
          <section className={`flex flex-col rounded-3xl border border-[#C9DAD3] bg-white px-5 pt-1.5 pb-3 shadow-[0_8px_28px_rgba(118,103,200,0.08)] md:col-span-12 md:px-6 md:pt-2 md:pb-3.5`}>
            <div className="flex items-center justify-between">
              <h2 className={LABEL}>{t("redness7")}</h2>
              <Link href={appHref("/trends")} className={LINK}>
                {t("trends")}
              </Link>
            </div>
            {ZONES.map((zone) => {
              const reading = latest.find((r) => r.zone === zone);
              const series = dailySeries(
                week,
                data.readings.filter((r) => r.zone === zone).map((r) => ({ day: photoDay.get(r.photo_id)!, value: r.redness })),
              );
              const direction = trendDirection(series, FLAT_TOLERANCE);
              const good = direction === "down";
              return (
                <div
                  key={zone}
                  className="relative grid h-[42px] grid-cols-[minmax(0,1fr)_56px_108px] items-center border-t border-border text-[15px] font-light last:border-b md:h-11 md:grid-cols-[minmax(0,1fr)_80px_140px]"
                >
                  {/* DESIGN.md zone bar: the hairline under the row is the track, filled to the zone's share of tonight's highest reading. */}
                  {reading && (
                    <span aria-hidden className={`absolute -bottom-px left-0 h-px ${good ? "bg-success" : "bg-foreground"}`} style={{ width: `${rednessShare(reading.redness, latest.map((r) => r.redness)) * 100}%` }} />
                  )}
                  <span>{tc(`zones.${zone}`)}</span>
                  <span className="text-right font-display text-[22px]">{reading ? reading.redness.toFixed(1) : "—"}</span>
                  <span className={`text-right text-xs font-medium ${good ? "text-success" : "text-muted-foreground"}`}>{direction ? tt(direction) : "—"}</span>
                </div>
              );
            })}
          </section>
        )}
      </div>

      <ExportClinicalRecordModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        defaultSkinPhotoUrl={last?.storage_path.startsWith("http") ? last.storage_path : undefined}
        defaultSpotsCount={last ? data.spots.filter((s) => s.photo_id === last.id).length : undefined}
      />
    </Frame>
  );
}
