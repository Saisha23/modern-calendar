import { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useTheme } from "@/hooks/use-theme";
import { useToast } from "@/hooks/use-toast";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameDay,
  isSameMonth,
  isToday,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  getDay,
} from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun,
  MoreVertical,
  Download,
  BarChart3,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Task, DayStat } from "@shared/schema";
import DayView from "@/components/day-view";
import StatsView from "@/components/stats-view";

export default function Home() {
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showStats, setShowStats] = useState(false);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);

  const calendarDays = useMemo(
    () => eachDayOfInterval({ start: calendarStart, end: calendarEnd }),
    [calendarStart.getTime(), calendarEnd.getTime()]
  );

  const startStr = format(monthStart, "yyyy-MM-dd");
  const endStr = format(monthEnd, "yyyy-MM-dd");

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/tasks", startStr, endStr],
    queryFn: async () => {
      const res = await fetch(`/api/tasks?startDate=${startStr}&endDate=${endStr}`);
      if (!res.ok) throw new Error("Failed to fetch tasks");
      return res.json();
    },
  });

  const { data: dayStatsData = [] } = useQuery<DayStat[]>({
    queryKey: ["/api/day-stats", startStr, endStr],
    queryFn: async () => {
      const res = await fetch(`/api/day-stats?startDate=${startStr}&endDate=${endStr}`);
      if (!res.ok) throw new Error("Failed to fetch day stats");
      return res.json();
    },
  });

  const tasksByDate = useMemo(() => {
    const map: Record<string, Task[]> = {};
    tasks.forEach((t) => {
      if (!map[t.date]) map[t.date] = [];
      map[t.date].push(t);
    });
    return map;
  }, [tasks]);

  const dayStatsMap = useMemo(() => {
    const map: Record<string, DayStat> = {};
    dayStatsData.forEach((s) => {
      map[s.date] = s;
    });
    return map;
  }, [dayStatsData]);

  const getProductivity = useCallback(
    (dateStr: string) => {
      const dateTasks = tasksByDate[dateStr] || [];
      if (dateTasks.length === 0) return -1;
      const completed = dateTasks.filter((t) => t.completed).length;
      return Math.round((completed / dateTasks.length) * 100);
    },
    [tasksByDate]
  );

  const handleExport = async () => {
    try {
      const res = await fetch(`/api/export?startDate=${startStr}&endDate=${endStr}`);
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `planner-export-${format(currentMonth, "yyyy-MM")}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: "Data exported successfully" });
    } catch {
      toast({ title: "Export failed", variant: "destructive" });
    }
  };

  if (showStats) {
    return (
      <StatsView
        currentMonth={currentMonth}
        onBack={() => setShowStats(false)}
      />
    );
  }

  if (selectedDate) {
    return (
      <DayView
        date={selectedDate}
        onBack={() => setSelectedDate(null)}
      />
    );
  }

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="min-h-screen bg-background transition-colors duration-300">
      <div className="max-w-lg mx-auto px-4 py-6">
        <header className="flex items-center justify-between gap-2 mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight" data-testid="text-app-title">
              Planner
            </h1>
            <p className="text-sm text-muted-foreground">
              {format(currentMonth, "MMMM yyyy")}
            </p>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost" data-testid="button-menu">
                <MoreVertical className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={toggleTheme} data-testid="button-toggle-theme">
                {theme === "light" ? (
                  <Moon className="h-4 w-4 mr-2" />
                ) : (
                  <Sun className="h-4 w-4 mr-2" />
                )}
                {theme === "light" ? "Dark Mode" : "Light Mode"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowStats(true)} data-testid="button-view-stats">
                <BarChart3 className="h-4 w-4 mr-2" />
                View Stats
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExport} data-testid="button-export">
                <Download className="h-4 w-4 mr-2" />
                Export Data
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <div className="flex items-center justify-between gap-2 mb-4">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            data-testid="button-prev-month"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <h2 className="text-lg font-semibold">
            {format(currentMonth, "MMMM yyyy")}
          </h2>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            data-testid="button-next-month"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-2">
          {weekDays.map((day) => (
            <div
              key={day}
              className="text-center text-xs font-medium text-muted-foreground py-2"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day) => {
            const dateStr = format(day, "yyyy-MM-dd");
            const productivity = getProductivity(dateStr);
            const stat = dayStatsMap[dateStr];
            const isImportant = stat?.isImportant;
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const today = isToday(day);
            const hasTasks = (tasksByDate[dateStr] || []).length > 0;
            const isComplete = productivity === 100;
            const isHighProd = productivity >= 80 && productivity < 100;

            return (
              <button
                key={dateStr}
                onClick={() => setSelectedDate(day)}
                data-testid={`button-date-${dateStr}`}
                className={`
                  relative flex items-center justify-center
                  aspect-square rounded-md text-sm font-medium
                  transition-all duration-200
                  hover-elevate
                  ${!isCurrentMonth ? "text-muted-foreground/40" : ""}
                  ${today && !isImportant ? "bg-primary text-primary-foreground font-bold" : ""}
                  ${isImportant && theme === "light" ? "bg-primary text-primary-foreground" : ""}
                  ${isImportant && theme === "dark" ? "bg-foreground text-background" : ""}
                  ${isHighProd ? "ring-2 ring-primary/40" : ""}
                  ${isComplete ? "ring-2 ring-green-500/60 dark:ring-green-400/60" : ""}
                `}
              >
                {format(day, "d")}
                {hasTasks && !isImportant && !today && (
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary dark:bg-foreground/60" />
                )}
                {isComplete && (
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 dark:bg-green-400 flex items-center justify-center">
                    <svg className="w-1.5 h-1.5 text-white" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="3">
                      <path d="M2 6l3 3 5-5" />
                    </svg>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-primary dark:bg-foreground" />
            Important
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full ring-2 ring-primary/40 dark:ring-foreground/40" />
            80%+
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500 dark:bg-green-400" />
            Complete
          </span>
        </div>
      </div>
    </div>
  );
}
