import { MessageSquarePlus, Settings, Trash2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";
import type { Chat, Model } from "@/types";

interface SidebarProps {
  chats: Chat[];
  models: Model[];
  activeChatId: number | null;
  onSelectChat: (chatId: number) => void;
  onNewChat: () => void;
  onDeleteChat: (chatId: number) => void;
  onOpenSettings: () => void;
  isCreatingChat: boolean;
}

export function Sidebar({
  chats,
  models,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onOpenSettings,
  isCreatingChat,
}: SidebarProps) {
  const activeModels = models.filter((m) => m.is_active);

  return (
    <aside className="flex w-72 flex-col border-r border-sidebar-border bg-sidebar">
      <div className="flex items-center justify-between border-b border-sidebar-border px-4 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-semibold tracking-tight">Salimov Studio</span>
        </div>
        <ThemeToggle />
      </div>

      <div className="flex flex-col gap-2 p-3">
        <Button
          onClick={onNewChat}
          disabled={isCreatingChat || activeModels.length === 0}
          className="w-full justify-start gap-2"
          variant="outline"
        >
          <MessageSquarePlus className="h-4 w-4" />
          {isCreatingChat ? "Создание..." : "Новый чат"}
        </Button>
        <Button
          onClick={onOpenSettings}
          variant="ghost"
          className="w-full justify-start gap-2 text-muted-foreground"
        >
          <Settings className="h-4 w-4" />
          Настройки
        </Button>
      </div>

      <div className="px-4 pb-2">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Чаты
        </p>
      </div>

      <ScrollArea className="flex-1 px-2">
        <div className="flex flex-col gap-0.5 pb-4">
          {chats.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              {activeModels.length === 0
                ? "Добавьте модель в настройках"
                : "Нет чатов. Создайте новый!"}
            </p>
          ) : (
            chats.map((chat) => (
              <div
                key={chat.id}
                className={cn(
                  "group flex items-center gap-1 rounded-md transition-colors",
                  activeChatId === chat.id
                    ? "bg-sidebar-accent"
                    : "hover:bg-sidebar-accent/60"
                )}
              >
                <button
                  onClick={() => onSelectChat(chat.id)}
                  className="flex-1 truncate px-3 py-2 text-left text-sm"
                >
                  {chat.title}
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="mr-1 h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteChat(chat.id);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}
