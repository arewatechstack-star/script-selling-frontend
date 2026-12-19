import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SiteHeader } from "@/components/site-header";
import { formatNaira, paymentsApi } from "@/lib/api";
import { StatusBadge } from "@/components/status-badge";

const searchSchema = z.object({
  reference: z.string().trim().max(120).optional(),
  trxref: z.string().trim().max(120).optional(),
  tx_ref: z.string().trim().max(120).optional(),
});

export const Route = createFileRoute("/payments/callback")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Verifying payment — Sayen-Script" },
      {
        name: "description",
        content:
          "We are confirming your Flutterwave payment and unlocking your secure download link.",
      },
      { property: "og:title", content: "Verifying payment — Sayen-Script" },
      {
        property: "og:description",
        content: "Payment verification and secure download unlock.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PaymentCallback,
});

function PaymentCallback() {
  const search = Route.useSearch();
  const reference = search.tx_ref ?? search.reference ?? search.trxref ?? "";

  const { data, isLoading, error } = useQuery({
    queryKey: ["verify", reference],
    queryFn: () => paymentsApi.verify(reference),
    enabled: Boolean(reference),
    retry: 1,
  });

  const payment = data?.payment;
  const projectId =
    typeof payment?.metadata?.["projectId"] === "string"
      ? (payment.metadata["projectId"] as string)
      : null;
  const succeeded = payment?.status === "success";

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-lg px-4 py-20">
        <Card className="border-border/70 bg-gradient-surface">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3">
              {isLoading ? (
                <Loader2 className="size-8 animate-spin text-primary" />
              ) : succeeded ? (
                <CheckCircle2 className="size-8 text-success" />
              ) : (
                <XCircle className="size-8 text-destructive" />
              )}
            </div>
            <CardTitle>
              {isLoading
                ? "Verifying your payment…"
                : succeeded
                  ? "Payment confirmed"
                  : "Payment not confirmed"}
            </CardTitle>
            <CardDescription>
              {!reference
                ? "No payment reference was supplied."
                : isLoading
                  ? "Confirming your Flutterwave payment — this only takes a moment."
                  : succeeded
                    ? "Your download is now unlocked in your dashboard."
                    : ((error as Error | null)?.message ??
                      data?.message ??
                      "This payment has not been completed.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {payment && (
              <div className="space-y-2 rounded-lg border border-border/70 bg-card/60 p-4 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Reference</span>
                  <span className="truncate font-mono text-xs">{payment.reference}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Amount</span>
                  <span>{formatNaira(payment.amount ?? 0)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <StatusBadge status={payment.status} />
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {succeeded && projectId && (
                <Button asChild>
                  <Link to="/projects/$id" params={{ id: projectId }}>
                    Go to project
                  </Link>
                </Button>
              )}
              <Button variant={succeeded ? "secondary" : "default"} asChild>
                <Link to="/dashboard">My dashboard</Link>
              </Button>
              <Button variant="ghost" asChild>
                <Link to="/">Marketplace</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
