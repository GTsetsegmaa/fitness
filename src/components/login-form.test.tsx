import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LoginForm, type SignIn } from "./login-form";

const router = { replace: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  router.replace.mockClear();
  router.refresh.mockClear();
});

function fillAndSubmit(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Log in" }));
}

describe("LoginForm", () => {
  test("has email and password fields the phone can autofill", () => {
    render(<LoginForm signIn={vi.fn()} />);
    expect(screen.getByLabelText("Email").getAttribute("autocomplete")).toBe("username");
    expect(screen.getByLabelText("Password").getAttribute("type")).toBe("password");
    expect(screen.getByLabelText("Password").getAttribute("autocomplete")).toBe(
      "current-password",
    );
  });

  test("signs in with what was typed, then goes home", async () => {
    const signIn = vi.fn<SignIn>().mockResolvedValue({ error: null });
    render(<LoginForm signIn={signIn} />);

    fillAndSubmit("me@example.com", "correct horse battery");

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
    expect(signIn).toHaveBeenCalledWith("me@example.com", "correct horse battery");
    expect(router.refresh).toHaveBeenCalled();
  });

  test("shows the error and stays put when sign-in fails", async () => {
    const signIn = vi.fn<SignIn>().mockResolvedValue({ error: "Wrong email or password." });
    render(<LoginForm signIn={signIn} />);

    fillAndSubmit("me@example.com", "nope");

    expect((await screen.findByRole("alert")).textContent).toBe("Wrong email or password.");
    expect(router.replace).not.toHaveBeenCalled();
    // The button works again so you can retry.
    expect((screen.getByRole("button", { name: "Log in" }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  test("disables the button while signing in", async () => {
    let finish: (value: { error: string | null }) => void = () => {};
    const signIn = vi.fn<SignIn>(() => new Promise((resolve) => (finish = resolve)));
    render(<LoginForm signIn={signIn} />);

    fillAndSubmit("me@example.com", "correct horse battery");

    const button = await screen.findByRole("button", { name: "Logging in…" });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    finish({ error: null });
    await waitFor(() => expect(router.replace).toHaveBeenCalled());
  });
});
