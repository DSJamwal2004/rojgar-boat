import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppRoutes } from "./App";
import { AuthProvider } from "./lib/auth";
import { LangProvider } from "./lib/i18n";
import { ToastProvider } from "./components/Toast";
import { reasonText, money } from "./lib/format";

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn((url) => {
    const body = String(url).includes("/meta/stats") ? { workers: 25, completedJobs: 6, categories: 16 } : [];
    return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(body)) });
  });
  global.IntersectionObserver = class {
    observe() {}
    disconnect() {}
  };
  window.scrollTo = jest.fn();
});

function renderAt(path) {
  return render(
    <LangProvider>
      <AuthProvider>
        <ToastProvider>
          <MemoryRouter initialEntries={[path]}>
            <AppRoutes />
          </MemoryRouter>
        </ToastProvider>
      </AuthProvider>
    </LangProvider>
  );
}

test("home page explains both sides of the marketplace", async () => {
  renderAt("/");
  expect(screen.getByText("Someone needs work done.")).toBeInTheDocument();
  expect(screen.getAllByText("I need a worker").length).toBeGreaterThan(0);
  expect(screen.getAllByText("I want work").length).toBeGreaterThan(0);
  expect(screen.getByRole("search")).toBeInTheDocument();
  // Real stats from the API, not invented numbers
  expect(await screen.findByText("25")).toBeInTheDocument();
});

test("language toggle switches to Hindi", () => {
  renderAt("/");
  fireEvent.click(screen.getByRole("button", { name: "हिन्दी में देखें" }));
  expect(screen.getByText("किसी को काम करवाना है।")).toBeInTheDocument();
});

test("all 16 service categories are shown", () => {
  renderAt("/");
  expect(screen.getByText("Plumber")).toBeInTheDocument();
  expect(screen.getByText("General Labour")).toBeInTheDocument();
  expect(screen.getAllByRole("link").filter((a) => a.getAttribute("href")?.startsWith("/find?category=")).length).toBe(16);
});

test("protected pages send logged-out visitors to login", async () => {
  renderAt("/post");
  expect(await screen.findByText("Welcome back")).toBeInTheDocument();
});

test("match reasons are human readable", () => {
  expect(reasonText({ code: "distance", km: 2.5 })).toBe("About 2.5 km from you");
  expect(reasonText({ code: "new_worker" })).toMatch(/not penalised/);
  expect(money({ amount: 1500, unit: "day" }, (k) => ({ "c.perday": "/day" }[k]))).toBe("₹1,500/day");
});
