import { useCallback, useEffect, useState } from "react";
import { Layout } from "@/components/Layout";
import { ChatWindow } from "@/components/ChatWindow";
import { SettingsModal } from "@/components/SettingsModal";
import { api } from "@/lib/api";
import type { Chat, Model } from "@/types";

export default function App() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isCreatingChat, setIsCreatingChat] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadChats = useCallback(async () => {
    const data = await api.chats.list();
    setChats(data);
    return data;
  }, []);

  const loadModels = useCallback(async () => {
    const data = await api.models.list();
    setModels(data);
    return data;
  }, []);

  useEffect(() => {
    Promise.all([loadChats(), loadModels()]).catch((err: Error) => {
      setError(err.message);
    });
  }, [loadChats, loadModels]);

  const activeChat = chats.find((c) => c.id === activeChatId) ?? null;

  const handleNewChat = async () => {
    const activeModels = models.filter((m) => m.is_active);
    if (activeModels.length === 0) {
      setSettingsOpen(true);
      return;
    }

    setIsCreatingChat(true);
    try {
      const chat = await api.chats.create(activeModels[0].id);
      const updated = await loadChats();
      setActiveChatId(chat.id);
      if (!updated.find((c) => c.id === chat.id)) {
        setChats((prev) => [chat, ...prev]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка создания чата");
    } finally {
      setIsCreatingChat(false);
    }
  };

  const handleDeleteChat = async (chatId: number) => {
    try {
      await api.chats.delete(chatId);
      const updated = await loadChats();
      if (activeChatId === chatId) {
        setActiveChatId(updated[0]?.id ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка удаления");
    }
  };

  const handleModelsChange = async () => {
    await loadModels();
    await loadChats();
  };

  return (
    <>
      {error && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive shadow-lg">
          {error}
          <button
            className="ml-3 underline"
            onClick={() => setError(null)}
          >
            Закрыть
          </button>
        </div>
      )}

      <Layout
        chats={chats}
        models={models}
        activeChatId={activeChatId}
        onSelectChat={setActiveChatId}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onOpenSettings={() => setSettingsOpen(true)}
        isCreatingChat={isCreatingChat}
      >
        <ChatWindow chat={activeChat} models={models} />
      </Layout>

      <SettingsModal
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onModelsChange={handleModelsChange}
      />
    </>
  );
}
