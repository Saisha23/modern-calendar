import { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useTheme } from "@/hooks/use-theme";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import Confetti from "react-confetti";
import {
  ArrowLeft,
  Plus,
  Star,
  StarOff,
  Moon,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Task, DayStat } from "@shared/schema";
import TaskItem from "@/components/task-item";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

interface DayViewProps {
  date: Date;
  onBack: () => void;
}

export default function DayView({ date, onBack }: DayViewProps) {
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const [newTaskText, setNewTaskText] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState<string>("medium");
  const [showConfetti, setShowConfetti] = useState(false);
  const prevCompletionRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const dateStr = format(date, "yyyy-MM-dd");

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks", "date", dateStr],
    queryFn: async () => {
      const res = await fetch(`/api/tasks?date=${dateStr}`);
      if (!res.ok) throw new Error("Failed to fetch tasks");
      return res.json();
    },
  });

  const { data: dayStat } = useQuery<DayStat>({
    queryKey: ["/api/day-stats", dateStr],
    queryFn: async () => {
      const res = await fetch(`/api/day-stats/${dateStr}`);
      if (!res.ok) throw new Error("Failed to fetch day stat");
      return res.json();
    },
  });

  const sortedTasks = useMemo(() => {
    const incomplete = tasks.filter((t) => !t.completed).sort((a, b) => a.order - b.order);
    const completed = tasks.filter((t) => t.completed).sort((a, b) => a.order - b.order);
    return [...incomplete, ...completed];
  }, [tasks]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const productivity = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const allComplete = totalTasks > 0 && completedTasks === totalTasks;

  useEffect(() => {
    if (allComplete && !prevCompletionRef.current && totalTasks > 0) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 4000);
    }
    prevCompletionRef.current = allComplete;
  }, [allComplete, totalTasks]);

  const invalidateTasks = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
    queryClient.refetchQueries({ queryKey: ["/api/tasks"] });
  };

  const createMutation = useMutation({
    mutationFn: async (task: { text: string; date: string; priority: string }) => {
      const res = await apiRequest("POST", "/api/tasks", task);
      return res.json();
    },
    onSuccess: () => {
      invalidateTasks();
      setNewTaskText("");
      setNewTaskPriority("medium");
      inputRef.current?.focus();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...updates }: { id: number; [key: string]: any }) => {
      const res = await apiRequest("PATCH", `/api/tasks/${id}`, updates);
      return res.json();
    },
    onSuccess: () => {
      invalidateTasks();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/tasks/${id}`);
    },
    onSuccess: () => {
      invalidateTasks();
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (reorders: { id: number; order: number }[]) => {
      await apiRequest("POST", "/api/tasks/reorder", { tasks: reorders });
    },
    onSuccess: () => {
      invalidateTasks();
    },
  });

  const toggleImportantMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PUT", `/api/day-stats/${dateStr}`, {
        isImportant: !dayStat?.isImportant,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/day-stats"] });
    },
  });

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    createMutation.mutate({
      text: newTaskText.trim(),
      date: dateStr,
      priority: newTaskPriority,
    });
  };

  const handleToggleComplete = (task: Task) => {
    const nowCompleted = !task.completed;
    
    // Optimistic update
    queryClient.setQueryData(["/api/tasks", "date", dateStr], (old: Task[] | undefined) => {
      if (!old) return old;
      return old.map(t => t.id === task.id ? { ...t, completed: nowCompleted } : t);
    });

    updateMutation.mutate(
      {
        id: task.id,
        completed: nowCompleted,
        completedAt: nowCompleted ? new Date().toISOString() : null,
      },
      {
        onSuccess: () => {
          if (nowCompleted) {
            toast({
              title: "Task completed",
              description: task.text,
              action: (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    handleToggleComplete({ ...task, completed: true });
                  }}
                  data-testid="button-undo"
                >
                  Undo
                </Button>
              ),
              duration: 3000,
            });
          }
        },
        onError: () => {
          // Rollback on error
          queryClient.invalidateQueries({ queryKey: ["/api/tasks", "date", dateStr] });
          toast({
            title: "Error",
            description: "Failed to update task",
            variant: "destructive",
          });
        }
      }
    );
  };

  const handleDeleteTask = (id: number) => {
    deleteMutation.mutate(id);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sortedTasks.findIndex((t) => t.id === active.id);
    const newIndex = sortedTasks.findIndex((t) => t.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = [...sortedTasks];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);

    const reorders = reordered.map((t, i) => ({ id: t.id, order: i }));
    reorderMutation.mutate(reorders);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  return (
    <div className="min-h-screen bg-background transition-colors duration-300">
      {showConfetti && <Confetti recycle={false} numberOfPieces={300} />}

      <div className="max-w-lg mx-auto px-4 py-6">
        <header className="flex items-center justify-between gap-2 mb-6">
          <div className="flex items-center gap-2">
            <Button size="icon" variant="ghost" onClick={onBack} data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-bold" data-testid="text-day-title">
                {format(date, "EEEE, MMMM d")}
              </h1>
              <p className="text-sm text-muted-foreground">
                {format(date, "yyyy")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => toggleImportantMutation.mutate()}
              data-testid="button-toggle-important"
            >
              {dayStat?.isImportant ? (
                <Star className="h-5 w-5 fill-current text-primary dark:text-foreground" />
              ) : (
                <StarOff className="h-5 w-5" />
              )}
            </Button>
            <Button size="icon" variant="ghost" onClick={toggleTheme} data-testid="button-theme-toggle">
              {theme === "light" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </Button>
          </div>
        </header>

        <div className="mb-6 p-4 rounded-md bg-card border border-card-border">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-sm font-medium text-muted-foreground">
              Productivity
            </span>
            <span className="text-2xl font-bold" data-testid="text-productivity-score">
              {productivity}%
            </span>
          </div>
          <Progress
            value={productivity}
            className="h-2.5"
            data-testid="progress-productivity"
          />
          <p className="text-xs text-muted-foreground mt-2" data-testid="text-task-count">
            {completedTasks} of {totalTasks} tasks completed
          </p>
          {allComplete && totalTasks > 0 && (
            <p className="text-sm font-medium mt-2 text-center" data-testid="text-all-complete">
              You finished everything today!
            </p>
          )}
        </div>

        <form onSubmit={handleAddTask} className="flex items-center gap-2 mb-4">
          <Input
            ref={inputRef}
            type="text"
            placeholder="Add a new task..."
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            data-testid="input-new-task"
          />
          <Select value={newTaskPriority} onValueChange={setNewTaskPriority}>
            <SelectTrigger className="w-28" data-testid="select-priority">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="submit"
            disabled={createMutation.isPending || !newTaskText.trim()}
            data-testid="button-add-task"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add
          </Button>
        </form>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-md bg-muted animate-pulse" />
            ))}
          </div>
        ) : sortedTasks.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-lg font-medium">No tasks yet</p>
            <p className="text-sm mt-1">Add your first task above</p>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={sortedTasks.map((t) => t.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2">
                {sortedTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggleComplete={() => handleToggleComplete(task)}
                    onDelete={() => handleDeleteTask(task.id)}
                    onUpdatePriority={(priority) =>
                      updateMutation.mutate({ id: task.id, priority })
                    }
                    onMoveToTop={() => {
                      const reorders = sortedTasks.map((t, i) => ({
                        id: t.id,
                        order: t.id === task.id ? -1 : i,
                      }));
                      reorderMutation.mutate(reorders);
                    }}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  );
}
