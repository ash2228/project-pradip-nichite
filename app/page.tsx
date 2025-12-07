"use client"

import React, { useState, useEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
  TouchSensor,
  defaultDropAnimationSideEffects,
  DropAnimation,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Plus,
  Trash2,
  GripVertical,
  Search,
  Moon,
  Sun,
  X,
  AlertCircle,
  Clock,
  CheckCircle2,
  Layout,
  MoreHorizontal,
  Edit2,
  Check
} from "lucide-react";

// --- Types ---

type Priority = "low" | "medium" | "high";

type Task = {
  id: string;
  columnId: string;
  content: string;
  description?: string;
  priority: Priority;
};

type Column = {
  id: string;
  title: string;
};

// --- Constants & Utilities ---

const generateId = () => Math.floor(Math.random() * 10001).toString();

const defaultCols: Column[] = [
  { id: "todo", title: "To Do" },
  { id: "doing", title: "In Progress" },
  { id: "done", title: "Done" },
];

const defaultTasks: Task[] = [
  { id: "1", columnId: "todo", content: "Research competitors", description: "Analyze top 3 competitors in the market.", priority: "high" },
  { id: "2", columnId: "doing", content: "Design system", description: "Create a color palette and typography scale.", priority: "medium" },
  { id: "3", columnId: "done", content: "Setup project", description: "Initialize Next.js and Tailwind.", priority: "low" },
];

const PriorityBadge = ({ priority }: { priority: Priority }) => {
  const styles = {
    low: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    medium: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    high: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
  };

  const icons = {
    low: <CheckCircle2 className="w-3 h-3 mr-1" />,
    medium: <Clock className="w-3 h-3 mr-1" />,
    high: <AlertCircle className="w-3 h-3 mr-1" />,
  };

  return (
    <span className={`text-xs px-2 py-0.5 rounded-full flex items-center font-medium w-fit ${styles[priority]}`}>
      {icons[priority]}
      {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </span>
  );
};

// --- Components ---

// 1. Task Card
interface TaskCardProps {
  task: Task;
  deleteTask: (id: string) => void;
  updateTask: (id: string, content: string, description: string, priority: Priority) => void;
  onClick: () => void;
}

const TaskCard = ({ task, deleteTask, onClick }: TaskCardProps) => {
  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: "Task",
      task,
    },
    disabled: false,
  });

  const style = {
    transition,
    transform: CSS.Transform.toString(transform),
  };

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="opacity-30 bg-gray-50 dark:bg-gray-800 p-4 h-[120px] min-h-[120px] items-center flex text-left rounded-xl border-2 border-indigo-500 cursor-grab relative"
      />
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className="bg-white dark:bg-gray-800 p-4 h-[120px] min-h-[120px] items-start flex flex-col text-left rounded-xl hover:ring-2 hover:ring-indigo-500 hover:ring-inset cursor-grab relative group shadow-sm transition-shadow hover:shadow-md border border-gray-200 dark:border-gray-700"
    >
      <div className="flex justify-between items-start w-full mb-2">
        <PriorityBadge priority={task.priority} />
        <button
          onClick={(e) => {
            e.stopPropagation();
            deleteTask(task.id);
          }}
          className="stroke-gray-400 hover:stroke-rose-500 bg-transparent hover:bg-rose-50 dark:hover:bg-rose-900/20 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <p className="font-semibold text-gray-800 dark:text-gray-100 line-clamp-1 w-full">
        {task.content}
      </p>
      {task.description && (
        <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 mt-1 w-full">
          {task.description}
        </p>
      )}
    </div>
  );
};

// 2. Column Container
interface ColumnContainerProps {
  column: Column;
  deleteColumn: (id: string) => void;
  updateColumn: (id: string, title: string) => void;
  createTask: (columnId: string) => void;
  tasks: Task[];
  deleteTask: (id: string) => void;
  updateTask: (id: string, content: string, description: string, priority: Priority) => void;
  onTaskClick: (task: Task) => void;
}

