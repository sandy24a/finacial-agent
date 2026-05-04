import type { Message } from "@workspace/api-client-react/src/generated/api.schemas";
import {
  BotIcon,
  AlertTriangleIcon,
  ActivityIcon,
  PieChartIcon,
  TrendingUpIcon,
  ShieldAlertIcon,
  ArrowRightIcon,
  CalculatorIcon,
  InfoIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex gap-4 justify-end">
        <div className="bg-primary text-primary-foreground px-4 py-3 rounded-2xl rounded-tr-sm max-w-[80%] text-sm">
          {message.content}
        </div>
      </div>
    );
  }

  // Parse AI JSON response
  let data: any = null;
  try {
    data = JSON.parse(message.content);
  } catch {
    return (
      <div className="flex gap-4">
        <div className="w-8 h-8 rounded bg-muted flex items-center justify-center shrink-0">
          <BotIcon className="w-4 h-4" />
        </div>
        <div className="flex-1 font-mono text-sm whitespace-pre-wrap mt-1 text-foreground/80">
          {message.content}
        </div>
      </div>
    );
  }

  // Safety block (from SSE stream state or stored message)
  if (data.type === "safety_blocked" || (data.safety && !data.safety.is_safe)) {
    const msg = data.message || `This query was blocked: ${data.safety?.category ?? "safety concern"}.`;
    return (
      <div className="flex gap-4">
        <div className="w-8 h-8 rounded bg-destructive flex items-center justify-center shrink-0">
          <AlertTriangleIcon className="w-4 h-4 text-destructive-foreground" />
        </div>
        <div className="flex-1 p-4 rounded-lg border border-destructive/50 bg-destructive/10 text-destructive text-sm font-mono">
          [SECURITY OVERRIDE] {msg}
        </div>
      </div>
    );
  }

  // Route to the correct agent card using the `agent` field
  const agent: string = data.agent ?? "";
  const agentData = data.agent_response ?? data;

  return (
    <div className="flex gap-4">
      <div className="w-8 h-8 rounded bg-primary flex items-center justify-center shrink-0">
        <BotIcon className="w-4 h-4 text-primary-foreground" />
      </div>
      <div className="flex-1 space-y-3 pt-1">
        {/* Meta info pill */}
        {data.intent && (
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="font-mono text-[10px] uppercase">
              {agent.replace(/_/g, " ")}
            </Badge>
            <span className="text-xs text-muted-foreground">{data.intent}</span>
            {data.entities?.tickers?.length > 0 && data.entities.tickers.map((t: string) => (
              <Badge key={t} variant="secondary" className="font-mono text-[10px]">{t}</Badge>
            ))}
          </div>
        )}

        {/* Agent-specific card */}
        {agent === "portfolio_health" && <PortfolioHealthCard data={agentData} />}
        {agent === "market_research" && <MarketResearchCard data={agentData} />}
        {agent === "investment_strategy" && <InvestmentStrategyCard data={agentData} />}
        {agent === "financial_calculator" && <CalculatorCard data={agentData} />}
        {agent === "risk_analysis" && <RiskAnalysisCard data={agentData} />}
        {agent === "general_support" && <GeneralSupportCard data={agentData} />}

        {/* Fallback for not_implemented or unknown agents */}
        {!["portfolio_health","market_research","investment_strategy","financial_calculator","risk_analysis","general_support"].includes(agent) && (
          <div className="p-4 rounded-lg border border-border bg-muted/20 text-sm font-mono text-muted-foreground">
            {data.message ?? JSON.stringify(agentData, null, 2)}
          </div>
        )}
      </div>
    </div>
  );
}

function riskColor(flag: string) {
  if (flag === "high") return "text-destructive";
  if (flag === "medium") return "text-amber-400";
  return "text-green-400";
}

function riskProgress(flag: string) {
  if (flag === "high") return 80;
  if (flag === "medium") return 50;
  return 25;
}

