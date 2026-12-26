import { openDB, type IDBPDatabase } from "idb";
import { MY_LINKS_KEY, PUBLISHER_ACCOUNT_KEY } from "./constants";
import type { QueuedOp, typeInterface, unitDetails } from "./interface";
import { safeStorage } from "./safeStorage";

const DB_NAME = "ministry-mapper-smartsync";
const STORE_OPS = "pending-ops";
const STORE_CACHE = "address-cache";
const DB_VERSION = 1;
const ASSIGNMENT_KEY_PREFIX = "mm-assignment-";
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

type StoredOp = QueuedOp & {
  opKey: string;
  failCount?: number;
  // Set just before a server write begins. Survives a crash; resetAllInFlight()
  // clears it on the next startup so the op can be safely retried.
  inFlightAt?: number;
};

type SmartSyncDB = IDBPDatabase<{
  [STORE_OPS]: {
    key: string;
    value: StoredOp;
    indexes: { by_assignment: string };
  };
  [STORE_CACHE]: {
    key: string;
    value: { assignmentId: string; data: unknown; cachedAt: number };
  };
}>;

// Singleton: reuse the same IDB connection for the lifetime of the page.
let dbPromise: ReturnType<typeof openDB<SmartSyncDB>> | null = null;

// Safari Private Browsing blocks IndexedDB entirely — the global doesn't exist.
export const IDB_AVAILABLE = typeof indexedDB !== "undefined";

function openSmartSyncDB(): ReturnType<typeof openDB<SmartSyncDB>> {
  if (!IDB_AVAILABLE) return Promise.reject(new Error("IndexedDB unavailable"));
  if (!dbPromise) {
    dbPromise = openDB<SmartSyncDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const store = db.createObjectStore(STORE_OPS, { keyPath: "opKey" });
        store.createIndex("by_assignment", "assignmentId");
        db.createObjectStore(STORE_CACHE, { keyPath: "assignmentId" });
      },
      // Another tab is already open on an older version and is blocking our
      // upgrade. Notify the UI so it can prompt the publisher to close other tabs.
      blocked() {
        window.dispatchEvent(new CustomEvent("mm-idb-blocked"));
      },
      // We are blocking another tab's upgrade. Close our connection and reload
      // so the waiting tab can proceed.
      blocking() {
        void dbPromise?.then((db) => db.close());
        dbPromise = null;
        window.location.reload();
      },
      terminated() {
        // Browser closed the connection (storage pressure). Reset so the next
        // call re-opens a fresh connection.
        dbPromise = null;
      }
    });
  }
  return dbPromise;
}

export { generateRecordId as generateAddressId } from "./recordId";

/**
 * Enqueue or replace a queued op for an address.
 * Uses a deterministic key (`assignmentId:addressId`) so `db.put` is an atomic
 * upsert — the latest save for each address always wins.
 *
 * When an op already exists for this address, `initialOptionIds` is preserved
 * from the FIRST queued op (the true server baseline). This prevents a second
 * offline edit from overwriting the original removal intent — e.g. if the user
 * changes A→B then B→C while offline, the flush correctly removes A (not B).
 */
export async function enqueueOp(op: QueuedOp): Promise<void> {
  try {
    const db = await openSmartSyncDB();
    const opKey = `${op.assignmentId}:${op.addressId}`;
    // Single readwrite transaction: the get + put are atomic, preventing a
    // concurrent tab from reading the same baseline between our read and write
    // and overwriting the preserved initialOptionIds.
    const tx = db.transaction(STORE_OPS, "readwrite");
    const existing = await tx.store.get(opKey);

    let storedOp: StoredOp;
    if (existing?.kind === "create") {
      // A later offline update to an address that was also created offline:
      // keep the create semantics (kind + createPayload) and merge in the new
      // field values so the single flush op represents the full intended state.
      storedOp = {
        ...op,
        opKey,
        kind: "create",
        createPayload: existing.createPayload,
        initialOptionIds: existing.initialOptionIds
      };
    } else if (existing) {
      // Update upsert — preserve initialOptionIds from the first queued op
      // (true server baseline) so offline chains don't lose removal intent.
      storedOp = { ...op, opKey, initialOptionIds: existing.initialOptionIds };
    } else {
      storedOp = { ...op, opKey };
    }
    await tx.store.put(storedOp);
    await tx.done;
  } catch {
    // IDB unavailable (e.g. Safari Private Browsing) — op is not queued
  }
}

