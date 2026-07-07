import { useEffect, useRef, useState } from "react";
import { Send, Bot, User, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Chat, Message, Model } from "@/types";

interface ChatWindowProps {
  chat: Chat | null;
  models: Model[];
}

export function ChatWindow({ chat, models }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const model = models.find((m) => m.id === chat?.model_id);

  useEffect(() => {
    if (!chat) {
      setMessages([]);
      return;
    }

    let cancelled = false;
    setError(null);

    api.chats.getMessages(chat.id).then((msgs) => {
      if (!cancelled) setMessages(msgs);
    }).catch((err: Error) => {
      if (!cancelled) setError(err.message);
    });

    return () => {
      cancelled = true;
    };
  }, [chat?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent]);

  const handleSend = async () => {
    if (!chat || !input.trim() || isStreaming) return;

    const content = input.trim();
    setInput("");
    setError(null);
    setIsStreaming(true);
    setStreamingContent("");

    abortRef.current = new AbortController();

    try {
      for await (const event of api.streamMessage(
        chat.id,
        content,
        abortRef.current.signal
      )) {
        if (event.type === "user_message") {
          setMessages((prev) => [...prev, event.message]);
        } else if (event.type === "token") {
          setStreamingContent((prev) => prev + event.content);
        } else if (event.type === "assistant_message") {
          setMessages((prev) => [...prev, event.message]);
          setStreamingContent("");
        } else if (event.type === "error") {
          setError(event.error);
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") {
        setError(err.message);
      }
    } finally {
      setIsStreaming(false);
      setStreamingContent("");
      abortRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!chat) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
        <Bot className="h-12 w-12 opacity-30" />
        <p className="text-lg font-medium">Выберите чат или создайте новый</p>
        <p className="text-sm">Salimov Studio — агрегатор нейросетей</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <header className="flex items-center gap-3 border-b px-6 py-4">
        <h1 className="truncate text-base font-semibold">{chat.title}</h1>
        {model && (
          <Badge variant="muted" className="shrink-0">
            {model.display_name}
          </Badge>
        )}
      </header>

      <ScrollArea className="flex-1 px-6">
        <div className="mx-auto max-w-3xl space-y-6 py-6">
          {messages.length === 0 && !isStreaming && (
            <div className="flex flex-col items-center gap-2 py-20 text-muted-foreground">
              <Bot className="h-10 w-10 opacity-30" />
              <p className="text-sm">Начните диалог с {model?.display_name || "моделью"}</p>
            </div>
          )}

          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}

          {isStreaming && streamingContent && (
            <MessageBubble
              message={{
                id: -1,
                chat_id: chat.id,
                role: "assistant",
                content: streamingContent,
                created_at: new Date().toISOString(),
              }}
              isStreaming
            />
          )}

          {isStreaming && !streamingContent && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Модель думает...
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      <div className="border-t px-6 py-4">
        <div className="mx-auto flex max-w-3xl items-end gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Напишите сообщение..."
            className="min-h-[52px] max-h-40 resize-none"
            disabled={isStreaming}
            rows={1}
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isStreaming}
            size="icon"
            className="h-[52px] w-[52px] shrink-0"
          >
            {isStreaming ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  isStreaming = false,
}: {
  message: Message;
  isStreaming?: boolean;
}) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex gap-3", isUser && "flex-row-reverse")}>
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
          isUser ? "bg-primary text-primary-foreground" : "bg-muted"
        )}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-foreground"
        )}
      >
        <p className="whitespace-pre-wrap break-words">
          {message.content}
          {isStreaming && (
            <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-current" />
          )}
        </p>
      </div>
    </div>
  );
}
