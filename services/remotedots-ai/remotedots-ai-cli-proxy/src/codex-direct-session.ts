import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { ISession, NdjsonEvent, CliResponse, OpenAIMessage, OpenAITool } from './types.js';
import type { ProviderConfig } from './providers/base.js';
import { initLlmLog, logApiCall, logApiResponse } from './llm-logger.js';
import { buildToolInstructions } from './openai-adapter.js';

// ── Types ────────────────────────────────────────────────────────────

interface CodexAuth {
  tokens: {
    access_token: string;
    refresh_token: string;
    id_token?: string;
  };
  last_refresh: string;
}

// ── Constants ────────────────────────────────────────────────────────

const AUTH_FILE = join(homedir(), '.codex', 'auth.json');
const CONFIG_FILE = join(homedir(), '.codex', 'config.toml');
const MODELS_CACHE_FILE = join(homedir(), '.codex', 'models_cache.json');
const TOKEN_REFRESH_URL = 'https://auth.openai.com/oauth/token';
// Subscription endpoint discovered from Codex binary strings + blog post
const CODEX_ENDPOINT = 'https://chatgpt.com/backend-api/codex/responses';

// Refresh 5 minutes before expiry
const REFRESH_BUFFER_MS = 5 * 60 * 1000;

/** Read default Codex model from ~/.codex/config.toml or ~/.codex/models_cache.json. */
function resolveDefaultCodexModel(): string {
  try {
    const toml = readFileSync(CONFIG_FILE, 'utf8');
    const match = toml.match(/^\s*model\s*=\s*["']([^"']+)["']/m);
    if (match?.[1]) return match[1];
  } catch { /* ignore */ }
  try {
    const cache = JSON.parse(readFileSync(MODELS_CACHE_FILE, 'utf8')) as {
      models?: Array<{ slug?: string; visibility?: string; supported_in_api?: boolean }>;
    };
    const first = cache.models?.find((m) => m.slug && m.supported_in_api !== false && m.visibility !== 'hide');
    if (first?.slug) return first.slug;
  } catch { /* ignore */ }
  return 'gpt-5.4';
}

// ── CodexDirectSession ───────────────────────────────────────────────

/**
 * Calls chatgpt.com/backend-api/codex/responses directly using the OAuth
 * token stored by the Codex CLI at ~/.codex/auth.json.
 *
 * The endpoint requires:
 * - stream: true (always)
 * - store: false (always - endpoint rejects store:true)
 * - instructions: string (system prompt - separate from input, never duplicated)
 * - input: array of user/assistant messages only
 * - previous_response_id: NOT supported on this endpoint
 *
 * Conversation history is maintained client-side in this.history.
 * System prompt stays in `instructions` field - sent once per call, never
 * accumulates in the input array. This is how Codex CLI itself works internally.
 */
export class CodexDirectSession implements ISession {
  private proxySessionId: string;
  private model: string;
  private auth: CodexAuth;
  private tokenExpiry: number = 0;

  private _alive = false;

  constructor(model?: string) {
    this.proxySessionId = randomUUID();
    this.model = model ?? resolveDefaultCodexModel();
    this.auth = this.loadAuth();
    this.tokenExpiry = this.parseExpiry(this.auth.tokens.access_token);
  }

  // ── ISession lifecycle ──────────────────────────────────────────

  async start(): Promise<void> {
    await this.ensureFreshToken();
    this._alive = true;
    initLlmLog({
      sessionId: this.proxySessionId,
      provider: 'Codex (Direct API)',
      model: this.model,
    });
    console.log('[codex-direct] Ready - chatgpt.com/backend-api/codex/responses');
  }

  isAlive(): boolean { return this._alive; }
  getSessionId(): string { return this.proxySessionId; }
  getResumeSessionId(): string { return ''; }
  getModel(): string { return this.model; }

  getProvider(): ProviderConfig {
    return {
      binary: 'codex',
      displayName: 'Codex (Direct)',
      defaultModel: this.model,
      models: Array.from(new Set([this.model, 'gpt-5.4', 'gpt-5.4-pro'])),
      mode: 'per-request',
      emitsInit: false,
      usesStdinPipe: false,
      buildSpawnArgs: () => [],
      buildStdinMessage: (c) => c,
      normalizeEventType: () => 'unknown',
      extractTextContent: () => '',
    };
  }

  destroy(): void {
    this._alive = false;
  }

  // ── ISession messaging ──────────────────────────────────────────

  async sendMessage(
    messages: OpenAIMessage[],
    tools?: OpenAITool[],
  ): Promise<CliResponse> {
    return this.callApi(messages, tools, false, () => { });
  }

  async sendMessageStreaming(
    messages: OpenAIMessage[],
    onEvent: (event: NdjsonEvent) => void,
    tools?: OpenAITool[],
  ): Promise<CliResponse> {
    return this.callApi(messages, tools, true, (delta) => {
      onEvent({ type: 'text_delta', content: delta });
    });
  }

  // ── Core API call ───────────────────────────────────────────────