const ColumnContainer = (props: ColumnContainerProps) => {
  const { column, deleteTask, updateTask, createTask, tasks, onTaskClick, updateColumn, deleteColumn } = props;
  const [editMode, setEditMode] = useState(false);
  const [title, setTitle] = useState(column.title);

  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: column.id,
    data: {
      type: "Column",
      column,
    },
    disabled: editMode, // Disable drag when editing title
  });

  const style = {
    transition,
    transform: CSS.Transform.toString(transform),
  };

  const tasksIds = useMemo(() => tasks.map((task) => task.id), [tasks]);

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="bg-gray-100 dark:bg-gray-800/50 w-[350px] h-[500px] max-h-[500px] rounded-xl flex flex-col opacity-40 border-2 border-indigo-500"
      ></div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-gray-100 dark:bg-gray-900 w-[350px] h-[600px] max-h-[75vh] rounded-xl flex flex-col border border-gray-200 dark:border-gray-800 shadow-sm"
    >
      {/* Column Header */}
      <div
        {...attributes}
        {...listeners}
        className="p-4 cursor-grab flex items-center justify-between border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-t-xl group"
      >
        <div className="flex gap-2 items-center flex-grow overflow-hidden">
          <div className="flex-shrink-0 bg-gray-200 dark:bg-gray-800 text-sm font-bold rounded-full w-6 h-6 flex items-center justify-center text-gray-600 dark:text-gray-300">
            {tasks.length}
          </div>

          {editMode ? (
            <input
              className="bg-white dark:bg-gray-800 border-indigo-500 border rounded px-2 py-1 text-sm font-bold text-gray-700 dark:text-gray-200 outline-none w-full mr-2"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              onBlur={() => {
                setEditMode(false);
                updateColumn(column.id, title);
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                setEditMode(false);
                updateColumn(column.id, title);
              }}
            />
          ) : (
            <h2
              onClick={() => {
                setEditMode(true);
              }}
              className="font-bold text-gray-700 dark:text-gray-200 text-sm uppercase tracking-wide cursor-text truncate w-full hover:bg-gray-200 dark:hover:bg-gray-800 px-2 py-1 rounded"
            >
              {column.title}
            </h2>
          )}
        </div>
        <button
          onClick={() => deleteColumn(column.id)}
          className="text-gray-400 hover:text-rose-500 hover:bg-gray-200 dark:hover:bg-gray-800 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Column Task List */}
      <div className="flex-grow flex flex-col gap-3 p-3 overflow-x-hidden overflow-y-auto custom-scrollbar">
        <SortableContext items={tasksIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              deleteTask={deleteTask}
              updateTask={updateTask}
              onClick={() => onTaskClick(task)}
            />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <div className="flex-grow flex flex-col items-center justify-center text-gray-400 dark:text-gray-600 text-sm italic">
            <Layout className="w-8 h-8 mb-2 opacity-20" />
            Drop tasks here
          </div>
        )}
      </div>

      {/* Column Footer */}
      <div className="p-3 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 rounded-b-xl">
        <button
          className="flex gap-2 items-center w-full p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors font-medium text-sm"
          onClick={() => createTask(column.id)}
        >
          <Plus className="w-4 h-4" />
          Add Task
        </button>
      </div>
    </div>
  );
};

// 3. Task Modal (Add/Edit)
interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (content: string, description: string, priority: Priority) => void;
  initialData?: { content: string; description?: string; priority: Priority };
  mode: "create" | "edit";
}

