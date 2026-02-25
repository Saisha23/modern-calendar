import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2, ArrowUpToLine, ChevronDown } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Task } from "@shared/schema";

interface TaskItemProps {
  task: Task;
  onToggleComplete: () => void;
  onDelete: () => void;
  onUpdatePriority: (priority: string) => void;
  onMoveToTop: () => void;
}

const priorityColors: Record<string, string> = {
  high: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  medium: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  low: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
};

export default function TaskItem({
  task,
  onToggleComplete,
  onDelete,
  onUpdatePriority,
  onMoveToTop,
}: TaskItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`
        task-enter flex items-center gap-2 p-3 rounded-md
        bg-card border border-card-border
        transition-all duration-200
        ${isDragging ? "opacity-50 shadow-lg" : ""}
        ${task.completed ? "opacity-60" : ""}
      `}
      data-testid={`task-item-${task.id}`}
    >
      <button
        className="cursor-grab active:cursor-grabbing text-muted-foreground/50 flex-shrink-0"
        {...attributes}
        {...listeners}
        data-testid={`button-drag-${task.id}`}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <Checkbox
        checked={task.completed}
        onCheckedChange={onToggleComplete}
        className="flex-shrink-0"
        data-testid={`checkbox-task-${task.id}`}
      />

      <span
        className={`flex-1 text-sm transition-all duration-200 ${
          task.completed
            ? "line-through text-muted-foreground opacity-70 decoration-muted-foreground"
            : "text-foreground"
        }`}
        data-testid={`text-task-${task.id}`}
      >
        {task.text}
      </span>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Badge
            className={`text-xs cursor-pointer no-default-active-elevate ${priorityColors[task.priority]}`}
            data-testid={`badge-priority-${task.id}`}
          >
            {task.priority}
            <ChevronDown className="h-3 w-3 ml-0.5" />
          </Badge>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onClick={() => onUpdatePriority("high")} data-testid={`button-priority-high-${task.id}`}>
            <span className="w-2 h-2 rounded-full bg-red-500 mr-2" /> High
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onUpdatePriority("medium")} data-testid={`button-priority-medium-${task.id}`}>
            <span className="w-2 h-2 rounded-full bg-yellow-500 mr-2" /> Medium
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onUpdatePriority("low")} data-testid={`button-priority-low-${task.id}`}>
            <span className="w-2 h-2 rounded-full bg-green-500 mr-2" /> Low
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Button
        size="icon"
        variant="ghost"
        onClick={onMoveToTop}
        className="flex-shrink-0 h-7 w-7"
        data-testid={`button-move-top-${task.id}`}
      >
        <ArrowUpToLine className="h-3.5 w-3.5" />
      </Button>

      <Button
        size="icon"
        variant="ghost"
        onClick={onDelete}
        className="flex-shrink-0 h-7 w-7 text-destructive"
        data-testid={`button-delete-${task.id}`}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
