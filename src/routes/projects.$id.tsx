import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, Download, Lock, Send, ShieldCheck } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/lib/auth";
import {
  collectionId,
  collectionLabel,
  collectionsApi,
  formatNaira,
  paidProjectIds,
  projectRequestsApi,
  paymentsApi,
  projectPrice,
  projectsApi,
  unwrap,
  unwrapOne,
  type Collection,
  type Payment,
  type Project,
} from "@/lib/api";

export const Route = createFileRoute("/projects/$id")({
  head: () => ({
    meta: [
      { title: "Project details — Sayen-Script" },
      {
        name: "description",
        content: "Review the project package, collections, availability and price before buying.",
      },
      { property: "og:title", content: "Project details — Sayen-Script" },
      {
        property: "og:description",
        content: "Product details with secure Flutterwave checkout and protected download.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProjectDetail,
});

function ProjectDetail() {
  const { id } = useParams({ from: "/projects/$id" });
  const { isAuthenticated, user, ready } = useAuth();
  const navigate = useNavigate();

  const projectQuery = useQuery({
    queryKey: ["project", id],
    queryFn: async () => unwrapOne<Project>(await projectsApi.get(id), "project"),
  });

  const collectionsQuery = useQuery({
    queryKey: ["collections"],
    queryFn: async () => unwrap<Collection>(await collectionsApi.list(), "collections"),
  });

  const paymentsQuery = useQuery({
    queryKey: ["payments", "mine"],
    queryFn: async () => unwrap<Payment>(await paymentsApi.list(), "payments"),
    enabled: isAuthenticated,
  });

  const project = projectQuery.data;
  const allCollections = collectionsQuery.data ?? [];
  const unavailable = project?.isAvailable === false;
  const owned = project ? paidProjectIds(paymentsQuery.data ?? []).has(project._id) : false;

  const buy = useMutation({
    mutationFn: async () => {
      if (!project) throw new Error("Project unavailable");
      const res = await paymentsApi.initialize({
        email: user?.email ?? "",
        amount: projectPrice(project),
        currency: "NGN",
        callback_url: `${window.location.origin}/payments/callback`,
        channels: ["card"],
        metadata: { projectId: project._id, projectTitle: project.title },
      });
      return res;
    },
    onSuccess: (res) => {
      if (res.authorizationUrl) {
        window.location.href = res.authorizationUrl;
      } else {
        toast.error("Payment could not be started. Please try again.");
      }
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Payment failed to start"),
  });

  function handleBuy() {
    if (!isAuthenticated) {
      navigate({ to: "/auth" });
      return;
    }
    buy.mutate();
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <Button variant="ghost" size="sm" asChild className="mb-6">
          <Link to="/">
            <ArrowLeft className="mr-2 size-4" /> Back to marketplace
          </Link>
        </Button>

        {projectQuery.isLoading && <Skeleton className="h-80 rounded-xl" />}

        {projectQuery.error && (
          <Card className="border-destructive/40">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              {(projectQuery.error as Error).message}
            </CardContent>
          </Card>
        )}

        {project && (
          <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
            <div>
              <div className="mb-3 flex flex-wrap gap-2">
                {(project.departmentCollections ?? project.collections ?? []).map((c) => (
                  <Badge key={collectionId(c)} variant="secondary">
                    {collectionLabel(c, allCollections)}
                  </Badge>
                ))}
                <Badge variant={unavailable ? "outline" : "default"}>
                  {unavailable ? "On request" : "Available"}
                </Badge>
              </div>
              <h1 className="text-3xl font-semibold sm:text-4xl">{project.title}</h1>
              <p className="mt-5 text-muted-foreground">
                Review the product details and included files before purchase. Available materials
                may include source code, scripts, documentation, or other digital resources.
              </p>

              {unavailable && (
                <>
                  <Separator className="my-8" />
                  <RequestForm projectId={project._id} />
                </>
              )}
            </div>

            <Card className="h-fit border-border/70 bg-gradient-surface lg:sticky lg:top-24">
              <CardHeader>
                <CardTitle className="font-mono text-3xl text-primary">
                  {formatNaira(projectPrice(project))}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {unavailable ? (
                  <p className="text-sm text-muted-foreground">
                    This project is not available yet. Send a request below and the team responds
                    within 48 hours.
                  </p>
                ) : owned ? (
                  <>
                    <p className="flex items-center gap-2 text-sm text-success">
                      <ShieldCheck className="size-4" /> Purchase verified
                    </p>
                    <Button className="w-full" asChild>
                      <a href={project.driveUrl ?? "#"} target="_blank" rel="noreferrer">
                        <Download className="mr-2 size-4" /> Download project
                      </a>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      className="w-full"
                      size="lg"
                      onClick={handleBuy}
                      disabled={buy.isPending || !ready}
                    >
                      {buy.isPending ? "Redirecting to Flutterwave…" : "Buy now"}
                    </Button>
                    <p className="flex items-start gap-2 text-xs text-muted-foreground">
                      <Lock className="mt-0.5 size-3.5 shrink-0" />
                      Download links stay locked until Flutterwave confirms your payment.
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}

const requestSchema = z.object({
  email: z.string().trim().email("Enter a valid email").max(255),
  phone: z.string().trim().min(7, "Enter a valid phone number").max(30),
  message: z.string().trim().max(1000).optional(),
});

function RequestForm({ projectId }: { projectId: string }) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const submit = useMutation({
    mutationFn: (input: { email: string; phone: string; message?: string }) =>
      projectRequestsApi.create(projectId, input),
    onSuccess: (res) => {
      setSent(true);
      toast.success(res.message ?? "Request submitted. We reply within 48 hours.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Request failed"),
  });

  if (sent) {
    return (
      <Card className="border-success/40">
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Your request was received. Expect a reply within 48 hours.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/70">
      <CardHeader>
        <CardTitle className="text-base">Request this project</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = requestSchema.safeParse({
              email,
              phone,
              message: message.trim() || undefined,
            });
            if (!parsed.success) {
              toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
              return;
            }
            submit.mutate({
              email: parsed.data.email,
              phone: parsed.data.phone,
              ...(parsed.data.message ? { message: parsed.data.message } : {}),
            });
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="req-email">Email</Label>
              <Input
                id="req-email"
                type="email"
                required
                maxLength={255}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="req-phone">Phone</Label>
              <Input
                id="req-phone"
                required
                maxLength={30}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="req-message">Message (optional)</Label>
            <Textarea
              id="req-message"
              rows={3}
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={submit.isPending}>
            <Send className="mr-2 size-4" />
            {submit.isPending ? "Sending…" : "Submit request"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
