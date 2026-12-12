import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { tokenStore } from "../lib/api";
import { mockApi, testUser } from "../test/fake-api";
import { renderApp } from "../test/render";

afterEach(() => vi.unstubAllGlobals());

describe("authentication flow", () => {
  it("sends signed-out visitors to the sign-in page", async () => {
    mockApi({});
    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });

  it("signs in, stores the token and opens the app", async () => {
    mockApi({ "POST /auth/login": () => ({ status: 200, body: { user: testUser, token: "t0k3n" } }) });
    const user = userEvent.setup();
    renderApp("/login");

    await user.type(await screen.findByLabelText("Email"), "bram@example.com");
    await user.type(screen.getByLabelText("Password"), "s3cure-pass");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("heading", { name: /Hi, Bram Naibaho/ })).toBeInTheDocument();
    expect(tokenStore.get()).toBe("t0k3n");
  });

  it("shows the server message for wrong credentials", async () => {
    mockApi({
      "POST /auth/login": () => ({ status: 401, body: { error: { message: "Invalid email or password" } } }),
    });
    const user = userEvent.setup();
    renderApp("/login");

    await user.type(await screen.findByLabelText("Email"), "bram@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  it("shows field errors next to the right inputs when registering", async () => {
    mockApi({
      "POST /auth/register": () => ({
        status: 400,
        body: {
          error: {
            message: "Validation failed",
            details: { password: ["Password must be at least 8 characters"] },
          },
        },
      }),
    });
    const user = userEvent.setup();
    renderApp("/register");

    await user.type(await screen.findByLabelText("Name"), "Bram");
    await user.type(screen.getByLabelText("Email"), "bram@example.com");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    const password = screen.getByLabelText("Password");
    expect(await screen.findByText("Password must be at least 8 characters")).toBeInTheDocument();
    expect(password).toHaveAttribute("aria-invalid", "true");
  });

  it("restores a session from a stored token", async () => {
    tokenStore.set("saved");
    mockApi({ "GET /auth/me": () => ({ status: 200, body: { user: testUser } }) });
    renderApp("/");

    expect(await screen.findByRole("heading", { name: /Hi, Bram Naibaho/ })).toBeInTheDocument();
  });

  it("drops an expired token and asks to sign in again", async () => {
    tokenStore.set("expired");
    mockApi({ "GET /auth/me": () => ({ status: 401, body: { error: { message: "Invalid or expired token" } } }) });
    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(tokenStore.get()).toBeNull();
  });
});
