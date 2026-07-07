import { ReactNode } from "react";
import { Sidebar } from "@/components/Sidebar";
import type { Chat, Model } from "@/types";

interface LayoutProps {
  children: ReactNode;
  chats: Chat[];
  models: Model[];
  activeChatId: number | null;
  onSelectChat: (chatId: number) => void;
  onNewChat: () => void;
  onDeleteChat: (chatId: number) => void;
  onOpenSettings: () => void;
  isCreatingChat: boolean;
}

export function Layout({
  children,
  chats,
  models,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onOpenSettings,
  isCreatingChat,
}: LayoutProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar
        chats={chats}
        models={models}
        activeChatId={activeChatId}
        onSelectChat={onSelectChat}
        onNewChat={onNewChat}
        onDeleteChat={onDeleteChat}
        onOpenSettings={onOpenSettings}
        isCreatingChat={isCreatingChat}
      />
      <main className="flex flex-1 flex-col overflow-hidden">{children}</main>
    </div>
  );
}