const TaskModal = ({ isOpen, onClose, onSubmit, initialData, mode }: TaskModalProps) => {
  const [content, setContent] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");

  useEffect(() => {
    if (isOpen) {
      setContent(initialData?.content || "");
      setDescription(initialData?.description || "");
      setPriority(initialData?.priority || "medium");
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md border border-gray-200 dark:border-gray-800 transform transition-all">
        <div className="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-800">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {mode === "create" ? "Create New Task" : "Edit Task"}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Title</label>
            <input
              autoFocus
              className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
              placeholder="What needs to be done?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
            <textarea
              className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white min-h-[100px] resize-none"
              placeholder="Add details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Priority</label>
            <div className="flex gap-2">
              {(["low", "medium", "high"] as Priority[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`flex-1 py-2 px-3 rounded-lg border text-sm font-medium capitalize transition-all ${priority === p
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-500"
                      : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                    }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (content.trim()) {
                onSubmit(content, description, priority);
                onClose();
              }
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors"
          >
            {mode === "create" ? "Create Task" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

// --- Main App Component ---

export default function App() {
  // Initialize state directly from localStorage to prevent flash
  const [columns, setColumns] = useState<Column[]>(() => {
    try {
      const saved = localStorage.getItem("kanban-columns");
      return saved ? JSON.parse(saved) : defaultCols;
    } catch {
      return defaultCols;
    }
  });

  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const saved = localStorage.getItem("kanban-tasks");
      return saved ? JSON.parse(saved) : defaultTasks;
    } catch {
      return defaultTasks;
    }
  });

  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved === "light" || saved === "dark") return saved;
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  const [activeColumn, setActiveColumn] = useState<Column | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isMounted, setIsMounted] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [selectedColumnId, setSelectedColumnId] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    // Apply theme to document element
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("kanban-tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("kanban-columns", JSON.stringify(columns));
  }, [columns]);

  // Sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 10,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // --- Actions ---

  const createTask = (columnId: string) => {
    setSelectedColumnId(columnId);
    setModalMode("create");
    setEditingTask(null);
    setIsModalOpen(true);
  };

  const handleModalSubmit = (content: string, description: string, priority: Priority) => {
    if (modalMode === "create" && selectedColumnId) {
      const newTask: Task = {
        id: generateId(),
        columnId: selectedColumnId,
        content,
        description,
        priority,
      };
      setTasks([...tasks, newTask]);
    } else if (modalMode === "edit" && editingTask) {
      setTasks(tasks.map((t) => (t.id === editingTask.id ? { ...t, content, description, priority } : t)));
    }
  };

  const editTask = (task: Task) => {
    setEditingTask(task);
    setModalMode("edit");
    setIsModalOpen(true);
  };

  const deleteTask = (id: string) => {
    const newTasks = tasks.filter((task) => task.id !== id);
    setTasks(newTasks);
  };

  const updateColumn = (id: string, title: string) => {
    const newColumns = columns.map((col) => {
      if (col.id !== id) return col;
      return { ...col, title };
    });
    setColumns(newColumns);
  };

  const createColumn = () => {
    const columnToAdd: Column = {
      id: generateId(),
      title: `Column ${columns.length + 1}`,
    };
    setColumns([...columns, columnToAdd]);
  };

  const deleteColumn = (id: string) => {
    if (window.confirm("Are you sure you want to delete this column and all its tasks?")) {
      setColumns(columns.filter((col) => col.id !== id));
      setTasks(tasks.filter((t) => t.columnId !== id));
    }
  };

  // --- Dnd Handlers ---

  const onDragStart = (event: DragStartEvent) => {
    if (event.active.data.current?.type === "Column") {
      setActiveColumn(event.active.data.current.column);
      return;
    }

    if (event.active.data.current?.type === "Task") {
      setActiveTask(event.active.data.current.task);
      return;
    }
  };

  const onDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const isActiveTask = active.data.current?.type === "Task";
    const isOverTask = over.data.current?.type === "Task";

    if (!isActiveTask) return;

    // Drop Task over Task
    if (isActiveTask && isOverTask) {
      setTasks((tasks) => {
        const activeIndex = tasks.findIndex((t) => t.id === activeId);
        const overIndex = tasks.findIndex((t) => t.id === overId);

        if (tasks[activeIndex].columnId !== tasks[overIndex].columnId) {
          tasks[activeIndex].columnId = tasks[overIndex].columnId;
          return arrayMove(tasks, activeIndex, overIndex - 1);
        }

        return arrayMove(tasks, activeIndex, overIndex);
      });
    }

    const isOverColumn = over.data.current?.type === "Column";

    // Drop Task over Column
    if (isActiveTask && isOverColumn) {
      setTasks((tasks) => {
        const activeIndex = tasks.findIndex((t) => t.id === activeId);
        tasks[activeIndex].columnId = overId as string;
        return arrayMove(tasks, activeIndex, activeIndex);
      });
    }
  };

  const onDragEnd = (event: DragEndEvent) => {
    setActiveColumn(null);
    setActiveTask(null);

    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const isActiveColumn = active.data.current?.type === "Column";
    if (isActiveColumn) {
      setColumns((columns) => {
        const activeIndex = columns.findIndex((col) => col.id === activeId);
        const overIndex = columns.findIndex((col) => col.id === overId);
        return arrayMove(columns, activeIndex, overIndex);
      });
    }
  };

  // --- Filtering ---
  const filteredTasks = useMemo(() => {
    if (!searchQuery) return tasks;
    return tasks.filter((t) =>
      t.content.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [tasks, searchQuery]);

  // Drop animation
  const dropAnimation: DropAnimation = {
    sideEffects: defaultDropAnimationSideEffects({
      styles: {
        active: {
          opacity: "0.5",
        },
      },
    }),
  };

  if (!isMounted) return null;

  return (
    <div className="min-h-screen flex flex-col transition-colors duration-200">
      <div className="bg-white dark:bg-gray-950 min-h-screen text-gray-900 dark:text-gray-100 font-sans transition-colors duration-200">

        {/* Header */}
        <header className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 sticky top-0 z-10 shadow-sm">
          <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-indigo-600 p-2 rounded-lg shadow-lg shadow-indigo-500/30">
                <Layout className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Kanban Board</h1>
            </div>

            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="relative flex-grow md:flex-grow-0 group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                <input
                  type="text"
                  placeholder="Search tasks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full md:w-64 bg-gray-100 dark:bg-gray-800 border border-transparent focus:bg-white dark:focus:bg-gray-900 border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
                />
              </div>

              <button
                onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors border border-gray-200 dark:border-gray-700"
                aria-label="Toggle theme"
              >
                {theme === "light" ? <Moon className="w-5 h-5 text-gray-600" /> : <Sun className="w-5 h-5 text-yellow-400" />}
              </button>
            </div>
          </div>
        </header>

        {/* Board Area */}
        <main className="flex-grow overflow-x-auto h-[calc(100vh-81px)] p-6 bg-gray-50 dark:bg-gray-950 transition-colors duration-200">
          <div className="max-w-[1600px] mx-auto h-full">
            <DndContext
              sensors={sensors}
              onDragStart={onDragStart}
              onDragOver={onDragOver}
              onDragEnd={onDragEnd}
              collisionDetection={closestCorners}
            >
              <div className="flex gap-6 h-full items-start max-w-[70vw] flex-wrap">
                <SortableContext items={columns.map((c) => c.id)} strategy={horizontalListSortingStrategy}>
                  {columns.map((col) => (
                    <ColumnContainer
                      key={col.id}
                      column={col}
                      deleteColumn={deleteColumn}
                      updateColumn={updateColumn}
                      createTask={createTask}
                      deleteTask={deleteTask}
                      updateTask={() => { }} // Handled via modal
                      onTaskClick={editTask}
                      tasks={filteredTasks.filter((task) => task.columnId === col.id)}
                    />
                  ))}
                </SortableContext>

              </div>
              <button
                onClick={createColumn}
                className="h-[60px] w-[350px] min-w-[350px] cursor-pointer rounded-xl bg-gray-100 dark:bg-gray-900/50 border-2 border-dashed border-gray-300 dark:border-gray-700 hover:border-indigo-500 hover:text-indigo-500 dark:hover:border-indigo-400 dark:hover:text-indigo-400 flex gap-2 items-center justify-center font-semibold text-gray-500 dark:text-gray-400 transition-all hover:bg-white dark:hover:bg-gray-900 absolute right-5 top-28"
              >
                <Plus /> Add Column
              </button>

              {/* Drag Overlays */}
              <DragOverlay dropAnimation={dropAnimation}>
                {activeColumn && (
                  <ColumnContainer
                    column={activeColumn}
                    deleteColumn={deleteColumn}
                    updateColumn={updateColumn}
                    createTask={createTask}
                    deleteTask={deleteTask}
                    updateTask={() => { }}
                    onTaskClick={() => { }}
                    tasks={tasks.filter((task) => task.columnId === activeColumn.id)}
                  />
                )}
                {activeTask && (
                  <TaskCard
                    task={activeTask}
                    deleteTask={deleteTask}
                    updateTask={() => { }}
                    onClick={() => { }}
                  />
                )}
              </DragOverlay>
            </DndContext>
          </div>
        </main>

        <TaskModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleModalSubmit}
          initialData={editingTask || undefined}
          mode={modalMode}
        />
      </div>
    </div>
  );
}
