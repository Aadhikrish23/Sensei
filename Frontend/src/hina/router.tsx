// What "react-router-dom" means in the Hina build: Hina's own router, with
// Sensei's links moved under the address Hina gives it.
import type * as Router from "react-router-dom";
import { forwardRef, useCallback, useMemo } from "react";
import { strip, under } from "./paths";

const host = (window as unknown as { HinaShared: { ReactRouterDOM: typeof Router } }).HinaShared
  .ReactRouterDOM;

export const { Routes, Route, Outlet, useParams, useSearchParams } = host;

export const Link = forwardRef<HTMLAnchorElement, Router.LinkProps>(({ to, ...props }, ref) => (
  <host.Link {...props} to={under(to)} ref={ref} />
));

export const NavLink = forwardRef<HTMLAnchorElement, Router.NavLinkProps>(({ to, ...props }, ref) => (
  <host.NavLink {...props} to={under(to)} ref={ref} />
));

export const Navigate = ({ to, ...props }: Router.NavigateProps) => (
  <host.Navigate {...props} to={under(to)} />
);

export function useNavigate() {
  const navigate = host.useNavigate();
  return useCallback(
    (to: Router.To | number, options?: Router.NavigateOptions) =>
      typeof to === "number" ? navigate(to) : navigate(under(to), options),
    [navigate],
  );
}

export function useLocation() {
  const location = host.useLocation();
  return useMemo(() => ({ ...location, pathname: strip(location.pathname) }), [location]);
}
