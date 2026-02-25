import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, startOfMonth, endOfMonth, eachDayOfInterval } from "date-fns";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { Task, DayStat } from "@shared/schema";

interface StatsViewProps {
  currentMonth: Date;
  onBack: () => void;
}

export default function StatsView({ currentMonth, onBack }: StatsViewProps) {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const startStr = format(monthStart, "yyyy-MM-dd");
  const endStr = format(monthEnd, "yyyy-MM-dd");

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/tasks", startStr, endStr],
    queryFn: async () => {
      const res = await fetch(`/api/tasks?startDate=${startStr}&endDate=${endStr}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: dayStatsData = [] } = useQuery<DayStat[]>({
    queryKey: ["/api/day-stats", startStr, endStr],
    queryFn: async () => {
      const res = await fetch(`/api/day-stats?startDate=${startStr}&endDate=${endStr}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const days = useMemo(
    () => eachDayOfInterval({ start: monthStart, end: monthEnd }),
    [monthStart.getTime(), monthEnd.getTime()]
  );

  const stats = useMemo(() => {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.completed).length;
    const overallProductivity = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const byPriority = { high: 0, medium: 0, low: 0 };
    const completedByPriority = { high: 0, medium: 0, low: 0 };
    tasks.forEach((t) => {
      const p = t.priority as keyof typeof byPriority;
      if (byPriority[p] !== undefined) {
        byPriority[p]++;
        if (t.completed) completedByPriority[p]++;
      }
    });

    let streak = 0;
    let maxStreak = 0;
    const tasksByDate: Record<string, Task[]> = {};
    tasks.forEach((t) => {
      if (!tasksByDate[t.date]) tasksByDate[t.date] = [];
      tasksByDate[t.date].push(t);
    });

    days.forEach((day) => {
      const dateStr = format(day, "yyyy-MM-dd");
      const dayTasks = tasksByDate[dateStr] || [];
      if (dayTasks.length > 0 && dayTasks.every((t) => t.completed)) {
        streak++;
        maxStreak = Math.max(maxStreak, streak);
      } else if (dayTasks.length > 0) {
        streak = 0;
      }
    });

    const daysWithTasks = Object.keys(tasksByDate).length;
    const perfectDays = Object.values(tasksByDate).filter(
      (dt) => dt.length > 0 && dt.every((t) => t.completed)
    ).length;

    return {
      totalTasks,
      completedTasks,
      overallProductivity,
      byPriority,
      completedByPriority,
      maxStreak,
      daysWithTasks,
      perfectDays,
    };
  }, [tasks, days]);

  return (
    <div className="min-h-screen bg-background transition-colors duration-300">
      <div className="max-w-lg mx-auto px-4 py-6">
        <header className="flex items-center gap-2 mb-6">
          <Button size="icon" variant="ghost" onClick={onBack} data-testid="button-stats-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold" data-testid="text-stats-title">
              Monthly Stats
            </h1>
            <p className="text-sm text-muted-foreground">
              {format(currentMonth, "MMMM yyyy")}
            </p>
          </div>
        </header>

        <div className="space-y-4">
          <div className="p-4 rounded-md bg-card border border-card-border">
            <h3 className="text-sm font-medium text-muted-foreground mb-2">Overall Productivity</h3>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-3xl font-bold" data-testid="text-overall-productivity">
                {stats.overallProductivity}%
              </span>
              <span className="text-sm text-muted-foreground">
                {stats.completedTasks}/{stats.totalTasks} tasks
              </span>
            </div>
            <Progress value={stats.overallProductivity} className="h-2.5" />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-md bg-card border border-card-border text-center">
              <div className="text-2xl font-bold" data-testid="text-max-streak">{stats.maxStreak}</div>
              <div className="text-xs text-muted-foreground">Best Streak</div>
            </div>
            <div className="p-3 rounded-md bg-card border border-card-border text-center">
              <div className="text-2xl font-bold" data-testid="text-days-with-tasks">{stats.daysWithTasks}</div>
              <div className="text-xs text-muted-foreground">Active Days</div>
            </div>
            <div className="p-3 rounded-md bg-card border border-card-border text-center">
              <div className="text-2xl font-bold" data-testid="text-perfect-days">{stats.perfectDays}</div>
              <div className="text-xs text-muted-foreground">Perfect Days</div>
            </div>
          </div>

          <div className="p-4 rounded-md bg-card border border-card-border">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">By Priority</h3>
            <div className="space-y-3">
              {(["high", "medium", "low"] as const).map((priority) => {
                const total = stats.byPriority[priority];
                const completed = stats.completedByPriority[priority];
                const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
                const colors = {
                  high: "text-red-600 dark:text-red-400",
                  medium: "text-yellow-600 dark:text-yellow-400",
                  low: "text-green-600 dark:text-green-400",
                };
                return (
                  <div key={priority}>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className={`text-sm font-medium capitalize ${colors[priority]}`}>
                        {priority}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {completed}/{total} ({pct}%)
                      </span>
                    </div>
                    <Progress value={pct} className="h-1.5" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