export async function getQueue(assignmentId: string): Promise<StoredOp[]> {
  try {
    const db = await openSmartSyncDB();
    return db.getAllFromIndex(STORE_OPS, "by_assignment", assignmentId);
  } catch {
    return [];
  }
}

export async function getAllPendingOps(): Promise<StoredOp[]> {
  try {
    const db = await openSmartSyncDB();
    return db.getAll(STORE_OPS);
  } catch {
    return [];
  }
}

export async function removeFromQueue(opKey: string): Promise<void> {
  try {
    const db = await openSmartSyncDB();
    await db.delete(STORE_OPS, opKey);
  } catch {
    // IDB unavailable
  }
}

/**
 * Returns the `ts` of a queued op, or undefined if the op no longer exists.
 * Used by flushQueue to detect mid-flush upserts: if the stored ts is newer
 * than the snapshot ts, the op was superseded and must not be deleted.
 */
export async function getOpTs(opKey: string): Promise<number | undefined> {
  try {
    const db = await openSmartSyncDB();
    const op = await db.get(STORE_OPS, opKey);
    return op?.ts;
  } catch {
    return undefined;
  }
}

async function mutateOp(
  opKey: string,
  mutate: (op: StoredOp) => StoredOp
): Promise<StoredOp | undefined> {
  try {
    const db = await openSmartSyncDB();
    const tx = db.transaction(STORE_OPS, "readwrite");
    const op = await tx.store.get(opKey);
    if (!op) {
      await tx.done;
      return undefined;
    }
    const updated = mutate(op);
    await tx.store.put(updated);
    await tx.done;
    return updated;
  } catch {
    return undefined;
  }
}

/**
 * Increments the fail counter for a queued op and persists it.
 * Returns the updated fail count, or 0 if the op no longer exists.
 */
export async function incrementFailCount(opKey: string): Promise<number> {
  const updated = await mutateOp(opKey, (op) => ({
    ...op,
    failCount: (op.failCount ?? 0) + 1
  }));
  return updated?.failCount ?? 0;
}

// Returns the op's ts so flushQueue can compare it against getOpTs after the
// server write, without a second IDB read of the same record.
export async function markInFlight(opKey: string): Promise<number | undefined> {
  const updated = await mutateOp(opKey, (op) => ({
    ...op,
    inFlightAt: Date.now()
  }));
  return updated?.ts;
}

export async function clearInFlight(opKey: string): Promise<void> {
  await mutateOp(opKey, (op) => {
    const updated = { ...op };
    delete updated.inFlightAt;
    return updated;
  });
}

// On startup: any op still marked in-flight survived a crash mid-write.
// Reset so the op retries cleanly rather than being treated as a duplicate.
export async function resetAllInFlight(): Promise<void> {
  try {
    const db = await openSmartSyncDB();
    const tx = db.transaction(STORE_OPS, "readwrite");
    const ops = await tx.store.getAll();
    for (const op of ops) {
      if (op.inFlightAt !== undefined) {
        const updated = { ...op };
        delete updated.inFlightAt;
        await tx.store.put(updated);
      }
    }
    await tx.done;
  } catch {
    // IDB unavailable
  }
}

export interface AddressCacheEntry {
  data: Record<string, unitDetails>;
  /** Unix ms timestamp of when the cache was last written from a server fetch. */
  cachedAt: number;
}

export async function saveAddressCache(
  assignmentId: string,
  data: Record<string, unitDetails>
): Promise<void> {
  try {
    const db = await openSmartSyncDB();
    await db.put(STORE_CACHE, { assignmentId, data, cachedAt: Date.now() });
  } catch {
    // Quota exceeded or IDB unavailable — fail silently
  }
}

export async function loadAddressCache(
  assignmentId: string
): Promise<AddressCacheEntry | null> {
  try {
    const db = await openSmartSyncDB();
    const entry = await db.get(STORE_CACHE, assignmentId);
    if (!entry) return null;
    const cachedAt = entry.cachedAt ?? 0;
    if (Date.now() - cachedAt > CACHE_TTL_MS) {
      void db.delete(STORE_CACHE, assignmentId);
      return null;
    }
    return { data: entry.data as Record<string, unitDetails>, cachedAt };
  } catch {
    return null;
  }
}

