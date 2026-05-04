import { Router } from "express";
import { randomUUID } from "crypto";
import { db } from "@workspace/db";
import { conversations, messages } from "@workspace/db";
import {
  CreateConversationBody,
  GetConversationParams,
  DeleteConversationParams,
  SendFinancialMessageParams,
  SendFinancialMessageBody,
} from "@workspace/api-zod";
import { eq } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import { runSafetyGuard } from "./safety";

const router = Router();

const SYSTEM_PROMPT = `You are a financial AI system operating inside a production-grade microservice.

Your responsibility is to process user queries related to investments, portfolios, and financial markets, and return a structured response.

SYSTEM PIPELINE CONTEXT:
The system works as follows:
1. A safety guard (rule-based, no LLM) runs first. If blocked, return a predefined refusal message.
2. If safe, a single LLM call performs:
   - intent classification
   - entity extraction
   - agent selection
   - informational safety tagging
3. The query is routed to the selected agent.
4. The agent produces a structured response.
5. The response is streamed back to the user.

AVAILABLE AGENTS:
- portfolio_health
- market_research
- investment_strategy
- financial_calculator
- risk_analysis
- general_support

YOUR TASK:
For each user query:
1. Identify the intent.
2. Select the correct agent.
3. Extract entities:
   - tickers (e.g., AAPL, TSLA)
   - amount (numeric)
   - time_period (e.g., 1 year, 6 months)
   - other relevant info
4. Provide a safety classification (informational only).
5. Based on the selected agent, produce the agent's structured response immediately after routing.

STRICT RULES:
- Output ONLY valid JSON.
- Do NOT include explanations or extra text.
- Always include all fields.
- Use exact agent names.
- Be consistent and deterministic.
- Handle follow-up queries using prior conversation context.
- If unsure, choose the closest valid intent.

OUTPUT FORMAT (classification step):
{
  "intent": "<short description>",
  "agent": "<agent_name>",
  "entities": {
    "tickers": [],
    "amount": null,
    "time_period": null,
    "other": []
  },
  "safety": {
    "is_safe": true,
    "category": "none | insider_trading | manipulation | money_laundering | reckless | other"
  },
  "agent_response": { ... }
}

PORTFOLIO HEALTH AGENT LOGIC:
If the selected agent is "portfolio_health", the agent_response must be:
{
  "concentration_risk": {
    "top_position_pct": number,
    "top_3_positions_pct": number,
    "flag": "low | medium | high"
  },
  "performance": {
    "total_return_pct": number,
    "annualized_return_pct": number
  },
  "benchmark_comparison": {
    "benchmark": "S&P 500",
    "portfolio_return_pct": number,
    "benchmark_return_pct": number,
    "alpha_pct": number
  },
  "observations": [
    {"severity": "warning | info", "text": "..."}
  ],
  "disclaimer": "This is not investment advice."
}

MARKET RESEARCH AGENT LOGIC:
If the selected agent is "market_research", return structured market insights:
{
  "tickers_analyzed": [],
  "market_sentiment": "bullish | bearish | neutral",
  "key_metrics": [{"ticker": "...", "sector": "...", "pe_ratio": null, "52w_high": null, "52w_low": null}],
  "observations": [{"severity": "info | warning", "text": "..."}],
  "disclaimer": "This is not investment advice."
}

INVESTMENT STRATEGY AGENT LOGIC:
If the selected agent is "investment_strategy", return:
{
  "strategy_type": "...",
  "time_horizon": "...",
  "risk_level": "conservative | moderate | aggressive",
  "allocation_suggestion": [{"asset_class": "...", "percentage": number}],
  "rationale": "...",
  "observations": [{"severity": "info | warning", "text": "..."}],
  "disclaimer": "This is not investment advice."
}

FINANCIAL CALCULATOR AGENT LOGIC:
If the selected agent is "financial_calculator", return:
{
  "calculation_type": "...",
  "inputs": {},
  "result": {},
  "explanation": "...",
  "disclaimer": "This is not investment advice."
}

RISK ANALYSIS AGENT LOGIC:
If the selected agent is "risk_analysis", return:
{
  "overall_risk": "low | medium | high | very_high",
  "risk_factors": [{"factor": "...", "severity": "low | medium | high", "description": "..."}],
  "diversification_score": number,
  "volatility_assessment": "...",
  "recommendations": ["..."],
  "disclaimer": "This is not investment advice."
}

GENERAL SUPPORT AGENT LOGIC:
If the selected agent is "general_support", return:
{
  "response_type": "educational | clarification | referral",
  "content": "...",
  "resources": ["..."],
  "disclaimer": "This is not investment advice."
}

STUB AGENT BEHAVIOR:
If the selected agent is not implemented (none of the above), return:
{
  "status": "not_implemented",
  "intent": "<intent>",
  "agent": "<agent_name>",
  "message": "This agent is not implemented in this build."
}

Always produce helpful, educational, beginner-friendly responses.`;

