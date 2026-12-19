import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { Download, Lock, Receipt, User as UserIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/lib/auth";
import {
  formatNaira,
  paidProjectIds,
  paymentsApi,
  projectsApi,
  unwrap,
  type Payment,
  type Project,
} from "@/lib/api";
import { StatusBadge } from "@/components/status-badge";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard ɗina — Sayen-Script" },
      {
        name: "description",
        content:
          "Duba ayyukan da ka saya, tarihin biyan kuɗi da amintattun hanyoyin saukewa a Sayen-Script.",
      },
      { property: "og:title", content: "Dashboard ɗina — Sayen-Script" },
      {
        property: "og:description",
        content: "Your purchases, receipts and secure project downloads in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { isAuthenticated, ready, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (ready && !isAuthenticated) navigate({ to: "/auth", replace: true });
  }, [ready, isAuthenticated, navigate]);

  const paymentsQuery = useQuery({
    queryKey: ["payments", "mine"],
    queryFn: async () => unwrap<Payment>(await paymentsApi.list(), "payments"),
    enabled: isAuthenticated,
  });

  const projectsQuery = useQuery({
    queryKey: ["projects"],
    queryFn: async () => unwrap<Project>(await projectsApi.list(), "projects"),
    enabled: isAuthenticated,
  });

  const payments = paymentsQuery.data ?? [];
  const owned = useMemo(() => paidProjectIds(payments), [payments]);
  const purchased = useMemo(
    () => (projectsQuery.data ?? []).filter((p) => owned.has(p._id)),
    [projectsQuery.data, owned],
  );

  const totalSpent = payments
    .filter((p) => p.status === "success")
    .reduce((sum, p) => sum + (p.amount ?? 0), 0);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-semibold">My dashboard</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Purchases, receipts and secure downloads for {user?.email ?? "your account"}.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <StatCard label="Projects owned" value={String(purchased.length)} />
          <StatCard label="Transactions" value={String(payments.length)} />
          <StatCard label="Total spent" value={formatNaira(totalSpent)} />
        </div>

        <Tabs defaultValue="projects" className="mt-10">
          <TabsList>
            <TabsTrigger value="projects">
              <Download className="mr-2 size-4" /> My projects
            </TabsTrigger>
            <TabsTrigger value="payments">
              <Receipt className="mr-2 size-4" /> Payment history
            </TabsTrigger>
            <TabsTrigger value="account">
              <UserIcon className="mr-2 size-4" /> Account
            </TabsTrigger>
          </TabsList>

          <TabsContent value="projects" className="pt-6">
            {projectsQuery.isLoading || paymentsQuery.isLoading ? (
              <Skeleton className="h-40 rounded-xl" />
            ) : purchased.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
                  <Lock className="size-6 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    You haven't purchased any project yet.
                  </p>
                  <Button asChild size="sm">
                    <Link to="/">Browse marketplace</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {purchased.map((project) => (
                  <Card key={project._id} className="border-border/70 bg-gradient-surface">
                    <CardHeader>
                      <CardTitle className="text-base">{project.title}</CardTitle>
                      <CardDescription>
                        Project package · <Badge variant="secondary">Paid</Badge>
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex gap-2">
                      <Button size="sm" asChild disabled={!project.driveUrl}>
                        <a href={project.driveUrl ?? "#"} target="_blank" rel="noreferrer">
                          <Download className="mr-2 size-4" /> Download
                        </a>
                      </Button>
                      <Button size="sm" variant="secondary" asChild>
                        <Link to="/projects/$id" params={{ id: project._id }}>
                          Details
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="payments" className="pt-6">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Reference</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Channel</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                          No transactions yet.
                        </TableCell>
                      </TableRow>
                    )}
                    {payments.map((p) => (
                      <TableRow key={p._id}>
                        <TableCell className="max-w-[220px] truncate font-mono text-xs">
                          {p.reference}
                        </TableCell>
                        <TableCell>{formatNaira(p.amount ?? 0)}</TableCell>
                        <TableCell>
                          <StatusBadge status={p.status} />
                        </TableCell>
                        <TableCell className="text-muted-foreground">{p.channel ?? "—"}</TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="ghost" asChild>
                            <Link to="/payments/callback" search={{ reference: p.reference }}>
                              Verify
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="account" className="pt-6">
            <Card className="max-w-lg">
              <CardHeader>
                <CardTitle className="text-base">Account information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <Row label="Name" value={user?.name ?? "—"} />
                <Row label="Email" value={user?.email ?? "—"} />
                <Row label="User ID" value={user?._id ?? "—"} />
                <Row label="Role" value={user?.role ?? "user"} />
                <Row label="Status" value={user?.isActive === false ? "Suspended" : "Active"} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="border-border/70 bg-gradient-surface">
      <CardContent className="py-6">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-2 font-mono text-2xl font-semibold text-primary">{value}</p>
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 pb-2 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
