import { Link } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70 bg-card/30">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-3">
          <Link
            to="/"
            aria-label="Sayen-Script home"
            className="inline-flex rounded-md bg-black px-2 py-1 shadow-sm"
          >
            <BrandLogo className="[&_img]:h-8" />
          </Link>
          <p lang="ha" className="max-w-xl text-sm text-muted-foreground">
            Sayen-Script na taimaka maka ka gano lambar tushe, scripts, kayan aikin dijital da
            ayyukan bincike, ka biya cikin aminci, sannan ka sauke su cikin sauƙi.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} Sayen-Script</p>
      </div>
    </footer>
  );
}
