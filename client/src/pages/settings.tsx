import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui-card";
import { useSettings, useUpdateSettings } from "@/hooks/use-maker";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertUserSchema, type InsertUser } from "@shared/schema";
import { useEffect } from "react";
import { Loader2, Save, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

export default function SettingsPage() {
  const { data: settings, isLoading } = useSettings();
  const { mutate: updateSettings, isPending } = useUpdateSettings();
  const { toast } = useToast();

  const form = useForm<InsertUser>({
    resolver: zodResolver(insertUserSchema),
    defaultValues: {
      relevanceProjectId: "",
      relevanceRegion: "",
      relevanceApiKey: "",
      mindpalApiKey: "",
    }
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        relevanceProjectId: settings.relevanceProjectId || "",
        relevanceRegion: settings.relevanceRegion || "",
        relevanceApiKey: settings.relevanceApiKey || "",
        mindpalApiKey: settings.mindpalApiKey || "",
      });
    }
  }, [settings, form]);

  const onSubmit = (data: InsertUser) => {
    updateSettings(data, {
      onSuccess: () => {
        toast({
          title: "Settings Saved",
          description: "Your platform configurations have been updated.",
        });
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      }
    });
  };

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
          Platform Settings
        </h1>
        <p className="text-muted-foreground mt-2">
          Configure your connections to AI agent platforms.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          {isLoading ? (
            <div className="h-96 w-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Relevance AI Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Relevance.ai Configuration</CardTitle>
                  <CardDescription>
                    Connect to your Relevance AI project to manage agents.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Project ID</label>
                      <input 
                        {...form.register("relevanceProjectId")}
                        className="w-full bg-background border border-input px-4 py-2.5 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                        placeholder="e.g. project-xyz"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Region</label>
                      <input 
                        {...form.register("relevanceRegion")}
                        className="w-full bg-background border border-input px-4 py-2.5 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                        placeholder="e.g. us-east-1"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">API Key</label>
                    <input 
                      type="password"
                      {...form.register("relevanceApiKey")}
                      className="w-full bg-background border border-input px-4 py-2.5 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                      placeholder="sk-..."
                    />
                    <p className="text-xs text-muted-foreground">
                      Your API key is stored locally for this session.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Mindpal Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Mindpal Configuration</CardTitle>
                  <CardDescription>
                    Connect to your Mindpal workspace.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Mindpal API Key</label>
                    <input 
                      type="password"
                      {...form.register("mindpalApiKey")}
                      className="w-full bg-background border border-input px-4 py-2.5 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                      placeholder="mp-..."
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-8 py-3 bg-primary text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 active:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-5 h-5" />
                      Save Configuration
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="lg:col-span-1 space-y-6">
          <Card className="bg-gradient-to-br from-secondary/50 to-card border-none">
            <CardHeader>
              <CardTitle className="text-lg">Security Note</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Maker requires API keys to interact with your agent platforms. 
                In this version, keys are stored in a secure backend database table associated with your user session.
                <br /><br />
                Ensure you only paste keys from trusted environments.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
