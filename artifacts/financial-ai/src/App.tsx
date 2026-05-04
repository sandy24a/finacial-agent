import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Sidebar } from "@/components/sidebar";
import { ChatArea } from "@/components/chat-area";
import { useEffect } from "react";

const queryClient = new QueryClient();

function Layout({ children }: { children: React.ReactNode }) {
  // Ensure dark mode is applied
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <Sidebar />
      {children}
    </div>
  );
}

function EmptyChat() {
  return (
    <div className="flex-1 flex flex-col h-full bg-background items-center justify-center p-8">
      <div className="max-w-md text-center space-y-4">
        <h2 className="text-xl font-bold font-mono">Start a New Query</h2>
        <p className="text-muted-foreground text-sm">Select 'New Query' from the sidebar to interact with the FinTerm terminal.</p>
      </div>
    </div>
  );
}

function ChatRoute({ params }: { params: { id: string } }) {
  return <ChatArea conversationId={params.id} />;
}

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={EmptyChat} />
        <Route path="/c/:id" component={ChatRoute} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
