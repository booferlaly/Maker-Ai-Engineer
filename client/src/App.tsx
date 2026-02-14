import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import SettingsPage from "@/pages/settings";
import AuditorPage from "@/pages/auditor";
import WorkforcePage from "@/pages/workforce";
import AgentsPage from "@/pages/agents";
import KnowledgePage from "@/pages/knowledge";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/agents" component={AgentsPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route path="/auditor" component={AuditorPage} />
      <Route path="/workforce" component={WorkforcePage} />
      <Route path="/knowledge" component={KnowledgePage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
