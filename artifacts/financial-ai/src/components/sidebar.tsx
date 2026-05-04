import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useListConversations, useCreateConversation, useDeleteConversation } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PlusIcon, MessageSquare, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function Sidebar() {
  const [location, setLocation] = useLocation();
  const { data: conversations, isLoading } = useListConversations();
  const createConv = useCreateConversation();
  const deleteConv = useDeleteConversation();

  const handleCreate = () => {
    createConv.mutate({ data: { title: "New Conversation" } }, {
      onSuccess: (data) => {
        setLocation(`/c/${data.id}`);
      }
    });
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    deleteConv.mutate({ id }, {
      onSuccess: () => {
        if (location === `/c/${id}`) {
          setLocation("/");
        }
      }
    });
  };

  return (
    <div className="w-64 h-full border-r bg-sidebar text-sidebar-foreground flex flex-col">
      <div className="p-4 border-b">
        <h1 className="text-xl font-bold tracking-tight mb-4 flex items-center gap-2 text-primary">
          <span className="w-4 h-4 rounded-sm bg-primary block" />
          FinTerm
        </h1>
        <Button 
          onClick={handleCreate} 
          className="w-full justify-start font-medium" 
          disabled={createConv.isPending}
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          New Query
        </Button>
      </div>
      
      <ScrollArea className="flex-1 p-2">
        <div className="space-y-1">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-md" />
            ))
          ) : conversations?.length === 0 ? (
            <p className="text-xs text-muted-foreground p-2 text-center">No history.</p>
          ) : (
            conversations?.map((conv) => {
              const isActive = location === `/c/${conv.id}`;
              return (
                <Link 
                  key={conv.id} 
                  href={`/c/${conv.id}`}
                  className={`flex items-center justify-between px-3 py-2 text-sm rounded-md transition-colors group ${
                    isActive ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "hover:bg-sidebar-accent/50 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{conv.title || "New Conversation"}</span>
                  </div>
                  <button 
                    onClick={(e) => handleDelete(e, conv.id)}
                    className="opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </Link>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