export function saveAssignmentCache(linkId: string, data: unknown): void {
  try {
    localStorage.setItem(
      ASSIGNMENT_KEY_PREFIX + linkId,
      JSON.stringify({ data, cachedAt: Date.now() })
    );
  } catch {
    // localStorage may be full or unavailable (private browsing)
  }
}

// A link's messages are saved beside it, so its instructions show offline.
export const linkMessagesKey = (linkId: string) => `${linkId}-messages`;

const MESSAGES_SEEN_SUFFIX = "-messagesSeen";
export const messagesSeenKey = (linkId: string) =>
  linkId + MESSAGES_SEEN_SUFFIX;

async function deleteAddressCache(assignmentId: string): Promise<void> {
  try {
    const db = await openSmartSyncDB();
    await db.delete(STORE_CACHE, assignmentId);
  } catch {
    // IDB unavailable
  }
}

function deleteLinkContents(linkId: string): void {
  void deleteAddressCache(linkId);
  localStorage.removeItem(ASSIGNMENT_KEY_PREFIX + linkMessagesKey(linkId));
  localStorage.removeItem(messagesSeenKey(linkId));
}

export function deleteAssignmentCache(linkId: string): void {
  try {
    deleteLinkContents(linkId);
    localStorage.removeItem(ASSIGNMENT_KEY_PREFIX + linkId);
  } catch {
    // localStorage may be unavailable (private browsing)
  }
}

export function loadAssignmentCache<T>(linkId: string): T | null {
  try {
    const raw = localStorage.getItem(ASSIGNMENT_KEY_PREFIX + linkId);
    if (!raw) return null;
    const entry = JSON.parse(raw) as { data: T; cachedAt?: number };
    if (Date.now() - (entry.cachedAt ?? 0) > CACHE_TTL_MS) {
      localStorage.removeItem(ASSIGNMENT_KEY_PREFIX + linkId);
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

// Edits still waiting to sync stay queued: they are work not yet saved
// anywhere else.
export async function clearSavedMaps(): Promise<void> {
  safeStorage.remove(MY_LINKS_KEY);
  safeStorage.remove(PUBLISHER_ACCOUNT_KEY);
  Object.keys(localStorage)
    .filter(
      (key) =>
        key.startsWith(ASSIGNMENT_KEY_PREFIX) ||
        key.endsWith(MESSAGES_SEEN_SUFFIX)
    )
    .forEach((key) => localStorage.removeItem(key));
  const db = await openSmartSyncDB();
  await db.clear(STORE_CACHE);
}

// A link that ran out while the app was closed, or a map not opened again,
// would otherwise keep its addresses on the phone. An expired link's details
// stay for their week, so opening it without signal still says it expired.
export async function dropOutdatedSavedMaps(): Promise<void> {
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(ASSIGNMENT_KEY_PREFIX)) continue;
    const linkId = key.slice(ASSIGNMENT_KEY_PREFIX.length);
    const saved = loadAssignmentCache<{ expiry_date?: string }>(linkId);
    // Nothing saved means the details just passed their week.
    if (
      !saved ||
      (saved.expiry_date && Date.parse(saved.expiry_date) <= Date.now())
    ) {
      deleteLinkContents(linkId);
    }
  }
  const db = await openSmartSyncDB();
  const tx = db.transaction(STORE_CACHE, "readwrite");
  for (const entry of await tx.store.getAll()) {
    if (Date.now() - (entry.cachedAt ?? 0) > CACHE_TTL_MS) {
      await tx.store.delete(entry.assignmentId);
    }
  }
  await tx.done;
}

/**
 * Returns the rendered type array for a pending op.
 * Prefers `newTypes` (stored at enqueue time) for accuracy; falls back to
 * reconstructing from `desiredOptionIds` when newTypes is absent.
 */
export function applyOpTypes(
  op: Pick<QueuedOp, "desiredOptionIds" | "newTypes">,
  optionCodeMap: Map<string, string>
): typeInterface[] {
  if (op.newTypes) return op.newTypes;
  return op.desiredOptionIds.map((id) => ({
    id,
    code: optionCodeMap.get(id) ?? "",
    aoId: undefined
  }));
}
