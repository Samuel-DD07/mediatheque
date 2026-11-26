import { QueryClient } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { App } from "@/app/App";
import { createRoutes } from "@/app/router";
import { useAuthStore, type User } from "@/features/auth";

/** Monte toute l'application sur une URL, avec un cache et un routeur neufs. */
export function renderApp(url: string, { user }: { user?: User } = {}) {
  if (user) useAuthStore.setState({ user });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }, // une erreur doit s'afficher tout de suite
  });
  const router = createMemoryRouter(createRoutes(queryClient), { initialEntries: [url] });
  render(<App queryClient={queryClient} router={router} />);
  return { router, queryClient, user: userEvent.setup() };
}
