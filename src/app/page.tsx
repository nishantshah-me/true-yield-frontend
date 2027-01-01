import { HelloCard } from "@/components/hello-card";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { fetchHealth, fetchHello } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [helloResult, healthResult] = await Promise.allSettled([
    fetchHello(true),
    fetchHealth(true),
  ]);

  const initialHello = helloResult.status === "fulfilled" ? helloResult.value : null;
  const initialHealth = healthResult.status === "fulfilled" ? healthResult.value : null;
  const initialError =
    helloResult.status === "rejected"
      ? helloResult.reason instanceof Error
        ? helloResult.reason.message
        : "Unable to reach the FastAPI backend."
      : null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b bg-card/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
              TY
            </div>
            <span className="text-lg font-semibold tracking-tight">TrueYield</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-8 px-6 py-16">
        <div className="space-y-3 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Badge variant="secondary">Next.js</Badge>
            <Badge variant="secondary">shadcn/ui</Badge>
            <Badge variant="secondary">FastAPI</Badge>
            <Badge variant="secondary">PostgreSQL</Badge>
          </div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Welcome to TrueYield
          </h1>
          <p className="mx-auto max-w-md text-muted-foreground">
            Built on Officeous&apos;s tech stack with shadcn/ui as the sole component library.
          </p>
        </div>

        <HelloCard
          initialHello={initialHello}
          initialHealth={initialHealth}
          initialError={initialError}
        />
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        TrueYield &middot; FastAPI + PostgreSQL + Next.js + shadcn/ui
      </footer>
    </div>
  );
}
