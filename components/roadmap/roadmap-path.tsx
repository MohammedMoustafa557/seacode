"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { CheckCircle2, Lock, Play, ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/auth-context";
import { supabase } from "@/lib/supabase";

type NodeStatus = "completed" | "current" | "locked" | "in_progress";

interface Lesson {
  id: string;
  title: string;
  completed: boolean;
}

interface RoadmapNode {
  id: string;
  label: string;
  description: string;
  status: NodeStatus;
  modules: Lesson[];
  xp: number;
}

export function RoadmapPath() {
  const [selectedNode, setSelectedNode] = useState<RoadmapNode | null>(null);
  const [roadmapNodes, setRoadmapNodes] = useState<RoadmapNode[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchRoadmapData = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase.rpc("get_roadmap_for_user", {
          p_user_id: user.id,
        });

        if (error) throw error;
        setRoadmapNodes(data || []);
      } catch (error: any) {
        console.error("Error fetching roadmap:", error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchRoadmapData();
  }, [user]);

  return (
    <>
      <div className="relative mx-auto max-w-4xl overflow-hidden rounded-xl bg-card p-8">
        {/* Background wave pattern */}
        <svg
          className="absolute inset-0 h-full w-full opacity-10"
          viewBox="0 0 800 400"
          preserveAspectRatio="none"
        >
          <path
            d="M0,200 Q100,100 200,200 T400,200 T600,200 T800,200 L800,400 L0,400 Z"
            fill="currentColor"
            className="text-primary"
          />
          <path
            d="M0,250 Q100,150 200,250 T400,250 T600,250 T800,250 L800,400 L0,400 Z"
            fill="currentColor"
            className="text-accent opacity-50"
          />
        </svg>

        {loading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-card/50">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {!loading && roadmapNodes.length === 0 && (
          <div className="relative z-10 flex h-48 flex-col items-center justify-center text-center">
            <h3 className="text-lg font-semibold">خريطة الطريق فارغة</h3>
            <p className="text-muted-foreground">
              ابدأ بالاشتراك في أحد المسارات أو الدورات التعليمية لبدء رحلتك.
            </p>
            <Button asChild className="mt-4">
              <a href="/tracks">استكشف المسارات</a>
            </Button>
          </div>
        )}

        {/* Roadmap nodes */}
        <div className="relative z-10">
          {/* Connection line */}
          <svg
            className="absolute left-0 top-16 h-8 w-full"
            viewBox="0 0 800 50"
            preserveAspectRatio="none"
          >
            <path
              d="M40,25 Q120,10 200,25 T360,25 T520,25 T680,25 T760,25"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeDasharray="8,4"
              className="text-border"
            />
          </svg>

          <div className="flex min-h-[200px] items-start justify-between">
            {roadmapNodes.map((node, index) => (
              <div
                key={node.id}
                className="flex flex-col items-center"
                style={{ flex: 1 }}
              >
                <button
                  onClick={() => setSelectedNode(node)}
                  disabled={node.status === "locked"}
                  className={cn(
                    "group relative flex h-20 w-20 items-center justify-center rounded-2xl border-2 transition-all",
                    node.status === "completed" &&
                      "border-green-500 bg-green-500/20 hover:bg-green-500/30",
                    node.status === "current" &&
                      "animate-pulse border-primary bg-primary/20 ring-4 ring-primary/30 hover:bg-primary/30",
                    node.status === "locked" &&
                      "cursor-not-allowed border-muted bg-muted/50 opacity-60"
                  )}
                >
                  {node.status === "completed" ? (
                    <CheckCircle2 className="h-10 w-10 text-green-500" />
                  ) : node.status === "current" ? (
                    <Play className="h-10 w-10 text-primary" />
                  ) : (
                    <Lock className="h-8 w-8 text-muted-foreground" />
                  )}

                  {/* XP badge */}
                  {node.status !== "locked" && (
                    <span className="absolute -right-2 -top-2 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">
                      +{node.xp}
                    </span>
                  )}
                </button>

                <div className="mt-4 text-center">
                  <p
                    className={cn(
                      "font-semibold",
                      node.status === "completed" && "text-green-500",
                      node.status === "current" && "text-primary",
                      node.status === "locked" && "text-muted-foreground"
                    )}
                  >
                    {node.label}
                  </p>
                  <p className="mt-1 max-w-[120px] text-xs text-muted-foreground">
                    {node.description}
                  </p>
                </div>

                {/* Progress indicator for current */}
                {node.status === "current" && node.modules?.length > 0 && (
                  <div className="mt-3 w-24">
                    <Progress
                      value={
                        (node.modules.filter((m) => m.completed).length /
                          node.modules.length) *
                        100
                      }
                      className="h-1.5"
                    />
                    <p className="mt-1 text-center text-xs text-muted-foreground">
                      {node.modules.filter((m) => m.completed).length}/
                      {node.modules.length} modules
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Node detail drawer */}
      <Sheet open={!!selectedNode} onOpenChange={() => setSelectedNode(null)}>
        <SheetContent>
          {selectedNode && (
            <>
              <SheetHeader>
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      "flex h-12 w-12 items-center justify-center rounded-xl",
                      selectedNode.status === "completed"
                        ? "bg-green-500/20"
                        : "bg-primary/20"
                    )}
                  >
                    {selectedNode.status === "completed" ? (
                      <CheckCircle2 className="h-6 w-6 text-green-500" />
                    ) : (
                      <Play className="h-6 w-6 text-primary" />
                    )}
                  </div>
                  <div className="flex-1">
                    <SheetTitle>{selectedNode.label}</SheetTitle>
                    <SheetDescription>
                      {selectedNode.description}
                    </SheetDescription>
                  </div>
                </div>
              </SheetHeader>

              <div className="mt-6 space-y-4">
                {selectedNode.modules?.length > 0 && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        Progress
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {selectedNode.modules.filter((m) => m.completed).length}
                        /{selectedNode.modules.length} completed
                      </span>
                    </div>
                    <Progress
                      value={
                        (selectedNode.modules.filter((m) => m.completed)
                          .length /
                          selectedNode.modules.length) *
                        100
                      }
                    />
                  </>
                )}

                <div className="space-y-2">
                  <h4 className="font-semibold text-foreground">الدروس</h4>
                  {selectedNode.modules.map((module, index) => (
                    <Link
                      key={index}
                      href={`/classroom/${selectedNode.id}?lesson=${module.id}`}
                    >
                      <div
                        className={cn(
                          "flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-secondary",
                          module.completed
                            ? "border-green-500/30 bg-green-500/10"
                            : "border-border bg-secondary"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          {module.completed ? (
                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                          ) : (
                            <div className="h-5 w-5 rounded-full border-2 border-muted-foreground" />
                          )}
                          <span
                            className={cn(
                              "text-sm",
                              module.completed
                                ? "text-green-500"
                                : "text-foreground"
                            )}
                          >
                            {module.title}
                          </span>
                        </div>
                        {!module.completed && (
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="flex items-center justify-between rounded-lg bg-accent/20 p-3">
                  <span className="text-sm text-muted-foreground">
                    XP Reward
                  </span>
                  <Badge variant="secondary">{selectedNode.xp} XP</Badge>
                </div>

                {selectedNode.status === "current" && (
                  <Button className="w-full">Continue Learning</Button>
                )}
                {selectedNode.status === "completed" && (
                  <Button variant="outline" className="w-full bg-transparent">
                    Review Material
                  </Button>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
