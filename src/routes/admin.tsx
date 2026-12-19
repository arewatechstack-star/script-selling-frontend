import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Ban, CheckCircle2, FolderPlus, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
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
import { StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/lib/auth";
import {
  collectionsApi,
  collectionId,
  collectionLabel,
  formatNaira,
  paymentsApi,
  projectPrice,
  projectsApi,
  unwrap,
  usersApi,
  type Collection,
  type Payment,
  type Project,
  type User,
} from "@/lib/api";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin console — Sayen-Script" },
      {
        name: "description",
        content: "Manage projects, users, payments and orders from the Sayen-Script admin console.",
      },
      { property: "og:title", content: "Admin console — Sayen-Script" },
      {
        property: "og:description",
        content: "Full control over projects, users, transactions and order access.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const projectSchema = z.object({
  title: z.string().trim().min(3, "Title is required").max(200),
  price: z.coerce.number().min(0).max(10_000_000),
  driveUrl: z.string().trim().optional(),
  departmentCollections: z.array(z.string()),
  isAvailable: z.boolean(),
});

function AdminPage() {
  const { isAdmin, isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (ready && !isAuthenticated) navigate({ to: "/auth", replace: true });
  }, [ready, isAuthenticated, navigate]);

  if (ready && isAuthenticated && !isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <main className="mx-auto max-w-md px-4 py-24 text-center">
          <Ban className="mx-auto mb-4 size-8 text-destructive" />
          <h1 className="text-2xl font-semibold">Admin access required</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your account does not have administrator permissions.
          </p>
          <Button asChild className="mt-6">
            <Link to="/dashboard">Back to my dashboard</Link>
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-semibold">Admin console</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Manage projects, users, payments and order access.
        </p>

        <Tabs defaultValue="projects" className="mt-8">
          <TabsList className="flex-wrap">
            <TabsTrigger value="projects">Projects</TabsTrigger>
            <TabsTrigger value="collections">Collections</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="orders">Orders</TabsTrigger>
          </TabsList>

          <TabsContent value="projects" className="pt-6">
            <ProjectsPanel />
          </TabsContent>
          <TabsContent value="collections" className="pt-6">
            <CollectionsPanel />
          </TabsContent>
          <TabsContent value="users" className="pt-6">
            <UsersPanel />
          </TabsContent>
          <TabsContent value="payments" className="pt-6">
            <PaymentsPanel />
          </TabsContent>
          <TabsContent value="orders" className="pt-6">
            <OrdersPanel />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

/* ---------------- Projects ---------------- */

function ProjectsPanel() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Project | null>(null);
  const [open, setOpen] = useState(false);
  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);
  const [isAvailable, setIsAvailable] = useState(true);

  const collectionsQuery = useQuery({
    queryKey: ["collections"],
    queryFn: async () => unwrap<Collection>(await collectionsApi.list(), "collections"),
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => unwrap<Project>(await projectsApi.list(), "projects"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => projectsApi.remove(id),
    onSuccess: () => {
      toast.success("Project deleted");
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Delete failed"),
  });

  const save = useMutation({
    mutationFn: async ({ id, form }: { id?: string; form: FormData }) =>
      id ? projectsApi.update(id, form) : projectsApi.create(form),
    onSuccess: () => {
      toast.success("Project saved");
      setOpen(false);
      setEditing(null);
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Save failed"),
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw = new FormData(e.currentTarget);
    const parsed = projectSchema.safeParse({
      title: raw.get("title"),
      price: raw.get("price"),
      driveUrl: raw.get("driveUrl"),
      departmentCollections: raw.getAll("departmentCollections"),
      isAvailable: raw.get("isAvailable") === "true",
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }

    const form = new FormData();
    form.append("title", parsed.data.title);
    form.append("price", String(parsed.data.price));
    const driveUrl = parsed.data.driveUrl;
    if (driveUrl !== undefined) form.append("driveUrl", driveUrl);
    form.append("isAvailable", String(parsed.data.isAvailable));
    for (const collection of parsed.data.departmentCollections) {
      form.append("departmentCollections", collection);
    }
    const file = raw.get("document");
    if (file instanceof File && file.size > 0) form.append("document", file);

    save.mutate(editing ? { id: editing._id, form } : { form });
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-medium">All projects</h2>
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setSelectedCollections([]);
            setIsAvailable(true);
            setOpen(true);
          }}
        >
          <Plus className="mr-2 size-4" /> New project
        </Button>
      </div>

      {isLoading && <Skeleton className="h-40 rounded-xl" />}
      {error && <ErrorCard message={(error as Error).message} />}

      {data && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Drive link</TableHead>
                  <TableHead>Collections</TableHead>
                  <TableHead>Availability</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                      No projects yet.
                    </TableCell>
                  </TableRow>
                )}
                {data.map((p) => (
                  <TableRow key={p._id}>
                    <TableCell className="max-w-[260px] truncate font-medium">{p.title}</TableCell>
                    <TableCell>{formatNaira(projectPrice(p))}</TableCell>
                    <TableCell>
                      {p.driveUrl ? (
                        <a
                          href={p.driveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary underline-offset-4 hover:underline"
                        >
                          Open link
                        </a>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="max-w-[220px] truncate text-muted-foreground">
                      {(p.departmentCollections ?? p.collections ?? [])
                        .map((c) => collectionLabel(c, collectionsQuery.data))
                        .join(", ") || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={p.isAvailable === false ? "outline" : "secondary"}>
                        {p.isAvailable === false ? "Unavailable" : "Available"}
                      </Badge>
                    </TableCell>
                    <TableCell className="space-x-1 text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Edit project"
                        onClick={() => {
                          setEditing(p);
                          setSelectedCollections(
                            (p.departmentCollections ?? p.collections ?? []).map(collectionId),
                          );
                          setIsAvailable(p.isAvailable !== false);
                          setOpen(true);
                        }}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Delete project"
                        onClick={() => remove.mutate(p._id)}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit project" : "Add project"}</DialogTitle>
            <DialogDescription>
              Upload the project document or link an existing file URL.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={submit}>
            <Field label="Title" name="title" defaultValue={editing?.title} required />
            <Field
              label="Price (NGN)"
              name="price"
              type="number"
              defaultValue={editing?.price ? String(editing.price) : ""}
              required
            />
            <Field label="Drive link" name="driveUrl" defaultValue={editing?.driveUrl} />
            <div className="space-y-3">
              <Label>Collections</Label>
              {collectionsQuery.isLoading && <Skeleton className="h-8 w-40" />}
              <div className="grid gap-2 sm:grid-cols-2">
                {(collectionsQuery.data ?? []).map((collection) => (
                  <label key={collection._id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      name="departmentCollections"
                      value={collection._id}
                      checked={selectedCollections.includes(collection._id)}
                      onCheckedChange={(checked) =>
                        setSelectedCollections((current) =>
                          checked
                            ? [...new Set([...current, collection._id])]
                            : current.filter((id) => id !== collection._id),
                        )
                      }
                    />
                    {collection.name}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <Label htmlFor="isAvailable">Availability</Label>
                <p className="text-xs text-muted-foreground">
                  Show this project in the marketplace.
                </p>
              </div>
              <input type="hidden" name="isAvailable" value={String(isAvailable)} />
              <Switch id="isAvailable" checked={isAvailable} onCheckedChange={setIsAvailable} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="document">Project file (PDF or DOCX)</Label>
              <Input id="document" name="document" type="file" accept=".pdf,.docx" />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? "Saving…" : "Save project"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  required = false,
}: {
  label: string;
  name: string;
  defaultValue?: string | undefined;
  type?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        type={type}
        required={required}
        maxLength={500}
        defaultValue={defaultValue ?? ""}
      />
    </div>
  );
}

/* ---------------- Collections ---------------- */

function CollectionsPanel() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["collections"],
    queryFn: async () => unwrap<Collection>(await collectionsApi.list(), "collections"),
  });

  const create = useMutation({
    mutationFn: (value: string) => collectionsApi.create(value),
    onSuccess: () => {
      toast.success("Collection created");
      setName("");
      queryClient.invalidateQueries({ queryKey: ["collections"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Create failed"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => collectionsApi.remove(id),
    onSuccess: () => {
      toast.success("Collection deleted");
      queryClient.invalidateQueries({ queryKey: ["collections"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Delete failed"),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Collections</CardTitle>
        <CardDescription>Group projects into browsable collections.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = name.trim();
            if (trimmed.length < 2) {
              toast.error("Enter a collection name");
              return;
            }
            create.mutate(trimmed);
          }}
        >
          <Input
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
            placeholder="Collection name"
            aria-label="Collection name"
          />
          <Button type="submit" disabled={create.isPending}>
            <FolderPlus className="mr-2 size-4" /> Add
          </Button>
        </form>

        {isLoading && <Skeleton className="h-20 rounded-lg" />}
        {error && <ErrorCard message={(error as Error).message} />}
        <div className="flex flex-wrap gap-2">
          {(data ?? []).map((c) => (
            <span
              key={c._id}
              className="flex items-center gap-2 rounded-md border border-border bg-muted px-3 py-1.5 text-sm"
            >
              {c.name}
              <button
                type="button"
                aria-label={`Delete ${c.name}`}
                onClick={() => remove.mutate(c._id)}
                className="text-muted-foreground transition-colors hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
              </button>
            </span>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

/* ---------------- Users ---------------- */

function UsersPanel() {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["users"],
    queryFn: async () => unwrap<User>(await usersApi.list(), "users"),
  });

  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<User> }) => usersApi.update(id, patch),
    onSuccess: () => {
      toast.success("User updated");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Update failed"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => usersApi.remove(id),
    onSuccess: () => {
      toast.success("User deleted");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Delete failed"),
  });

  if (isLoading) return <Skeleton className="h-40 rounded-xl" />;
  if (error) return <ErrorCard message={(error as Error).message} />;

  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data ?? []).map((u) => (
              <TableRow key={u._id}>
                <TableCell className="font-medium">{u.name ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground">{u.email ?? "—"}</TableCell>
                <TableCell>
                  <Badge variant={u.role === "admin" ? "default" : "secondary"}>
                    {u.role ?? "user"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Switch
                    checked={u.isActive !== false}
                    aria-label="Toggle active"
                    onCheckedChange={(checked) =>
                      update.mutate({ id: u._id, patch: { isActive: checked } })
                    }
                  />
                </TableCell>
                <TableCell className="space-x-1 text-right">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      update.mutate({
                        id: u._id,
                        patch: { role: u.role === "admin" ? "user" : "admin" },
                      })
                    }
                  >
                    {u.role === "admin" ? "Make user" : "Make admin"}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Delete user"
                    onClick={() => remove.mutate(u._id)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

/* ---------------- Payments / Orders ---------------- */

function usePayments() {
  return useQuery({
    queryKey: ["payments", "all"],
    queryFn: async () => unwrap<Payment>(await paymentsApi.list(), "payments"),
  });
}

function PaymentsPanel() {
  const { data, isLoading, error } = usePayments();
  const verify = useMutation({
    mutationFn: (reference: string) => paymentsApi.verify(reference),
    onSuccess: (res) =>
      toast.success(`Payment status: ${res.payment?.status ?? res.message ?? "verified"}`),
    onError: (err) => toast.error(err instanceof Error ? err.message : "Verification failed"),
  });

  if (isLoading) return <Skeleton className="h-40 rounded-xl" />;
  if (error) return <ErrorCard message={(error as Error).message} />;

  const payments = data ?? [];
  const successful = payments.filter((p) => p.status === "success");
  const failed = payments.filter((p) => p.status === "failed" || p.status === "abandoned");

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <MiniStat label="Transactions" value={String(payments.length)} />
        <MiniStat label="Successful" value={String(successful.length)} />
        <MiniStat label="Failed / abandoned" value={String(failed.length)} />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Verify</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                    No transactions recorded.
                  </TableCell>
                </TableRow>
              )}
              {payments.map((p) => (
                <TableRow key={p._id}>
                  <TableCell className="max-w-[220px] truncate font-mono text-xs">
                    {p.reference}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{p.email ?? "—"}</TableCell>
                  <TableCell>{formatNaira(p.amount ?? 0)}</TableCell>
                  <TableCell>
                    <StatusBadge status={p.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={verify.isPending}
                      onClick={() => verify.mutate(p.reference)}
                    >
                      <CheckCircle2 className="mr-2 size-4" /> Verify
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function OrdersPanel() {
  const { data, isLoading, error } = usePayments();
  const projectsQuery = useQuery({
    queryKey: ["projects"],
    queryFn: async () => unwrap<Project>(await projectsApi.list(), "projects"),
  });

  if (isLoading) return <Skeleton className="h-40 rounded-xl" />;
  if (error) return <ErrorCard message={(error as Error).message} />;

  const titleFor = (id: unknown) => {
    if (typeof id !== "string") return "—";
    return (projectsQuery.data ?? []).find((p) => p._id === id)?.title ?? id;
  };

  const orders = (data ?? []).filter((p) => p.status === "success");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Completed orders</CardTitle>
        <CardDescription>
          Every verified purchase and the project access it unlocked.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Project</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead>Access</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  No completed orders yet.
                </TableCell>
              </TableRow>
            )}
            {orders.map((p) => (
              <TableRow key={p._id}>
                <TableCell className="max-w-[240px] truncate font-medium">
                  {titleFor((p.metadata ?? {})["projectId"])}
                </TableCell>
                <TableCell className="text-muted-foreground">{p.email ?? "—"}</TableCell>
                <TableCell>{formatNaira(p.amount ?? 0)}</TableCell>
                <TableCell className="max-w-[200px] truncate font-mono text-xs">
                  {p.reference}
                </TableCell>
                <TableCell>
                  <Badge className="border-success/40 bg-success/15 text-success" variant="outline">
                    Granted
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="border-border/70 bg-gradient-surface">
      <CardContent className="py-5">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-1 font-mono text-2xl font-semibold text-primary">{value}</p>
      </CardContent>
    </Card>
  );
}

function ErrorCard({ message }: { message: string }) {
  return (
    <Card className="border-destructive/40">
      <CardContent className="py-8 text-center text-sm text-muted-foreground">
        {message}
      </CardContent>
    </Card>
  );
}
