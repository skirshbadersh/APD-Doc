"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { MonthSelector } from "@/components/dashboard/month-selector";
import { StatsBar } from "@/components/dashboard/stats-bar";
import { WorkQueue } from "@/components/dashboard/work-queue";
import { Button } from "@/components/ui/button";
import { Loader2, Zap } from "lucide-react";
import toast from "react-hot-toast";
import { loadDashboardData, type DashboardData, type WorkQueueRow } from "@/lib/queries/dashboard";
import { useTranslation } from "@/lib/i18n/context";

export function DashboardClient({
  initialMonth,
  initialYear,
  initialData,
}: {
  initialMonth: number;
  initialYear: number;
  initialData: DashboardData;
}) {
  const { t } = useTranslation();
  const [month, setMonth] = useState(initialMonth); // 1-indexed
  const [year, setYear] = useState(initialYear);
  const [rows, setRows] = useState<WorkQueueRow[]>(initialData.rows);
  const [overdueCount, setOverdueCount] = useState(initialData.overdueCount);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  const fetchData = useCallback(async (m: number, y: number) => {
    setLoading(true);
    const data = await loadDashboardData(createClient(), m, y);
    setRows(data.rows);
    setOverdueCount(data.overdueCount);
    setLoading(false);
  }, []);

  // The server already loaded the current month. The only time the browser
  // needs to load on first view is when its local month differs from the
  // server's (e.g. late on the last day of a month in another time zone).
  useEffect(() => {
    const local = new Date();
    if (local.getMonth() + 1 !== initialMonth || local.getFullYear() !== initialYear) {
      handleMonthChange(local.getMonth() + 1, local.getFullYear());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleMonthChange(m: number, y: number) {
    setMonth(m);
    setYear(y);
    fetchData(m, y);
  }

  async function handleGenerateAll() {
    setGenerating(true);
    try {
      const res = await fetch("/api/notes/generate-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month, year }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(t("dashboard.generatedDrafts", { count: data.generated }));
      fetchData(month, year);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("dashboard.generateFailed"));
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("dashboard.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("dashboard.subtitle")}</p>
        </div>
        <div className="flex items-center gap-3">
          <MonthSelector month={month} year={year} onChange={handleMonthChange} />
          {rows.length > 0 && (
            <Button
              variant="outline"
              onClick={handleGenerateAll}
              disabled={generating}
            >
              {generating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Zap className="h-4 w-4 mr-2" />}
              {generating ? t("dashboard.generating") : t("dashboard.generateAllDrafts")}
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <StatsBar rows={rows} overdueCount={overdueCount} />
          <WorkQueue rows={rows} month={month} year={year} />
        </>
      )}
    </div>
  );
}
