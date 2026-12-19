import { expect, test, vi } from "vitest";
import { render } from "@testing-library/react";
import { SessionRefresher } from "./session-refresher";

test("asks the server for the session once, and renders nothing", () => {
  const refresh = vi.fn().mockResolvedValue(null);
  const { container } = render(<SessionRefresher refresh={refresh} />);
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(container.innerHTML).toBe("");
});

test("doesn't crash the page when the server can't be reached", () => {
  const refresh = vi.fn().mockRejectedValue(new Error("offline"));
  expect(() => render(<SessionRefresher refresh={refresh} />)).not.toThrow();
});
