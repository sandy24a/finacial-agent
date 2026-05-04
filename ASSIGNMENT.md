# Assignment — AI Microservice for Financial Workflows

## 📌 Submission Instructions

* Submit your work via the provided Google Form.
* **Only one submission per candidate** is allowed.
* The form will automatically close at the deadline — late submissions will not be accepted.

---

## ⚠️ Mandatory Instructions

Before writing any code:

* **Read this document completely**
* Understand the system requirements, constraints, and evaluation criteria

---

## 🧠 Objective

Build a **production-grade AI microservice** that:

* Accepts user queries related to finance and investments
* Classifies intent using a single LLM call
* Routes the query to the correct agent
* Executes the agent logic
* Streams the response back to the user
* Ensures safety using a rule-based guard

---

## 🏗️ System Requirements

### Core Pipeline

```
User Query
   ↓
Safety Guard (No LLM)
   ↓
Intent Classifier (Single LLM Call)
   ↓
Router
   ↓
Agent Execution
   ↓
Streaming Response (SSE)
```

---

## 🔐 Safety Guard

* Must run **before any LLM call**
* Must be:

  * Rule-based
  * Fast (< 10ms)
* Should block:

  * Insider trading
  * Market manipulation
  * Money laundering
  * Reckless financial behavior
* Return **clear, category-specific responses**

---

## 🤖 Intent Classifier

* Exactly **one LLM call per request**
* Must return:

  * Intent
  * Selected agent
  * Extracted entities (tickers, amounts, time period)
  * Informational safety tag
* Must handle:

  * Follow-up queries
  * Context-aware conversations

---

## 📊 Portfolio Health Agent (Required)

You must fully implement this agent.

### Responsibilities:

* Analyze user portfolio
* Identify:

  * Concentration risk
  * Performance metrics
  * Benchmark comparison
* Provide:

  * Clear observations (beginner-friendly)
  * Actionable insights
  * Regulatory disclaimer

### Edge Case:

* Must handle **empty portfolio** gracefully (guide user to start investing)

---

## 🔁 Other Agents (Stub Only)

Agents like:

* market_research
* investment_strategy
* financial_calculator
* risk_analysis

Should:

* Not crash
* Return structured `"not_implemented"` responses

---

## 🌐 API Layer

* Use **FastAPI**
* Provide a single endpoint:

  * Accepts user query
  * Runs full pipeline
* Response must be:

  * **Streamed using Server-Sent Events (SSE)**
* No JSON-only fallback allowed

---

## 🧪 Testing Requirements

* All tests must pass:

```bash
pytest tests/ -v
```

* Tests must:

  * Run without API keys
  * Mock LLM responses
* Required coverage:

  * Safety guard
  * Intent classification
  * Routing
  * Agent behavior

---

## 🧾 Project Structure

```
src/        → all source code  
tests/      → all test cases  
README.md   → setup + explanation  
.env.example → environment variables  
```

---

## 📦 Environment Setup

* Python 3.11+
* Dependencies listed in `requirements.txt`
* No secrets committed to repo

---

## ⚙️ Performance Targets

| Metric              | Target      |
| ------------------- | ----------- |
| First token latency | < 2 seconds |
| Total response time | < 6 seconds |
| Cost per query      | < $0.05     |

---

## 🔄 Development Guidelines

* Commit code **incrementally**
* Maintain a clean git history
* Avoid dumping full code in one commit (disqualifying)

---

## 📹 Submission Video (Required)

* Max duration: **10 minutes**
* Must include:

  * System architecture walkthrough
  * One key design decision
  * One improvement with more time
* Add video link in `README.md`

---

## 📌 Evaluation Criteria

* Code quality & structure
* System reliability & edge case handling
* Correct routing & classification accuracy
* Safety implementation
* Test coverage & correctness
* Clarity of README and explanation

---

## 🚀 Final Note

Focus on:

* Correctness over complexity
* Clear architecture over hacks
* User safety and experience

Build as if this will go into production.

---