function PortfolioHealthCard({ data }: { data: any }) {
  const cr = data.concentration_risk;
  const perf = data.performance;
  const bench = data.benchmark_comparison;
  const obs: any[] = data.observations ?? [];

  return (
    <Card className="bg-card border-border overflow-hidden">
      <CardHeader className="bg-muted/30 border-b pb-3 pt-4 px-4 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-bold flex items-center gap-2 font-mono uppercase tracking-wider">
          <ActivityIcon className="w-4 h-4 text-primary" />
          Portfolio Health
        </CardTitle>
        {perf?.total_return_pct != null && (
          <Badge variant="outline" className={perf.total_return_pct >= 0 ? "text-green-400 border-green-400/30" : "text-destructive border-destructive/30"}>
            {perf.total_return_pct >= 0 ? "+" : ""}{perf.total_return_pct}%
          </Badge>
        )}
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        {cr && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-muted-foreground">Concentration Risk</span>
              <span className={`font-bold uppercase ${riskColor(cr.flag)}`}>{cr.flag}</span>
            </div>
            <Progress value={riskProgress(cr.flag)} className="h-1.5 bg-muted" />
            {cr.top_position_pct != null && (
              <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
                <div className="border rounded bg-background p-2">
                  <div className="text-muted-foreground text-[10px] uppercase mb-0.5">Top Position</div>
                  <div className="font-bold">{cr.top_position_pct}%</div>
                </div>
                {cr.top_3_positions_pct != null && (
                  <div className="border rounded bg-background p-2">
                    <div className="text-muted-foreground text-[10px] uppercase mb-0.5">Top 3</div>
                    <div className="font-bold">{cr.top_3_positions_pct}%</div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {perf && (
          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="border rounded bg-background p-2">
              <div className="text-muted-foreground text-[10px] uppercase mb-0.5">Total Return</div>
              <div className={`font-bold ${perf.total_return_pct >= 0 ? "text-green-400" : "text-destructive"}`}>
                {perf.total_return_pct >= 0 ? "+" : ""}{perf.total_return_pct}%
              </div>
            </div>
            <div className="border rounded bg-background p-2">
              <div className="text-muted-foreground text-[10px] uppercase mb-0.5">Annualized</div>
              <div className={`font-bold ${perf.annualized_return_pct >= 0 ? "text-green-400" : "text-destructive"}`}>
                {perf.annualized_return_pct >= 0 ? "+" : ""}{perf.annualized_return_pct}%
              </div>
            </div>
          </div>
        )}

        {bench && (
          <div className="text-xs bg-muted/50 p-3 rounded-md border font-mono space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Portfolio</span>
              <span className="font-bold">{bench.portfolio_return_pct}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{bench.benchmark}</span>
              <span className="font-bold">{bench.benchmark_return_pct}%</span>
            </div>
            <div className="flex justify-between border-t border-border/50 pt-1 mt-1">
              <span className="text-muted-foreground">Alpha</span>
              <span className={`font-bold ${bench.alpha_pct >= 0 ? "text-green-400" : "text-destructive"}`}>
                {bench.alpha_pct >= 0 ? "+" : ""}{bench.alpha_pct}%
              </span>
            </div>
          </div>
        )}

        {obs.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold font-mono text-muted-foreground uppercase">Observations</div>
            {obs.map((o: any, i: number) => (
              <div key={i} className={`flex gap-2 text-sm p-2 rounded border ${o.severity === "warning" ? "border-amber-400/20 bg-amber-400/5 text-amber-300" : "border-border/50 text-foreground/80"}`}>
                <InfoIcon className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{typeof o === "string" ? o : o.text}</span>
              </div>
            ))}
          </div>
        )}

        {data.disclaimer && (
          <p className="text-[10px] text-muted-foreground font-mono border-t border-border/30 pt-2">{data.disclaimer}</p>
        )}
      </CardContent>
    </Card>
  );
}

function MarketResearchCard({ data }: { data: any }) {
  const obs: any[] = data.observations ?? [];
  const metrics: any[] = data.key_metrics ?? [];
  const sentimentVariant = data.market_sentiment === "bullish" ? "default" : data.market_sentiment === "bearish" ? "destructive" : "secondary";

  return (
    <Card className="bg-card border-border">
      <CardHeader className="bg-muted/30 border-b pb-3 pt-4 px-4 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-bold flex items-center gap-2 font-mono uppercase tracking-wider">
          <TrendingUpIcon className="w-4 h-4 text-primary" />
          Market Research
        </CardTitle>
        {data.market_sentiment && (
          <Badge variant={sentimentVariant} className="capitalize">
            {data.market_sentiment}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        {data.tickers_analyzed?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {data.tickers_analyzed.map((t: string) => (
              <Badge key={t} variant="outline" className="font-mono bg-background">${t}</Badge>
            ))}
          </div>
        )}

        {metrics.length > 0 && (
          <div className="space-y-2">
            <div className="text-[10px] font-bold font-mono text-muted-foreground uppercase">Key Metrics</div>
            <div className="grid gap-2">
              {metrics.map((m: any, i: number) => (
                <div key={i} className="border rounded bg-background p-2 text-xs font-mono">
                  <div className="flex justify-between mb-1">
                    <span className="font-bold">{m.ticker}</span>
                    <span className="text-muted-foreground">{m.sector}</span>
                  </div>
                  <div className="flex gap-3 text-[10px] text-muted-foreground">
                    {m.pe_ratio != null && <span>P/E {m.pe_ratio}</span>}
                    {m["52w_high"] != null && <span>52W Hi {m["52w_high"]}</span>}
                    {m["52w_low"] != null && <span>52W Lo {m["52w_low"]}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {obs.length > 0 && (
          <div className="space-y-1.5">
            {obs.map((o: any, i: number) => (
              <p key={i} className="text-sm text-foreground/90 border-l-2 border-primary/50 pl-3">
                {typeof o === "string" ? o : o.text}
              </p>
            ))}
          </div>
        )}

        {data.disclaimer && (
          <p className="text-[10px] text-muted-foreground font-mono border-t border-border/30 pt-2">{data.disclaimer}</p>
        )}
      </CardContent>
    </Card>
  );
}

function InvestmentStrategyCard({ data }: { data: any }) {
  const alloc: any[] = data.allocation_suggestion ?? [];
  const obs: any[] = data.observations ?? [];
  const riskVariant = data.risk_level === "aggressive" ? "destructive" : data.risk_level === "moderate" ? "default" : "secondary";

  return (
    <Card className="bg-card border-border">
      <CardHeader className="bg-muted/30 border-b pb-3 pt-4 px-4 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-bold flex items-center gap-2 font-mono uppercase tracking-wider">
          <PieChartIcon className="w-4 h-4 text-primary" />
          {data.strategy_type ?? "Investment Strategy"}
        </CardTitle>
        {data.risk_level && <Badge variant={riskVariant} className="capitalize">{data.risk_level}</Badge>}
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        {data.time_horizon && (
          <div className="border rounded p-2 text-xs font-mono bg-background flex justify-between">
            <span className="text-muted-foreground">Time Horizon</span>
            <span className="font-bold">{data.time_horizon}</span>
          </div>
        )}

        {alloc.length > 0 && (
          <div className="space-y-2">
            <div className="text-[10px] font-bold font-mono text-muted-foreground uppercase">Allocation</div>
            {alloc.map((a: any, i: number) => {
              const pct = typeof a.percentage === "number" ? a.percentage : parseInt(a.percentage, 10);
              return (
                <div key={i} className="flex items-center gap-2">
                  <div className="text-xs font-mono w-28 truncate text-foreground/80">{a.asset_class}</div>
                  <Progress value={pct} className="h-1.5 flex-1" />
                  <div className="text-xs font-mono font-bold w-10 text-right">{pct}%</div>
                </div>
              );
            })}
          </div>
        )}

        {data.rationale && (
          <p className="text-sm text-foreground/80 italic border-l-2 border-muted pl-3">{data.rationale}</p>
        )}

        {obs.length > 0 && (
          <div className="space-y-1.5">
            {obs.map((o: any, i: number) => (
              <div key={i} className={`flex gap-2 text-sm p-2 rounded border ${o.severity === "warning" ? "border-amber-400/20 bg-amber-400/5 text-amber-300" : "border-border/50 text-foreground/80"}`}>
                <InfoIcon className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{typeof o === "string" ? o : o.text}</span>
              </div>
            ))}
          </div>
        )}

        {data.disclaimer && (
          <p className="text-[10px] text-muted-foreground font-mono border-t border-border/30 pt-2">{data.disclaimer}</p>
        )}
      </CardContent>
    </Card>
  );
}

function CalculatorCard({ data }: { data: any }) {
  const inputs = data.inputs ?? {};
  const result = data.result ?? {};

  return (
    <div className="border border-primary/20 bg-primary/5 rounded-lg overflow-hidden">
      <div className="bg-primary/10 px-4 py-2 border-b border-primary/20 text-xs font-mono font-bold uppercase text-primary flex items-center gap-2">
        <CalculatorIcon className="w-3.5 h-3.5" />
        {data.calculation_type ?? "Calculation"}
      </div>
      <div className="p-4 space-y-4">
        {Object.keys(inputs).length > 0 && (
          <div className="grid grid-cols-2 gap-1.5 text-xs font-mono">
            {Object.entries(inputs).map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-border/40 pb-1">
                <span className="text-muted-foreground capitalize">{k.replace(/_/g, " ")}</span>
                <span className="font-bold text-foreground">{String(v)}</span>
              </div>
            ))}
          </div>
        )}

        <div className="bg-background border rounded-md p-4 text-center">
          <div className="text-xs font-mono text-muted-foreground mb-1 uppercase tracking-widest">Result</div>
          {typeof result === "object" ? (
            <div className="space-y-1">
              {Object.entries(result).map(([k, v]) => (
                <div key={k} className="flex justify-between text-sm font-mono">
                  <span className="text-muted-foreground capitalize">{k.replace(/_/g, " ")}</span>
                  <span className="font-bold text-primary">{String(v)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-2xl font-bold font-mono text-primary">{String(result)}</div>
          )}
        </div>

        {data.explanation && (
          <p className="text-sm text-foreground/80">{data.explanation}</p>
        )}

        {data.disclaimer && (
          <p className="text-[10px] text-muted-foreground font-mono border-t border-border/30 pt-2">{data.disclaimer}</p>
        )}
      </div>
    </div>
  );
}

function RiskAnalysisCard({ data }: { data: any }) {
  const factors: any[] = data.risk_factors ?? [];
  const recs: string[] = data.recommendations ?? [];
  const riskVariant = (data.overall_risk === "high" || data.overall_risk === "very_high") ? "destructive" : data.overall_risk === "medium" ? "default" : "secondary";

  return (
    <Card className="bg-card border-border">
      <CardHeader className="bg-muted/30 border-b pb-3 pt-4 px-4 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-bold flex items-center gap-2 font-mono uppercase tracking-wider">
          <ShieldAlertIcon className="w-4 h-4 text-primary" />
          Risk Analysis
        </CardTitle>
        {data.overall_risk && (
          <Badge variant={riskVariant} className="capitalize">
            {data.overall_risk.replace(/_/g, " ")}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        {data.diversification_score != null && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-muted-foreground">Diversification Score</span>
              <span className="font-bold">{data.diversification_score}/100</span>
            </div>
            <Progress value={data.diversification_score} className="h-1.5 bg-muted" />
          </div>
        )}

        {data.volatility_assessment && (
          <div className="text-xs font-mono bg-muted/30 p-2 rounded border border-border/50 text-foreground/80">
            {data.volatility_assessment}
          </div>
        )}

        {factors.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold font-mono text-muted-foreground uppercase">Risk Factors</div>
            {factors.map((f: any, i: number) => (
              <div key={i} className="flex gap-2 text-xs p-2 rounded border border-destructive/20 bg-destructive/5">
                <span className="font-mono font-bold text-destructive/80 capitalize">
                  {typeof f === "string" ? f : f.factor}
                </span>
                {f.description && <span className="text-foreground/70">{f.description}</span>}
              </div>
            ))}
          </div>
        )}

        {recs.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold font-mono text-muted-foreground uppercase">Recommendations</div>
            {recs.map((r: string, i: number) => (
              <div key={i} className="flex gap-2 items-start text-sm">
                <ArrowRightIcon className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                <span className="text-foreground/90">{r}</span>
              </div>
            ))}
          </div>
        )}

        {data.disclaimer && (
          <p className="text-[10px] text-muted-foreground font-mono border-t border-border/30 pt-2">{data.disclaimer}</p>
        )}
      </CardContent>
    </Card>
  );
}

function GeneralSupportCard({ data }: { data: any }) {
  const resources: any[] = data.resources ?? [];

  return (
    <div className="space-y-3">
      <div className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
        {data.content}
      </div>
      {resources.length > 0 && (
        <div className="mt-2 border-t border-border/40 pt-3">
          <div className="text-[10px] font-mono text-muted-foreground uppercase mb-2">Further Reading</div>
          <div className="flex flex-col gap-1">
            {resources.map((r: any, i: number) => (
              typeof r === "string" ? (
                <span key={i} className="text-xs text-foreground/70 flex items-center gap-1.5">
                  <ArrowRightIcon className="w-3 h-3 text-primary" />
                  {r}
                </span>
              ) : (
                <a key={i} href={r.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1.5">
                  <ArrowRightIcon className="w-3 h-3" />
                  {r.title ?? r}
                </a>
              )
            ))}
          </div>
        </div>
      )}
      {data.disclaimer && (
        <p className="text-[10px] text-muted-foreground font-mono border-t border-border/30 pt-2">{data.disclaimer}</p>
      )}
    </div>
  );
}
