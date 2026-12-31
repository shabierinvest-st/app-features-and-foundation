/** The router, for react-router-dom 6 or 7. Save as `router.tsx`. */
import type { ComponentProps } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

/** A link inside the app. `to` is a plain address and may hold a query and a hash. */
export function AppLink({ to, ...props }: Omit<ComponentProps<"a">, "href" | "ref"> & { to: string }) {
  return <Link to={to} {...props} />;
}

export function usePath(): string {
  const { pathname, search } = useLocation();
  return pathname + search;
}

export function useGo() {
  const navigate = useNavigate();
  return (to: string, replace = false) => navigate(to, { replace });
}
