import { useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetConversationQueryKey } from "@workspace/api-client-react";
import type { Message } from "@workspace/api-client-react/src/generated/api.schemas";

export type StreamEvent = 
  | { type: "classifying" }
  | { type: "token"; content: string }
  | { type: "safety_blocked"; safety: any; message: string }
  | { type: "complete"; response: any }
  | { done: true };

export function useChatStream(conversationId: string) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamContent, setStreamContent] = useState("");
  const [streamState, setStreamState] = useState<"idle" | "classifying" | "generating" | "blocked" | "complete">("idle");
  const [parsedResponse, setParsedResponse] = useState<any>(null);
  
  const queryClient = useQueryClient();

  const sendMessage = useCallback(async (content: string) => {
    setIsStreaming(true);
    setStreamContent("");
    setStreamState("classifying");
    setParsedResponse(null);

    // Optimistically add user message to cache
    const tempId = `temp-${Date.now()}`;
    const userMsg: Message = {
      id: tempId,
      conversationId,
      role: "user",
      content,
      createdAt: new Date().toISOString()
    };

    queryClient.setQueryData(getGetConversationQueryKey(conversationId), (old: any) => {
      if (!old) return old;
      return {
        ...old,
        messages: [...old.messages, userMsg]
      };
    });

    try {
      const response = await fetch(`/api/financial-ai/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content })
      });

      if (!response.ok) throw new Error("Failed to send message");
      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let fullContent = "";

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data: StreamEvent = JSON.parse(line.slice(6));
                
                if (data.done) {
                  setStreamState("complete");
                  // Trigger a refetch to get the actual messages from the DB
                  queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(conversationId) });
                  break;
                }
                
                if (data.type === "classifying") {
                  setStreamState("classifying");
                } else if (data.type === "token") {
                  setStreamState("generating");
                  fullContent += data.content;
                  setStreamContent(fullContent);
                } else if (data.type === "safety_blocked") {
                  setStreamState("blocked");
                  setStreamContent(data.message);
                } else if (data.type === "complete") {
                  setStreamState("complete");
                  setParsedResponse(data.response);
                }
              } catch (e) {
                // Ignore parse errors for partial chunks
              }
            }
          }
        }
      }
    } catch (error) {
      console.error("Streaming error:", error);
      setStreamState("idle");
    } finally {
      setIsStreaming(false);
    }
  }, [conversationId, queryClient]);

  return {
    sendMessage,
    isStreaming,
    streamContent,
    streamState,
    parsedResponse
  };
}
