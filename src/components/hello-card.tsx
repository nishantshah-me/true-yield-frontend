"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  RefreshCw,
  Server,
} from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  fetchHealth,
  fetchHello,
  type HealthResponse,
  type HelloResponse,
} from "@/lib/api";

interface HelloCardProps {
  initialHello: HelloResponse | null;
  initialHealth: HealthResponse | null;
  initialError: string | null;
}

export function HelloCard({
  initialHello,
  initialHealth,
  initialError,
}: HelloCardProps) {
  const [hello, setHello] = useState<HelloResponse | null>(initialHello);
  const [health, setHealth] = useState<HealthResponse | null>(initialHealth);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(!initialHello && !initialError);

  const loadFromApi = useCallback(async (showToast = false) => {
    setLoading(true);
    setError(null);

    try {
      const [helloResult, healthResult] = await Promise.allSettled([
        fetchHello(false),
        fetchHealth(false),
      ]);

      if (helloResult.status === "fulfilled") {
        setHello(helloResult.value);
        if (showToast) {
          toast.success(`API responded: ${helloResult.value.message}`);
        }
      } else {
        setHello(null);
        const message =
          helloResult.reason instanceof Error
            ? helloResult.reason.message
            : "Unable to reach the FastAPI backend.";
        setError(message);
        if (showToast) {
          toast.error(message);
        }
      }

      if (healthResult.status === "fulfilled") {
        setHealth(healthResult.value);
      } else {
        setHealth(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialHello) {
      void loadFromApi(false);
    }
  }, [initialHello, loadFromApi]);

  const apiConnected = hello !== null;
  const dbConnected = health?.database === "ok";

  return (
    <Card className="w-full max-w-xl">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1.5">
          <CardTitle className="text-xl">Backend Connection</CardTitle>
          <CardDescription>
            Live response from <code className="text-xs font-mono">GET /api/v1/hello</code>
          </CardDescription>
        </div>
        <Badge variant={apiConnected ? "default" : "destructive"}>
          {apiConnected ? (
            <>
              <CheckCircle2 className="size-3" />
              Connected
            </>
          ) : (
            <>
              <AlertCircle className="size-3" />
              Offline
            </>
          )}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-5">
        {loading ? (
          <div className="space-y-3 rounded-lg border bg-muted/50 p-6">
            <Skeleton className="h-9 w-52" />
            <Skeleton className="h-4 w-64" />
          </div>
        ) : error ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Could not reach the TrueYield API</AlertTitle>
            <AlertDescription>
              <p>{error}</p>
              <p className="text-xs">
                Make sure the FastAPI backend is running on{" "}
                <code className="font-mono">
                  {process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}
                </code>
                .
              </p>
            </AlertDescription>
          </Alert>
        ) : hello ? (
          <div className="rounded-lg border bg-secondary/60 p-6 text-center">
            <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              API Response
            </p>
            <h2 className="mt-2 text-4xl font-bold tracking-tight text-foreground">
              {hello.message}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Served by {hello.service} v{hello.version}
            </p>
          </div>
        ) : null}

        <Separator />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-md border px-3 py-2.5 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Server className="size-4" />
              FastAPI
            </span>
            <Badge variant={apiConnected ? "secondary" : "outline"}>
              {apiConnected ? "Online" : "Unreachable"}
            </Badge>
          </div>

          <div className="flex items-center justify-between rounded-md border px-3 py-2.5 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Database className="size-4" />
              PostgreSQL
            </span>
            <Badge variant={dbConnected ? "secondary" : "outline"}>
              {dbConnected ? "Connected" : "Unavailable"}
            </Badge>
          </div>
        </div>
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {hello
            ? `Last fetched: ${new Date(hello.timestamp).toLocaleString()}`
            : "Waiting for backend response"}
        </span>
        <Button onClick={() => void loadFromApi(true)} disabled={loading} size="sm">
          <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} />
          Call API Again
        </Button>
      </CardFooter>
    </Card>
  );
}
