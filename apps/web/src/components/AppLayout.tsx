import clsx from "clsx";
import { KanbanSquare, LayoutDashboard, List, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { NavLink, Outlet } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { FlapText } from "./FlapText";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/board", label: "Board", icon: KanbanSquare, end: false },
  { to: "/applications", label: "Applications", icon: List, end: false },
];

export function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      {/* The wrapper stretches with the page so the dark column always reaches the bottom */}
      <div className="sticky top-0 z-20 bg-board lg:static">
      <header className="flex flex-col bg-board text-flap lg:sticky lg:top-0 lg:h-dvh lg:py-6">
        <div className="flex items-center justify-between gap-4 px-4 py-3 lg:block lg:px-5 lg:py-0">
          <NavLink to="/" aria-label="ApplyTrack home">
            <FlapText text="ApplyTrack" size="sm" />
          </NavLink>
          <button
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-flap-dim hover:text-flap lg:hidden"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Sign out
          </button>
        </div>

        <nav aria-label="Main" className="overflow-x-auto px-2 pb-2 lg:mt-10 lg:px-3 lg:pb-0">
          <ul className="flex gap-1 lg:flex-col">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    clsx(
                      "flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 font-display text-lg transition-colors",
                      isActive ? "bg-board-row text-flap" : "text-flap-dim hover:text-flap",
                    )
                  }
                >
                  <Icon className="size-4.5" aria-hidden="true" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto hidden border-t border-white/10 px-5 pt-4 lg:block">
          <p className="truncate text-sm text-flap">{user?.name}</p>
          <p className="truncate text-xs text-flap-dim">{user?.email}</p>
          <button
            onClick={logout}
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-flap-dim hover:text-flap"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </header>
      </div>

      <main className="min-w-0 px-4 py-6 sm:px-8 lg:py-10">
        <Outlet />
      </main>
    </div>
  );
}

/** Page title row with optional actions on the right. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-4xl font-semibold leading-tight">{title}</h1>
        {description && <p className="mt-1 text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}
