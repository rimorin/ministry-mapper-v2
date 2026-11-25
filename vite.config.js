import path from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { visualizer } from "rollup-plugin-visualizer";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import { VitePWA } from "vite-plugin-pwa";
import packageJson from "./package.json" with { type: "json" };

const __dirname = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(() => {
  const isProduction = process.env.NODE_ENV === "production";
  const isCI = !!process.env.CI;
  const isAnalyze = !!process.env.ANALYZE;

  return {
    define: {
      "import.meta.env.VITE_APP_VERSION": JSON.stringify(packageJson.version)
    },
    build: {
      target: "esnext",
      outDir: "build",
      sourcemap: "hidden",
      rolldownOptions: {
        output: {
          // Rolldown's native chunking API. Do NOT switch back to a
          // manualChunks() function: Rolldown's emulation of it mis-assigns
          // react/react-dom/jsx-runtime into vendor-base-ui, which drags the
          // entire ~87 kB-gzip Base UI chunk onto the initial preload path.
          // Explicit priorities guarantee react wins every overlapping match.
          codeSplitting: {
            groups: [
              // React core — ultra-stable, isolated for long-term caching.
              // Highest priority so no other group can ever capture it.
              {
                name: "vendor-react",
                test: /node_modules\/(react|react-dom|scheduler)\//,
                priority: 100
              },
              // Sentry SDK — large SDK, independent release cadence
              {
                name: "vendor-sentry",
                test: /node_modules\/@sentry\//,
                priority: 90
              },
              // i18n stack — separate change cadence from react
              { name: "vendor-i18n", test: /i18next/, priority: 80 },
              // PocketBase SDK — monolithic (no tree-shaking), separate for cache granularity
              {
                name: "vendor-pocketbase",
                test: /node_modules\/pocketbase\//,
                priority: 80
              },
              // nice-modal is imported at app entry (Provider) — keep it tiny and isolated
              // so no lazy UI chunk is pulled into the initial modulepreload chain
              {
                name: "vendor-nice-modal",
                test: /nice-modal-react/,
                priority: 80
              },
              // Base UI helpers the Button, Input and toast manager need at app
              // entry. Kept apart from vendor-base-ui so the initial preload path
              // does not download the dialog/popover/toast subtrees. The negative
              // lookaheads keep the popup machinery (positioning, swipe dismiss,
              // composite lists, scroll lock) out; Rolldown resolves any chunk
              // cycle by pulling modules back in, so a wrong exclusion only costs
              // size, never correctness — check this chunk stays ~10 kB gzip and
              // does not import vendor-base-ui after upgrading Base UI.
              {
                name: "vendor-base-ui-core",
                test: /node_modules\/@base-ui\/utils\/(?!useScrollLock)|node_modules\/@base-ui\/react\/(esm\/)?(internals\/(?!composite|useAnchorPositioning)|utils\/(?!useSwipeDismiss|popups|FloatingPortalLite|usePositioner|useAnchoredPopupScrollLock|InternalBackdrop|scrollable)|button\/|merge-props\/|use-render\/|toast\/createToastManager|floating-ui-react\/utils)|node_modules\/@floating-ui\/utils\//,
                priority: 80
              },
              // Base UI drawer subtree — only mobile bottom-sheets render it, so it
              // must not ride in vendor-base-ui, which every dialog open downloads
              {
                name: "vendor-base-ui-drawer",
                test: /node_modules\/@base-ui\/react\/(esm\/)?drawer\//,
                priority: 75
              },
              // Base UI + floating-ui — lazy (only loads when first modal/dialog opens)
              {
                name: "vendor-base-ui",
                test: /@base-ui\/react|@base-ui\/utils|@floating-ui/,
                priority: 70
              },
              // Form stack — all form modals are React.lazy(), never on critical path
              {
                name: "vendor-forms",
                test: /node_modules\/react-hook-form\//,
                priority: 70
              },
              // Icons — own release cadence, tree-shaking confirmed working (~50 icons used)
              {
                name: "vendor-icons",
                test: /node_modules\/lucide-react\//,
                priority: 70
              },
              // Calendar — react-day-picker + date-fns; only used in lazy-loaded modals
              {
                name: "vendor-calendar",
                test: /node_modules\/(react-day-picker|date-fns|@date-fns)\//,
                priority: 70
              },
              // Drag-and-drop — only the three reorder modals use it. Kept apart
              // from react-window so the admin map list doesn't download it.
              { name: "vendor-dnd", test: /@dnd-kit/, priority: 70 },
              // Leaflet mapping stack
              { name: "vendor-mapping", test: /leaflet/, priority: 70 }
              // No catch-all node_modules group: a group ships as one file, so
              // one module needed at entry drags every lazy-only library in it
              // (input-otp, motion's layout engine) onto first paint. Ungrouped
              // modules follow their importers instead.
            ]
          }
        }
      }
    },
    server: {
      port: 3000
    },
    plugins: [
      tailwindcss(),
      babel({ presets: [reactCompilerPreset()] }),
      react(),
      isAnalyze && visualizer(),
      isProduction &&
        sentryVitePlugin({
          org: process.env.SENTRY_ORG,
          project: process.env.SENTRY_PROJECT,
          authToken: process.env.SENTRY_AUTH_TOKEN,
          telemetry: false,
          release: {
            name: process.env.npm_package_version
          },
          bundleSizeOptimizations: {
            excludeDebugStatements: true,
            excludeTracing: true,
            excludeReplayIframe: true,
            excludeReplayShadowDom: true,
            excludeReplayCanvas: true,
            excludeReplayWorker: true
          },
          sourcemaps: {
            filesToDeleteAfterUpload: ["./build/**/*.map"]
          }
        }),
      VitePWA({
        strategies: "generateSW",
        registerType: "autoUpdate",
        injectRegister: "auto",
        // Use the existing site.webmanifest — don't generate a new one
        manifest: false,
        workbox: {
          globPatterns: ["**/*.{js,css,html}"],
          // Exclude translation chunks from precache — they are large (~18–42 kB each)
          // and users only ever need 1 language. Runtime CacheFirst handles them instead.
          globIgnores: ["**/translation-*.js"],
          navigateFallback: "/index.html",
          // Prevent the SW from intercepting direct file navigations (e.g. .json,
          // .webmanifest, .ico) and serving index.html in their place.
          navigateFallbackDenylist: [/\.[a-z]{2,6}$/i],
          inlineWorkboxRuntime: true,
          // Shows push notifications in browsers without declarative push.
          importScripts: ["push-sw.js"],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              // Cache translation chunks on first use; keep up to 4 (covers language
              // switching) and expire after 30 days to pick up translation updates.
              urlPattern: /\/assets\/translation-[^/]+\.js$/,
              handler: "CacheFirst",
              options: {
                cacheName: "translations",
                expiration: {
                  maxEntries: 4,
                  maxAgeSeconds: 60 * 60 * 24 * 30
                }
              }
            }
          ]
        },
        devOptions: {
          enabled: false
        }
      })
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src")
      }
    }
  };
});
