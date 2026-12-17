import { Link, NavLink } from "react-router-dom";
import { House, Layers3, UserRound } from "lucide-react";

const links = [
  { to: "/dashboard", label: "Início", Icon: House },
  { to: "/profile", label: "Perfil", Icon: UserRound },
];

export default function BottomNavigation() {
  return (
    <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur md:top-0 md:bottom-auto md:border-t-0 md:border-b md:px-8 md:py-0">
      <div className="page-wrap flex items-center justify-between md:h-17">
        <Link to="/dashboard" className="hidden items-center gap-2.5 rounded-lg text-xl font-extrabold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring md:inline-flex">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-white">
            <Layers3 className="size-5" aria-hidden="true" />
          </span>
          MemDeck
        </Link>
        <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-2 md:mx-0 md:w-auto">
          {links.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} end className={({ isActive }) => `flex min-w-20 flex-col items-center justify-center gap-1 rounded-xl px-3 py-2 text-sm font-extrabold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring md:flex-row md:gap-2 ${isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
              <Icon className="size-5 md:size-4" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}
