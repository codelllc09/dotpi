// 蚂蚁数科 LingDT-Decision（System One 协议，DTMaaS 平台）→ Pi 决策模型（classifier）
// 以内置供应商 ant-ling 的 ID 注册，从而复用 auth.json 里已存的 ant-ling 凭据（pi auth login ant-ling --api-key）。
// 依据 Pi 1.6.1 实测：models.json 无法声明 classifier 类型，须经 pi.registerProvider() 并提供 classifiers 实现。
// 注意：注册时给出 models 会替换该供应商原有的聊天模型（Ling-2.6-1T / Ling-2.6-flash / Ring-2.6-1T，它们指向另一平台 api.ant-ling.com）。
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const PROVIDER = "ant-ling";
const API = "typesafe-system-one";
const BASE_URL = "https://maas-api.antdigital.com/v1";
const DEFAULT_MODEL = "lingdt-decision-1.1-4b";

type Question = { type: string; instructions?: string; criteria?: unknown };

function num(value: unknown, what: string): number {
  const n = Number(value);
  if (value === undefined || value === null || !Number.isFinite(n)) throw new Error(`returned invalid ${what}`);
  return n;
}

/** 发 System One 请求并解析 answers。失败不抛出，返回 stopReason:"error"。 */
async function classify(model: any, context: any, options: any = {}) {
  const out: any = { api: API, provider: model.provider, model: model.id, answers: {}, stopReason: "stop", timestamp: Date.now() };
  try {
    if (!options.apiKey) throw new Error(`No API key for provider: ${model.provider}`);
    const questions = Object.fromEntries(
      Object.entries(context.questions as Record<string, Question>).map(([id, q]) => [id, q.type === "bool" ? { ...q, type: "noul" } : q]),
    );
    const signals = [options.signal, options.timeoutMs ? AbortSignal.timeout(options.timeoutMs) : undefined].filter(Boolean);
    const res = await (options.fetch ?? fetch)(`${String(model.baseUrl ?? BASE_URL).replace(/\/+$/, "")}/systemone`, {
      method: "POST",
      headers: { authorization: `Bearer ${options.apiKey}`, "content-type": "application/json", ...(options.headers ?? {}) },
      body: JSON.stringify({ model: model.id, state: context.state, questions }),
      signal: signals.length > 1 ? AbortSignal.any(signals) : signals[0],
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const body = await res.json();
    for (const [id, q] of Object.entries(context.questions as Record<string, Question>)) {
      const a: any = body?.answers?.[id];
      if (!a || typeof a !== "object") throw new Error(`did not return an answer for ${id}`);
      if (q.type === "choice") {
        if (a.type !== "choice" || typeof a.choice !== "string") throw new Error(`did not return a choice answer for ${id}`);
        out.answers[id] = {
          type: "choice",
          choice: a.choice,
          probabilities: Object.fromEntries(Object.entries(a.probabilities ?? {}).map(([k, v]) => [k, num(v, `probability for ${id}.${k}`)])),
          confidence: num(a.confidence, `confidence for ${id}`),
        };
      } else if (q.type === "score") {
        if (a.type !== "score") throw new Error(`did not return a score answer for ${id}`);
        out.answers[id] = { type: "score", score: num(a.score, `score for ${id}`), confidence: num(a.confidence, `confidence for ${id}`) };
      } else {
        if (a.type !== "noul") throw new Error(`did not return a bool answer for ${id}`);
        out.answers[id] = { type: "bool", probability: num(a.noul, `probability for ${id}`) };
      }
    }
    const input = Number(body?.usage?.input_tokens ?? 0) || 0;
    const output = Number(body?.usage?.output_tokens ?? 0) || 0;
    const rate = (n: number, perMillion: number | undefined) => (n * (perMillion ?? 0)) / 1e6;
    const costIn = rate(input, model.cost?.input);
    const costOut = rate(output, model.cost?.output);
    out.usage = {
      input, output, cacheRead: 0, cacheWrite: 0, totalTokens: input + output,
      cost: { input: costIn, output: costOut, cacheRead: 0, cacheWrite: 0, total: costIn + costOut, totalFromProvider: false },
    };
    return out;
  } catch (error: any) {
    out.stopReason = options?.signal?.aborted ? "aborted" : "error";
    out.errorMessage = `LingDT error: ${error?.message ?? error}`;
    return out;
  }
}

/** DTMaaS 标价（人民币/百万 token，仅输入计费）→ Pi 的美元/百万 token，用于用量统计。 */
const cost = (cnyPerM: number) => ({ input: cnyPerM / 7.1, output: 0, cacheRead: 0, cacheWrite: 0 });

export default function (pi: ExtensionAPI) {
  pi.registerProvider(PROVIDER, {
    baseUrl: BASE_URL,
    api: API,
    models: [
      { type: "classifier", id: "lingdt-decision-fast-1.0", name: "LingDT-Decision Fast 1.0", api: API, input: ["text"], cost: cost(0), contextWindow: 16384 },
      { type: "classifier", id: "lingdt-decision-1.1-4b", name: "LingDT-Decision 1.1 (4B)", api: API, input: ["text"], cost: cost(0.2), contextWindow: 65536 },
      { type: "classifier", id: "lingdt-decision-1.1-27b", name: "LingDT-Decision 1.1 (27B)", api: API, input: ["text"], cost: cost(0.4), contextWindow: 65536 },
    ],
    classifiers: { [API]: { classify } },
  });

  // /lingdt-test [模型ID]：用已存凭据真实调用一次，验证连通性与凭据
  pi.registerCommand("lingdt-test", {
    description: "Call LingDT-Decision once with the stored ant-ling credential",
    handler: async (args, ctx) => {
      const id = (args || "").trim() || DEFAULT_MODEL;
      const reg = ctx.modelRegistry;
      const status = reg.getProviderAuthStatus(PROVIDER);
      const model = reg.findOfType("classifier", PROVIDER, id);
      if (!model) {
        ctx.ui.notify(`LingDT ✗ ${PROVIDER}/${id} 未注册为决策模型（auth: ${status.configured ? "已配置" : "未配置"}）`, "error");
        return;
      }
      if (!status.configured) {
        ctx.ui.notify(`LingDT ✗ ${PROVIDER} 无可用凭据，请先执行 pi auth login ant-ling --api-key`, "error");
        return;
      }
      const result = await reg.classify(model, {
        state: { request: "把这段英文翻译成中文：The change works, thanks." },
        questions: {
          intent: { type: "choice", instructions: "用户想做什么？", criteria: { translate: "翻译", refund: "退款", chat: "闲聊" } },
          urgent: { type: "bool", instructions: "是否需要在 24 小时内处理？", criteria: { true: "需要", false: "不需要" } },
        },
      });
      if (result.stopReason !== "stop") {
        ctx.ui.notify(`LingDT ✗ ${id}: ${result.errorMessage ?? result.stopReason}`, "error");
        return;
      }
      const a: any = result.answers;
      ctx.ui.notify(
        `LingDT ✓ ${id}: intent=${a.intent.choice} (p=${a.intent.probabilities.translate.toFixed(3)}, confidence=${a.intent.confidence}) urgent=${a.urgent.probability.toFixed(3)} · ${result.usage?.totalTokens ?? "?"} tokens`,
        "info",
      );
    },
  });
}
