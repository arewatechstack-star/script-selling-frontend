import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowRight, Search, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SiteHeader } from "@/components/site-header";
import {
  collectionId,
  collectionLabel,
  collectionsApi,
  formatNaira,
  projectPrice,
  projectsApi,
  unwrap,
  type Collection,
  type Project,
} from "@/lib/api";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sayen-Script — Lambar Tushe da Kayayyakin Dijital" },
      {
        name: "description",
        content:
          "Nemo lambar tushe, shirye-shiryen kwamfuta, rubutattun scripts da sauran kayayyakin dijital. Biya cikin aminci ta Flutterwave kuma ka sauke cikin sauƙi.",
      },
      { property: "og:title", content: "Sayen-Script — Kasuwar Kayayyakin Dijital" },
      {
        property: "og:description",
        content:
          "Gano ayyukan bincike da shirye-shiryen kwamfuta, biya cikin tsaro, sannan ka sauke abin da ka saya nan take.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Marketplace,
});

const ALL = "__all__";

function Marketplace() {
  const [search, setSearch] = useState("");
  const [collection, setCollection] = useState(ALL);
  const [availability, setAvailability] = useState(ALL);

  const { data, isLoading, error } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => unwrap<Project>(await projectsApi.list(), "projects"),
  });

  const collectionsQuery = useQuery({
    queryKey: ["collections"],
    queryFn: async () => unwrap<Collection>(await collectionsApi.list(), "collections"),
  });

  const projects = useMemo(() => data ?? [], [data]);
  const allCollections = useMemo(() => collectionsQuery.data ?? [], [collectionsQuery.data]);

  const collectionOptions = useMemo(() => {
    const names = new Set<string>();
    for (const p of projects) {
      for (const c of p.departmentCollections ?? p.collections ?? []) {
        names.add(collectionLabel(c, allCollections));
      }
    }
    for (const c of allCollections) names.add(c.name);
    return [...names];
  }, [projects, allCollections]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (q && !p.title.toLowerCase().includes(q)) return false;
      if (
        collection !== ALL &&
        !(p.collections ?? []).some((c) => collectionLabel(c, allCollections) === collection)
      )
        return false;
      if (availability === "available" && p.isAvailable === false) return false;
      if (availability === "unavailable" && p.isAvailable !== false) return false;
      return true;
    });
  }, [projects, search, collection, availability, allCollections]);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <section className="relative overflow-hidden border-b border-border/70 bg-gradient-hero">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <Badge variant="secondary" className="mb-5 gap-1.5">
            <Sparkles className="size-3.5" /> Source code, scripts &amp; digital tools
          </Badge>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight sm:text-6xl">
            Lambar tushe da kayayyakin dijital,{" "}
            <span className="text-gradient">a shirye domin saukewa nan take</span>
          </h1>
          <p lang="ha" className="mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
            Nemo lambar tushe, shirye-shiryen kwamfuta, scripts, samfura da sauran kayayyakin
            dijital. Biya cikin aminci ta Flutterwave, sannan ka samu hanyar saukewa ta musamman a
            asusunka.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <a href="#browse">
                Browse projects <ArrowRight className="ml-2 size-4" />
              </a>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link to="/dashboard">My downloads</Link>
            </Button>
          </div>
          <div className="mt-10 flex flex-wrap gap-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" /> Flutterwave-secured payments
            </span>
            <span className="flex items-center gap-2">
              <Zap className="size-4 text-primary" /> Instant secure downloads
            </span>
          </div>
        </div>
      </section>

      <main id="browse" className="mx-auto max-w-6xl px-4 py-14">
        <div className="mb-8 grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              maxLength={100}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by project title"
              className="pl-9"
              aria-label="Search projects"
            />
          </div>
          <FilterSelect
            value={collection}
            onChange={setCollection}
            options={collectionOptions}
            label="Collection"
          />
          <Select value={availability} onValueChange={setAvailability}>
            <SelectTrigger className="md:w-40" aria-label="Availability">
              <SelectValue placeholder="Availability" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All projects</SelectItem>
              <SelectItem value="available">Available now</SelectItem>
              <SelectItem value="unavailable">On request</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-xl" />
            ))}
          </div>
        )}

        {error && (
          <Card className="border-destructive/40">
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              {(error as Error).message}. Sign in and try again — the projects endpoint requires an
              account.
              <div className="mt-4">
                <Button asChild size="sm">
                  <Link to="/auth">Sign in</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {!isLoading && !error && filtered.length === 0 && (
          <p className="py-16 text-center text-sm text-muted-foreground">
            No projects match your filters yet.
          </p>
        )}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <ProjectCard key={project._id} project={project} collections={allCollections} />
          ))}
        </div>
      </main>
    </div>
  );
}

function FilterSelect({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  label: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="md:w-40" aria-label={label}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>All {label.toLowerCase()}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function ProjectCard({
  project,
  collections = [],
}: {
  project: Project;
  collections?: Collection[];
}) {
  const unavailable = project.isAvailable === false;
  return (
    <Card className="group flex flex-col border-border/70 bg-gradient-surface transition-all hover:-translate-y-1 hover:shadow-elegant">
      <CardHeader>
        <div className="mb-2 flex flex-wrap gap-2">
          {(project.departmentCollections ?? project.collections ?? []).slice(0, 3).map((c) => (
            <Badge key={collectionId(c)} variant="secondary">
              {collectionLabel(c, collections)}
            </Badge>
          ))}
          <Badge variant={unavailable ? "outline" : "default"}>
            {unavailable ? "On request" : "Available"}
          </Badge>
        </div>
        <CardTitle className="text-lg leading-snug">{project.title}</CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        <p className="line-clamp-3 text-sm text-muted-foreground">
          Complete project package with documentation and source files.
        </p>
      </CardContent>
      <CardFooter className="flex items-center justify-between border-t border-border/70 pt-4">
        <span className="font-mono text-base font-semibold text-primary">
          {formatNaira(projectPrice(project))}
        </span>
        <Button size="sm" asChild>
          <Link to="/projects/$id" params={{ id: project._id }}>
            {unavailable ? "Request project" : "View details"}
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
