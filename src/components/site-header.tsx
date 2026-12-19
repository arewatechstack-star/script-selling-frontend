import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, LogOut, Menu, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand-logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth";

export function SiteHeader() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    logout();
    navigate({ to: "/auth", replace: true });
  }

  const nav = (
    <>
      <Link
        to="/"
        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        activeProps={{ className: "text-sm text-foreground font-medium" }}
        activeOptions={{ exact: true }}
      >
        Marketplace
      </Link>
      {isAuthenticated && (
        <Link
          to="/dashboard"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          activeProps={{ className: "text-sm text-foreground font-medium" }}
        >
          Dashboard
        </Link>
      )}
      {isAdmin && (
        <Link
          to="/admin"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          activeProps={{ className: "text-sm text-foreground font-medium" }}
        >
          Admin
        </Link>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
        <Link
          to="/"
          className="rounded-md bg-black px-2.5 py-1.5 shadow-sm transition-opacity hover:opacity-90"
          aria-label="Sayen-Script home"
        >
          <BrandLogo className="hidden sm:inline-flex" />
          <BrandLogo compact className="sm:hidden" />
        </Link>

        <nav className="hidden items-center gap-6 md:flex">{nav}</nav>

        <div className="ml-auto flex items-center gap-2">
          {isAuthenticated ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="sm">
                  {user?.name ?? "Account"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">
                  {user?.email ?? "Signed in"}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate({ to: "/dashboard" })}>
                  <LayoutDashboard className="mr-2 size-4" /> My dashboard
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem onClick={() => navigate({ to: "/admin" })}>
                    <ShieldCheck className="mr-2 size-4" /> Admin console
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 size-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button size="sm" onClick={() => navigate({ to: "/auth" })}>
              Sign in
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Toggle navigation"
            onClick={() => setOpen((v) => !v)}
          >
            <Menu className="size-4" />
          </Button>
        </div>
      </div>
      {open && (
        <nav className="flex flex-col gap-3 border-t border-border/70 px-4 py-4 md:hidden">
          {nav}
        </nav>
      )}
    </header>
  );
}