  private async callApi(
    messages: OpenAIMessage[],
    tools: OpenAITool[] | undefined,
    _streaming: boolean,
    onDelta: (text: string) => void,
  ): Promise<CliResponse> {
    await this.ensureFreshToken();

    // Combine system messages + JSON tool instructions into `instructions`
    const extractText = (content: OpenAIMessage['content'] | unknown): string => {
      if (typeof content === 'string') return content;
      if (Array.isArray(content)) {
        return content
          .map((p: unknown) =>
            typeof p === 'object' && p !== null && 'text' in p
              ? String((p as { text?: unknown }).text ?? '')
              : '',
          )
          .filter(Boolean)
          .join('\n');
      }
      return '';
    };

    const baseInstructions = messages
      .filter((m) => m.role === 'system')
      .map((m) => extractText(m.content))
      .filter(Boolean)
      .join('\n\n') || 'You are a helpful assistant.';
    const toolInstructions = buildToolInstructions(tools);
    const instructions = toolInstructions
      ? `${baseInstructions}\n\n${toolInstructions}`
      : baseInstructions;

    // Serialize non-system messages (user, assistant, tool calls/results) into Codex input[]
    const turns: Array<{ role: 'user' | 'assistant'; text: string }> = [];
    for (const msg of messages) {
      if (msg.role === 'system') continue;
      if (msg.role === 'user') {
        const text = extractText(msg.content);
        if (text) turns.push({ role: 'user', text });
      } else if (msg.role === 'assistant') {
        if (msg.tool_calls && msg.tool_calls.length > 0) {
          for (const tc of msg.tool_calls) {
            turns.push({
              role: 'assistant',
              text: `{"tool_call":{"name":${JSON.stringify(tc.function.name)},"arguments":${tc.function.arguments || '{}'}}}`,
            });
          }
        } else {
          const text = extractText(msg.content);
          if (text) turns.push({ role: 'assistant', text });
        }
      } else if (msg.role === 'tool') {
        const label = msg.name || msg.tool_call_id || 'tool';
        const text = extractText(msg.content);
        turns.push({
          role: 'user',
          text: `<tool_result tool="${label}">\n${text}\n</tool_result>`,
        });
      }
    }

    if (turns.length === 0) throw new Error('No user message found');

    // System prompt stays in `instructions` - never touches input[]
    const input = turns.map((h) => ({
      type: 'message',
      role: h.role,
      content: [{ type: h.role === 'user' ? 'input_text' : 'output_text', text: h.text }],
    }));

    const body = {
      model: this.model,
      instructions,
      input,
      stream: true,   // endpoint requires stream:true always
      store: false,   // endpoint requires store:false always
    };

    // ── LLM Logger: log API call input ──
    const latestTurns = turns.slice(-2);
    logApiCall({
      endpoint: CODEX_ENDPOINT,
      model: this.model,
      instructions,
      inputMessages: latestTurns,
      totalHistoryTurns: turns.length,
    });
    const callStartTime = Date.now();

    const response = await fetch(CODEX_ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.auth.tokens.access_token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'codex-cli/0.117.0',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Codex API error ${response.status}: ${errText.slice(0, 300)}`);
    }

    const result = await this.consumeStream(response, onDelta);

    // ── LLM Logger: log API response ──
    logApiResponse({
      text: result.text,
      usage: result.usage,
      durationMs: Date.now() - callStartTime,
    });

    return result;
  }

  // ── Stream consumer ─────────────────────────────────────────────

  private async consumeStream(
    response: Response,
    onDelta: (text: string) => void,
  ): Promise<CliResponse> {
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';
    let promptTokens = 0;
    let completionTokens = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = line.slice(6).trim();

        try {
          const event = JSON.parse(data) as Record<string, unknown>;

          if (event.type === 'response.output_text.delta') {
            const delta = (event.delta as string) ?? '';
            if (delta) { fullText += delta; onDelta(delta); }
          }

          if (event.type === 'response.completed') {
            const r = event.response as Record<string, unknown> | undefined;
            const usage = r?.usage as Record<string, number> | undefined;
            if (usage) {
              promptTokens = usage.input_tokens ?? 0;
              completionTokens = usage.output_tokens ?? 0;
            }
          }
        } catch { /* skip malformed lines */ }
      }
    }

    return {
      text: fullText,
      toolCalls: [],
      usage: {
        prompt_tokens: promptTokens,
        completion_tokens: completionTokens,
        total_tokens: promptTokens + completionTokens,
      },
      events: [],
    };
  }

  // ── Token management ────────────────────────────────────────────

  private loadAuth(): CodexAuth {
    try {
      return JSON.parse(readFileSync(AUTH_FILE, 'utf8')) as CodexAuth;
    } catch (err) {
      throw new Error(
        `Cannot read Codex auth at ${AUTH_FILE}. Run "codex" once to authenticate.\n${(err as Error).message}`
      );
    }
  }

  private parseExpiry(jwt: string): number {
    try {
      const payload = JSON.parse(
        Buffer.from(jwt.split('.')[1], 'base64url').toString()
      ) as { exp?: number };
      return (payload.exp ?? 0) * 1000;
    } catch {
      return 0;
    }
  }

  private async ensureFreshToken(): Promise<void> {
    if (Date.now() < this.tokenExpiry - REFRESH_BUFFER_MS) return;

    console.log('[codex-direct] Refreshing OAuth token...');
    const response = await fetch(TOKEN_REFRESH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'refresh_token',
        refresh_token: this.auth.tokens.refresh_token,
        client_id: 'app_EMoamEEZ73f0CkXaXp7hrann',
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Token refresh failed ${response.status}: ${text.slice(0, 200)}`);
    }

    const refreshed = await response.json() as {
      access_token: string;
      refresh_token?: string;
      id_token?: string;
    };

    this.auth.tokens.access_token = refreshed.access_token;
    if (refreshed.refresh_token) this.auth.tokens.refresh_token = refreshed.refresh_token;
    if (refreshed.id_token) this.auth.tokens.id_token = refreshed.id_token;
    this.auth.last_refresh = new Date().toISOString();
    this.tokenExpiry = this.parseExpiry(refreshed.access_token);

    try {
      writeFileSync(AUTH_FILE, JSON.stringify(this.auth, null, 2));
    } catch {
      console.warn('[codex-direct] Could not persist refreshed token to disk');
    }

    console.log(`[codex-direct] Token refreshed, expires: ${new Date(this.tokenExpiry).toISOString()}`);
  }
}
