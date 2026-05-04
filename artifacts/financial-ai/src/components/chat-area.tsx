import { useState, useRef, useEffect } from "react";
import { SendIcon, BotIcon, UserIcon, ArrowRightIcon, TerminalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGetConversation } from "@workspace/api-client-react";
import { useChatStream } from "@/hooks/use-chat-stream";
import { MessageBubble } from "./message-bubble";

const EXAMPLE_QUERIES = [
  "How is my portfolio doing if I hold AAPL, TSLA, and MSFT?",
  "Should I invest $5000 in Tesla for 1 year?",
  "Analyze the risk of a tech-heavy portfolio",
  "Calculate compound interest on $10,000 at 7% for 10 years"
];

export function ChatArea({ conversationId }: { conversationId: string }) {
  const { data: conversation, isLoading } = useGetConversation(conversationId, {
    query: { enabled: !!conversationId }
  });
  
  const { sendMessage, isStreaming, streamContent, streamState, parsedResponse } = useChatStream(conversationId);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.messages, streamContent]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isStreaming) return;
    sendMessage(input.trim());
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (isLoading) {
    return <div className="flex-1 flex items-center justify-center bg-background"><TerminalIcon className="w-6 h-6 animate-pulse text-muted-foreground" /></div>;
  }

  const messages = conversation?.messages || [];
  const hasMessages = messages.length > 0;

  return (
    <div className="flex-1 flex flex-col h-full bg-background relative">
      <ScrollArea className="flex-1 p-4 md:p-8">
        <div className="max-w-3xl mx-auto space-y-8 pb-32">
          {!hasMessages && (
            <div className="mt-20 flex flex-col items-center text-center space-y-6">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <TerminalIcon className="w-6 h-6 text-primary" />
              </div>
              <h2 className="text-2xl font-bold font-mono tracking-tight">FinTerm Terminal Ready</h2>
              <p className="text-muted-foreground max-w-md">
                Precision-grade financial analysis. Ask about portfolio health, market research, or calculate strategies.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full mt-8">
                {EXAMPLE_QUERIES.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setInput(q);
                      sendMessage(q);
                    }}
                    className="text-left p-4 rounded-lg border border-border/50 bg-card hover:border-primary/50 hover:bg-primary/5 transition-all text-sm group"
                  >
                    <span className="text-foreground">{q}</span>
                    <ArrowRightIcon className="w-3.5 h-3.5 text-primary opacity-0 group-hover:opacity-100 mt-2 transition-opacity" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <MessageBubble key={msg.id || i} message={msg} />
          ))}

          {isStreaming && (
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded bg-primary flex items-center justify-center shrink-0">
                <BotIcon className="w-4 h-4 text-primary-foreground" />
              </div>
              <div className="flex-1 space-y-2">
                {streamState === "classifying" && (
                  <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground animate-pulse">
                    <TerminalIcon className="w-3 h-3" />
                    Analyzing query context...
                  </div>
                )}
                {streamState === "blocked" && (
                  <div className="p-4 rounded-lg border border-destructive/50 bg-destructive/10 text-destructive text-sm font-mono">
                    [SECURITY OVERRIDE] {streamContent}
                  </div>
                )}
                {(streamState === "generating" || streamState === "complete") && (
                  parsedResponse ? (
                    <MessageBubble message={{ role: "assistant", content: JSON.stringify(parsedResponse) } as any} />
                  ) : (
                    <div className="font-mono text-sm whitespace-pre-wrap">{streamContent}</div>
                  )
                )}
              </div>
            </div>
          )}
          
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background to-transparent pt-10">
        <div className="max-w-3xl mx-auto">
          <form 
            onSubmit={handleSubmit}
            className="relative flex items-center bg-card border rounded-xl overflow-hidden focus-within:ring-1 focus-within:ring-primary/50 transition-all shadow-lg"
          >
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Query financial terminal..."
              className="min-h-[60px] max-h-[200px] resize-none border-0 focus-visible:ring-0 px-4 py-4 bg-transparent font-sans"
              rows={1}
            />
            <Button 
              type="submit" 
              size="icon" 
              className="absolute right-2 bottom-2 rounded-lg"
              disabled={!input.trim() || isStreaming}
            >
              <SendIcon className="w-4 h-4" />
            </Button>
          </form>
          <div className="text-center mt-2">
            <span className="text-[10px] text-muted-foreground font-mono">AI can make mistakes. Verify important information.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