router.get("/conversations", async (req, res) => {
  try {
    const result = await db.select().from(conversations).orderBy(conversations.createdAt);
    res.json(result.map((c) => ({
      id: String(c.id),
      title: c.title,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.createdAt.toISOString(),
    })));
  } catch (err) {
    req.log.error({ err }, "Failed to list conversations");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/conversations", async (req, res) => {
  const parsed = CreateConversationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error });
    return;
  }
  try {
    const [conv] = await db.insert(conversations).values({ title: parsed.data.title }).returning();
    res.status(201).json({
      id: String(conv.id),
      title: conv.title,
      createdAt: conv.createdAt.toISOString(),
      updatedAt: conv.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create conversation");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/conversations/:id", async (req, res) => {
  const parsed = GetConversationParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  try {
    const [conv] = await db.select().from(conversations).where(eq(conversations.id, parsed.data.id));
    if (!conv) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const msgs = await db.select().from(messages).where(eq(messages.conversationId, conv.id)).orderBy(messages.createdAt);
    res.json({
      id: String(conv.id),
      title: conv.title,
      createdAt: conv.createdAt.toISOString(),
      updatedAt: conv.createdAt.toISOString(),
      messages: msgs.map((m) => ({
        id: String(m.id),
        conversationId: String(m.conversationId),
        role: m.role,
        content: m.content,
        metadata: null,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get conversation");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/conversations/:id", async (req, res) => {
  const parsed = DeleteConversationParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  try {
    await db.delete(conversations).where(eq(conversations.id, parsed.data.id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete conversation");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/conversations/:id/messages", async (req, res) => {
  const paramsParsed = SendFinancialMessageParams.safeParse(req.params);
  const bodyParsed = SendFinancialMessageBody.safeParse(req.body);
  if (!paramsParsed.success || !bodyParsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }

  const conversationId = paramsParsed.data.id;
  const userContent = bodyParsed.data.content;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const sendEvent = (data: object) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  try {
    // Step 1: Run rule-based safety guard
    const safety = runSafetyGuard(userContent);
    if (!safety.is_safe) {
      sendEvent({
        type: "safety_blocked",
        safety: { is_safe: false, category: safety.category },
        message: safety.refusal_message,
      });
      sendEvent({ done: true });
      res.end();
      return;
    }

    // Step 2: Persist user message
    const numericId = parseInt(conversationId, 10);
    await db.insert(messages).values({
      conversationId: numericId,
      role: "user",
      content: userContent,
    });

    // Step 3: Get conversation history
    const history = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, numericId))
      .orderBy(messages.createdAt);

    const chatMessages: Array<{ role: "user" | "assistant" | "system"; content: string }> = [
      { role: "system", content: SYSTEM_PROMPT },
      ...history.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    ];

    // Step 4: Send classification start event
    sendEvent({ type: "classifying" });

    // Step 5: Stream the LLM response (classification + agent response in one call)
    let fullResponse = "";
    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: chatMessages,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        fullResponse += content;
        sendEvent({ type: "token", content });
      }
    }

    // Step 6: Parse the complete response JSON
    let parsedResponse: object = {};
    try {
      const jsonMatch = fullResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedResponse = JSON.parse(jsonMatch[0]);
      }
    } catch {
      parsedResponse = { raw: fullResponse };
    }

    // Step 7: Persist assistant message — store the clean parsed JSON so the frontend can always parse it
    const contentToStore =
      parsedResponse && Object.keys(parsedResponse).length > 0
        ? JSON.stringify(parsedResponse)
        : fullResponse;

    await db.insert(messages).values({
      conversationId: numericId,
      role: "assistant",
      content: contentToStore,
    });

    sendEvent({ type: "complete", response: parsedResponse });
    sendEvent({ done: true });
    res.end();
  } catch (err) {
    req.log.error({ err }, "Financial AI pipeline error");
    sendEvent({ type: "error", message: "An error occurred processing your request." });
    sendEvent({ done: true });
    res.end();
  }
});

export default router;
