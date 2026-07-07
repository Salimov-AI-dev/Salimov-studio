export type Provider = "huggingface";
export type MessageRole = "user" | "assistant";

export interface ApiKey {
  id: number;
  provider: Provider;
  key_masked: string;
  created_at: string;
}

export interface Model {
  id: number;
  hf_model_id: string;
  display_name: string;
  is_active: boolean;
  created_at: string;
}

export interface Chat {
  id: number;
  model_id: number;
  title: string;
  created_at: string;
}

export interface Message {
  id: number;
  chat_id: number;
  role: MessageRole;
  content: string;
  created_at: string;
}

export type SSEEvent =
  | { type: "user_message"; message: Message }
  | { type: "token"; content: string }
  | { type: "assistant_message"; message: Message }
  | { type: "error"; error: string };
