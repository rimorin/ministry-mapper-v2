# Test utilities

Shared helpers for Vitest. Import them from `@/utils/test`.

| File | What it gives you |
|---|---|
| `test-wrapper.tsx` | `render`, which wraps the component in the app's providers (Motion, i18next, theme, NiceModal) and takes a `locale` option; it also re-exports Testing Library and `userEvent` |
| `i18n.ts` | The i18next instance `render` uses |
| `browser-stubs.ts` | `setNavigatorShare`, `setNavigatorClipboard`, `setNavigatorGeolocation`, `setViewport`; undo them with `restoreBrowserStubs()` |
| `pwa-register.ts` | Stands in for `virtual:pwa-register`, which only exists in Vite builds (aliased in `vitest.config.ts`) |

```tsx
import { expect, test } from "vitest";
import { render, screen, userEvent } from "@/utils/test";

test("saves on click", async () => {
  const user = userEvent.setup();
  render(<SaveButton />);
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByText("Saved")).toBeInTheDocument();
});
```

Global setup lives in `src/setupTests.ts`: jest-dom matchers, fake IndexedDB, and stubs for browser APIs jsdom lacks. Add new jsdom gaps there, not in single tests.
