/** The router, for TanStack Router. Save as `router.tsx`. */
import { Link, useLocation, useRouter } from "@tanstack/react-router";
import type { ComponentProps, ComponentType } from "react";

/** The app's own route types do not know plain addresses, so they are left out here. */
const PlainLink = Link as unknown as ComponentType<Record<string, unknown>>;

/** A link inside the app. `to` is a plain address and may hold a query and a hash. */
export function AppLink({ to, ...props }: Omit<ComponentProps<"a">, "href"> & { to: string }) {
  const router = useRouter();
  const url = new URL(to, "http://app");
  return (
    <PlainLink
      {...props}
      to={url.pathname}
      // Otherwise the router also marks /orders as the current page on /orders?view=late.
      activeOptions={{ exact: true, includeSearch: true }}
      search={router.options.parseSearch?.(url.search) ?? {}}
      hash={url.hash ? url.hash.slice(1) : undefined}
    />
  );
}

export function usePath(): string {
  return useLocation({ select: (l) => l.pathname + l.searchStr });
}

export function useGo() {
  const router = useRouter();
  return (to: string, replace = false) =>
    replace ? router.history.replace(to) : router.history.push(to);
}
