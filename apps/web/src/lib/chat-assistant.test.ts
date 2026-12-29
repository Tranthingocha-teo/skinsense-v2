import fs from "fs";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const create = vi.fn();
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create };
  },
}));
vi.mock("@/lib/supabase/storage-json", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/supabase/storage-json")>()),
  getSupabaseAdminClient: () => null,
  readStorageJsonList: vi.fn(async () => []),
}));

import { ASSISTANT_DAILY_LIMIT, assistantReply, countAssistantReplies } from "./chat-assistant";
import { ASSISTANT_NAME, chatStore, type ChatThread } from "./chat-store";

const KEY = "test-key-not-real";
const textReply = (text: string) => ({ stop_reason: "end_turn", content: [{ type: "text", text }] });

describe("chat assistant", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "skinsense-assistant-test-"));
    process.env.SKINSENSE_CHAT_DB_PATH = path.join(tmpDir, "chat-db.json");
    process.env.ANTHROPIC_API_KEY = KEY;
  });

  afterEach(() => {
    delete process.env.SKINSENSE_CHAT_DB_PATH;
    delete process.env.ANTHROPIC_API_KEY;
    fs.rmSync(tmpDir, { recursive: true, force: true });
    vi.clearAllMocks();
  });

  it("does nothing without an API key", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    expect(await assistantReply({ userId: "u1", shopId: "shop_a", text: "hi" })).toBeNull();
    expect(create).not.toHaveBeenCalled();
  });

  it("returns the model text with the medical disclaimer and a scoped prompt", async () => {
    create.mockResolvedValue(textReply("Dạ serum này hợp da dầu ạ."));
    const reply = await assistantReply({ userId: "u1", shopId: "shop_a", shopName: "Shop A", text: "Da dầu dùng được không?" });

    expect(reply).toContain("Dạ serum này hợp da dầu ạ.");
    expect(reply).toContain("không thay thế tư vấn y khoa");
    const args = create.mock.calls[0][0];
    expect(args.model).toBe("claude-haiku-5-5");
    expect(args.system).toContain("Shop A");
    expect(args.system).toContain("untrusted");
    expect(args.messages.at(-1)).toEqual({ role: "user", content: "Da dầu dùng được không?" });
    expect(JSON.stringify(args)).not.toContain(KEY);
  });

  it("returns null on a refusal, an empty reply or an API error", async () => {
    create.mockResolvedValueOnce({ stop_reason: "refusal", content: [] });
    expect(await assistantReply({ userId: "u1", shopId: "shop_a", text: "x" })).toBeNull();

    create.mockResolvedValueOnce(textReply("   "));
    expect(await assistantReply({ userId: "u1", shopId: "shop_a", text: "x" })).toBeNull();

    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    create.mockRejectedValueOnce(new Error("boom"));
    expect(await assistantReply({ userId: "u1", shopId: "shop_a", text: "x" })).toBeNull();
    spy.mockRestore();
  });

  it("starts the conversation with a user turn even when the thread opens with a shop message", async () => {
    await chatStore.sendMessageAsync({ shopId: "shop_a", userId: "u1", sender: "shop", text: "Xin chào" });
    create.mockResolvedValue(textReply("ok"));
    await assistantReply({ userId: "u1", shopId: "shop_a", text: "hỏi" });
    expect(create.mock.calls[0][0].messages[0].role).toBe("user");
  });

  it("stops answering once the user hit the daily limit", async () => {
    const now = new Date().toISOString();
    const thread: ChatThread = {
      id: "t",
      shopId: "shop_a",
      shopName: "Shop A",
      userId: "u1",
      userName: "U",
      updatedAt: now,
      messages: Array.from({ length: ASSISTANT_DAILY_LIMIT }, (_, i) => ({
        id: `m${i}`,
        sender: "shop" as const,
        senderName: ASSISTANT_NAME,
        text: "x",
        time: "00:00",
        createdAt: now,
      })),
    };
    fs.writeFileSync(process.env.SKINSENSE_CHAT_DB_PATH!, JSON.stringify([thread]));

    expect(await assistantReply({ userId: "u1", shopId: "shop_a", text: "x" })).toBeNull();
    expect(create).not.toHaveBeenCalled();
  });

  it("counts only this user's assistant replies from the last 24 hours", () => {
    const msg = (senderName: string, createdAt: string) => ({
      id: "m", sender: "shop" as const, senderName, text: "x", time: "00:00", createdAt,
    });
    const now = Date.now();
    const fresh = new Date(now - 1000).toISOString();
    const old = new Date(now - 25 * 3600 * 1000).toISOString();
    const base = { id: "t", shopId: "s", shopName: "S", userName: "U", updatedAt: fresh };
    const threads: ChatThread[] = [
      { ...base, userId: "u1", messages: [msg(ASSISTANT_NAME, fresh), msg(ASSISTANT_NAME, old), msg("Shop A", fresh)] },
      { ...base, userId: "u2", messages: [msg(ASSISTANT_NAME, fresh)] },
    ];
    expect(countAssistantReplies(threads, "u1", now)).toBe(1);
  });

  it("stores the AI reply under the assistant name instead of the canned shop reply", async () => {
    const { autoReply } = await chatStore.sendMessageAsync({
      shopId: "shop_a",
      shopName: "Shop A",
      userId: "u1",
      sender: "user",
      text: "đổi trả thế nào?",
      assistantReply: "Dạ shop sẽ xác nhận giúp bạn ạ.",
    });
    expect(autoReply?.senderName).toBe(ASSISTANT_NAME);
    expect(autoReply?.text).toBe("Dạ shop sẽ xác nhận giúp bạn ạ.");
  });
});
