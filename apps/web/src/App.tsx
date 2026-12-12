import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { createBrowserRouter, RouterProvider, type RouteObject } from "react-router";
import { ApplicationsPage } from "./applications/ApplicationsPage";
import { BoardPage } from "./board/BoardPage";
import { AppLayout } from "./components/AppLayout";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { PublicOnly, RequireAuth } from "./auth/guards";
import { LoginPage } from "./auth/LoginPage";
import { RegisterPage } from "./auth/RegisterPage";

function HomePlaceholder() {
  const { user } = useAuth();
  return <h1 className="font-display text-4xl font-semibold">Hi, {user?.name}</h1>;
}

function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-8 text-center">
      <div>
        <h1 className="font-display text-4xl font-semibold">Page not found</h1>
        <a href="/" className="mt-3 inline-block text-stamp underline">
          Go to your dashboard
        </a>
      </div>
    </main>
  );
}

export const routes: RouteObject[] = [
  {
    element: <PublicOnly />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "/", element: <HomePlaceholder /> },
          { path: "/board", element: <BoardPage /> },
          { path: "/applications", element: <ApplicationsPage /> },
        ],
      },
    ],
  },
  { path: "*", element: <NotFound /> },
];

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
    },
  });
}

const router = createBrowserRouter(routes);

export function App() {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  );
}
