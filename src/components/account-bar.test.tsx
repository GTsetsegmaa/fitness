import { expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { AccountBar } from "./account-bar";

test("shows who is signed in and a log out button", () => {
  render(<AccountBar email="me@example.com" signOutAction={vi.fn()} />);
  expect(screen.getByText("Signed in as me@example.com")).toBeDefined();
  expect(screen.getByRole("button", { name: "Log out" })).toBeDefined();
});
