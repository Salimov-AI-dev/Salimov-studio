import { useEffect, useState } from "react";
import { Key, Plus, Trash2, Cpu } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import type { ApiKey, Model } from "@/types";

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onModelsChange?: () => void;
}

export function SettingsModal({ open, onOpenChange, onModelsChange }: SettingsModalProps) {
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [newKey, setNewKey] = useState("");
  const [newModelId, setNewModelId] = useState("");
  const [newModelName, setNewModelName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [keys, mods] = await Promise.all([
        api.apiKeys.list(),
        api.models.list(),
      ]);
      setApiKeys(keys);
      setModels(mods);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки");
    }
  };

  useEffect(() => {
    if (open) {
      loadData();
      setError(null);
    }
  }, [open]);

  const handleAddKey = async () => {
    if (!newKey.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await api.apiKeys.create(newKey.trim());
      setNewKey("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteKey = async (id: number) => {
    try {
      await api.apiKeys.delete(id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка удаления");
    }
  };

  const handleAddModel = async () => {
    if (!newModelId.trim() || !newModelName.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await api.models.create(newModelId.trim(), newModelName.trim());
      setNewModelId("");
      setNewModelName("");
      await loadData();
      onModelsChange?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleModel = async (model: Model) => {
    try {
      await api.models.update(model.id, { is_active: !model.is_active });
      await loadData();
      onModelsChange?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
    }
  };

  const handleDeleteModel = async (id: number) => {
    try {
      await api.models.delete(id);
      await loadData();
      onModelsChange?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка удаления");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Настройки</DialogTitle>
          <DialogDescription>
            Управление API-ключами и моделями Hugging Face
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <Tabs defaultValue="keys">
          <TabsList className="w-full">
            <TabsTrigger value="keys" className="flex-1 gap-1.5">
              <Key className="h-3.5 w-3.5" />
              API Keys
            </TabsTrigger>
            <TabsTrigger value="models" className="flex-1 gap-1.5">
              <Cpu className="h-3.5 w-3.5" />
              Models
            </TabsTrigger>
          </TabsList>

          <TabsContent value="keys" className="space-y-4">
            <div className="space-y-3">
              <Label htmlFor="hf-token">Hugging Face Token</Label>
              <div className="flex gap-2">
                <Input
                  id="hf-token"
                  type="password"
                  placeholder="hf_xxxxxxxxxxxxxxxx"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddKey()}
                />
                <Button onClick={handleAddKey} disabled={loading || !newKey.trim()}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Получите токен на{" "}
                <a
                  href="https://huggingface.co/settings/tokens"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-foreground"
                >
                  huggingface.co/settings/tokens
                </a>
              </p>
            </div>

            {apiKeys.length > 0 && (
              <div className="space-y-2">
                <Label>Сохранённые ключи</Label>
                {apiKeys.map((key) => (
                  <div
                    key={key.id}
                    className="flex items-center justify-between rounded-lg border px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{key.provider}</Badge>
                      <span className="font-mono text-sm">{key.key_masked}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteKey(key.id)}
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="models" className="space-y-4">
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="model-id">Hugging Face Model ID</Label>
                <Input
                  id="model-id"
                  placeholder="meta-llama/Llama-3-8B-Instruct"
                  value={newModelId}
                  onChange={(e) => setNewModelId(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="model-name">Отображаемое имя</Label>
                <Input
                  id="model-name"
                  placeholder="Llama 3 8B Instruct"
                  value={newModelName}
                  onChange={(e) => setNewModelName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddModel()}
                />
              </div>
              <Button
                onClick={handleAddModel}
                disabled={loading || !newModelId.trim() || !newModelName.trim()}
                className="w-full"
              >
                <Plus className="mr-2 h-4 w-4" />
                Добавить модель
              </Button>
            </div>

            {models.length > 0 && (
              <div className="space-y-2">
                <Label>Добавленные модели</Label>
                {models.map((model) => (
                  <div
                    key={model.id}
                    className="flex items-center justify-between rounded-lg border px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{model.display_name}</p>
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        {model.hf_model_id}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleModel(model)}
                        className="text-xs"
                      >
                        <Badge variant={model.is_active ? "success" : "muted"}>
                          {model.is_active ? "Активна" : "Выкл"}
                        </Badge>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteModel(model.id)}
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
