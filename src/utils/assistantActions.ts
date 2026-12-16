import type {
  AssistantProposal,
  ProposalCandidate,
  ProposalItem,
  ProposalPerson,
  ProposalState,
  SharedLocation
} from "../hooks/useAssistant";
import type { CongregationMember } from "./helpers/getcongregationmembers";
import { namesOf } from "./helpers/getcongregationmembers";
import {
  ClientResponseError,
  type RecordOptions,
  type SendOptions
} from "pocketbase";
import { ANALYTICS_EVENTS, trackEvent } from "./analytics";
import { batchUpdateAddress, fetchAddressOptionMap } from "./addressUpdate";
import addHours from "./helpers/addhours";
import { isValidCoordinate } from "./helpers/maphelpers";
import * as db from "./pocketbase";
import { getFirstItemOfList, getList, getUser, pb } from "./pocketbase";

// The backend's audit log marks what the assistant changed by this header.
const SOURCE = { "X-Source": "assistant" };
const fromAssistant = <T extends SendOptions>(options?: T) => ({
  ...options,
  headers: { ...options?.headers, ...SOURCE }
});
const callFunction = (path: string, options: SendOptions) =>
  db.callFunction(path, fromAssistant(options));
const createData = (
  collection: string,
  body: Record<string, unknown>,
  options?: RecordOptions
) => db.createData(collection, body, fromAssistant(options));
const updateDataById = (
  collection: string,
  id: string,
  body: Record<string, unknown>,
  options?: RecordOptions
) => db.updateDataById(collection, id, body, fromAssistant(options));
const deleteDataById = (
  collection: string,
  id: string,
  options?: RecordOptions
) => db.deleteDataById(collection, id, fromAssistant(options));

// Changes the assistant prepared, run with the admin's own session. Each
// makes the same call its admin screen makes, so the backend's checks, guards
// and logs apply, after re-reading the record: one that is gone, or changed
// since the proposal was prepared, stops the change. RUN makes each kind of
// change and UNDO takes it back; a kind missing from UNDO cannot be undone.

type Outcome = Partial<ProposalState>;
type Kind = AssistantProposal["kind"];

interface Context {
  proposal: AssistantProposal;
  congregation: string;
  // Where the admin stands, for the actions that need it.
  location?: SharedLocation;
  // Where each new map goes, set on the card.
  locations?: Record<string, SharedLocation>;
  // The accounts a share link is given to.
  assignees?: string[];
  // The person a role change applies to, picked on the card.
  candidate?: ProposalCandidate;
  // The answer the card came in: quick links kept together share it.
  group?: string;
  choices?: Record<string, string[]>;
  members?: CongregationMember[];
  onProgress?: (made: number) => void;
  key: (step: string) => string;
}

const unique = (ids: string[]) => [...new Set(ids)];
const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);
// A link is kept to its accounts when every person on it was matched to an
// account that is still among those it is given to.
const keptToAccounts = (
  assignees: string[],
  people: (ProposalPerson | undefined)[] = []
) =>
  people.length > 0 &&
  people.every((person) => person?.picked && assignees.includes(person.picked));
const pickedOf = (people?: ProposalPerson[]) =>
  (people ?? []).flatMap((person) => person.picked ?? []);

// As planned in proposals_groups.go in the backend.
export interface GroupEditPlan {
  group: string;
  name: string;
  create?: boolean;
  rename?: string;
  delete?: boolean;
  members: string[];
  add?: ProposalPerson[];
  addIds?: string[];
  remove?: ProposalPerson[];
  removeIds?: string[];
}

export const groupEdits = (proposal: AssistantProposal): GroupEditPlan[] =>
  Array.isArray(proposal.data?.edits)
    ? (proposal.data.edits as GroupEditPlan[])
    : [];

export const groupChoice = (
  edit: GroupEditPlan,
  index: number,
  choices?: Record<string, string[]>
) => ({
  add:
    choices?.[`add-${index}`] ??
    unique([...pickedOf(edit.add), ...(edit.addIds ?? [])]),
  remove:
    choices?.[`remove-${index}`] ??
    unique([...pickedOf(edit.remove), ...(edit.removeIds ?? [])])
});

export const linkMembersBefore = (proposal: AssistantProposal) =>
  listOf(proposal.data?.before);

export const linkMembersAfter = (
  proposal: AssistantProposal,
  choices?: Record<string, string[]>
) => {
  if (choices?.final) return choices.final;
  const removed = pickedOf(proposal.data?.remove as ProposalPerson[]);
  return unique([
    ...linkMembersBefore(proposal).filter((id) => !removed.includes(id)),
    ...pickedOf(proposal.people)
  ]);
};

// Each link as indexes into proposal.people.
export const batchRows = (proposal: AssistantProposal): number[][] =>
  Array.isArray(proposal.data?.rows) ? (proposal.data.rows as number[][]) : [];

export const batchAccounts = (
  proposal: AssistantProposal,
  row: number,
  choices?: Record<string, string[]>
) =>
  choices?.[`row-${row}`] ??
  batchRows(proposal)[row].flatMap(
    (place) => proposal.people?.[place]?.picked ?? []
  );

export const batchNames = (proposal: AssistantProposal, row: number) =>
  (batchRows(proposal)[row] ?? [])
    .flatMap((place) => proposal.people?.[place]?.name || [])
    .join(", ");

interface BatchLink {
  row: number;
  link: string;
  map: string;
}

export const batchMade = (state?: ProposalState): BatchLink[] => {
  const parsed = parseJson(state?.applied);
  return Array.isArray(parsed) ? (parsed as BatchLink[]) : [];
};

// As found in proposals_onboard.go in the backend.
interface OnboardPerson {
  name: string;
  candidates: ProposalCandidate[];
  picked?: string;
  // More accounts matched than candidates lists.
  more?: boolean;
  outcome?: string;
}

// A person with no account found may come back with no candidates list.
export const onboardPeople = (proposal: AssistantProposal): OnboardPerson[] =>
  Array.isArray(proposal.data?.people)
    ? (proposal.data.people as OnboardPerson[]).map((person) => ({
        ...person,
        candidates: Array.isArray(person.candidates) ? person.candidates : []
      }))
    : [];

export const onboardGroups = (
  proposal: AssistantProposal
): Array<{ id: string; name: string }> =>
  Array.isArray(proposal.data?.groups)
    ? (proposal.data.groups as Array<{ id: string; name: string }>)
    : [];

export const onboardPick = (
  person: OnboardPerson,
  index: number,
  choices?: Record<string, string[]>
) => choices?.[`person-${index}`]?.[0] ?? person.picked ?? "";

export interface OrderedMap {
  id: string;
  name: string;
}

interface UnitRename {
  from: string;
  to: string;
}

export const unitRenames = (proposal: AssistantProposal): UnitRename[] =>
  Array.isArray(proposal.data?.renames)
    ? (proposal.data.renames as UnitRename[])
    : [];

// Whether a change needs to know where the admin stands: setting a map's
// location does, and so does a quick link asked for "near me". One planned
// ahead is picked by workload alone. A card logged before that choice existed
// was always for a map nearby.
export const usesLocation = (proposal: AssistantProposal) =>
  proposal.kind === "map_location" ||
  (proposal.kind === "quick_link" && proposal.data?.near_me !== false) ||
  (proposal.kind === "group_links" && proposal.data?.near_me === true);

const isPoint = (value: unknown): value is SharedLocation => {
  const point = value as SharedLocation | undefined;
  return (
    typeof point?.lat === "number" &&
    typeof point.lng === "number" &&
    (point.lat !== 0 || point.lng !== 0)
  );
};

// The first map given out by an answer whose quick links are kept together,
// by answer. The links after it look for a map from there. Kept for the
// session only: after a reload the rest are picked by workload again.
const groupMaps = new Map<string, SharedLocation>();

// Where a quick link's map is looked for from: where the admin stands, the
// place the admin named, or the group's first map; nowhere for a map picked
// by workload alone. The backend measures the distances.
const quickLinkFrom = ({ proposal, location, group }: Context) => {
  if (usesLocation(proposal)) return location;
  const named = proposal.data?.origin;
  if (isPoint(named)) return named;
  return proposal.data?.together && group ? groupMaps.get(group) : undefined;
};

export const isRoleProposal = (proposal: AssistantProposal) =>
  proposal.kind === "role_change" ||
  proposal.kind === "role_revoke" ||
  proposal.kind === "role_grant";

// A role change as it applies to the picked person; before a pick, as the
// proposal states it.
export const roleChangeFor = (
  proposal: AssistantProposal,
  candidate?: ProposalCandidate
) => ({
  from: candidate?.role ?? proposal.from,
  warnings: candidate?.warnings ?? proposal.warnings,
  blocked: candidate?.blocked ?? proposal.blocked
});

// A map to create, as the backend planned it (proposals_create.go).
export interface MapPlan {
  name: string;
  type: "single" | "multi";
  lowest_floor: number;
  top_floor: number;
  floors: number;
  homes: number;
  units: string[];
  address: string;
  // Floor numbers the building lacks (such as 4 and 13), not counted in floors.
  skip_floors?: number[];
  lat?: number;
  lng?: number;
}

export const mapPlans = (proposal: AssistantProposal): MapPlan[] =>
  Array.isArray(proposal.data?.maps) ? (proposal.data.maps as MapPlan[]) : [];

// As planned in proposals_maps_edit.go in the backend; which fields are set
// depends on the change.
export interface MapEditTarget {
  id: string;
  name: string;
  territory_id: string;
  new_floors?: number[];
  // floor_add: the top or lowest floor the new floors are built from.
  edge?: number;
  units?: string[];
  floors?: number;
  from?: string;
  to?: string;
  value?: string;
  previous?: string;
  address?: string;
  lat?: number;
  lng?: number;
}

type MapEditChange = "floor_add" | "unit_add" | "move" | "rename" | "location";

export const editTargets = (proposal: AssistantProposal): MapEditTarget[] =>
  Array.isArray(proposal.data?.targets)
    ? (proposal.data.targets as MapEditTarget[])
    : [];

export const editChange = (proposal: AssistantProposal) =>
  String(proposal.data?.change ?? "") as MapEditChange;

export const listOf = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(String) : [];

const parseJson = <T = unknown>(raw?: string): T | undefined => {
  try {
    return JSON.parse(raw ?? "") as T;
  } catch {
    return undefined;
  }
};

// Proposal fields that carry JSON; unreadable text reads as empty.
const parseObject = (raw?: string): Record<string, unknown> => {
  try {
    const parsed: unknown = JSON.parse(raw ?? "");
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
};

// Creates each planned map through /map/add, as the New Map form does, and
// carries on past one that fails so the rest are not lost.
const createMaps = async (
  { proposal, congregation, locations, key, onProgress }: Context,
  territory: string
) => {
  const created: string[] = [];
  const failed: string[] = [];
  for (const [index, plan] of mapPlans(proposal).entries()) {
    const location = locations?.[String(index)];
    try {
      if (!location) throw new Error("no location");
      const map = await callFunction("/map/add", {
        method: "POST",
        requestKey: key(`map-add-${index}`),
        body: {
          name: plan.name,
          sequence: plan.units.join(","),
          type: plan.type,
          coordinates: JSON.stringify({ lat: location.lat, lng: location.lng }),
          congregation,
          territory,
          floors: plan.floors + (plan.skip_floors?.length ?? 0),
          start_floor: plan.lowest_floor,
          skip_floors: plan.skip_floors ?? []
        }
      });
      created.push(String(map.id));
    } catch (error) {
      failed.push(
        `${plan.name}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
    onProgress?.(index + 1);
  }
  return { created, failed };
};

// New maps can be taken back only while nobody has visited or noted a home.
const mapsUnused = async (maps: string[], requestKey: string) => {
  if (!maps.length) return true;
  const used = await getList("addresses", {
    filter: `(${maps.map((map) => `map="${map}"`).join(" || ")}) && (status!="not_done" || notes!="")`,
    fields: "id",
    requestKey
  });
  return !used.length;
};

// Runs a change to many records one at a time and carries on past one that
// fails, so the card can say what was changed and what was not. step answers
// false for a record left alone because it had changed since. Nothing changed
// and something failed is a plain failure, thrown as the first one.
const changeEach = async <T extends { id: string }>(
  items: T[],
  step: (item: T) => Promise<boolean>
) => {
  const changed: string[] = [];
  const failed: string[] = [];
  let skipped = 0;
  let firstError: unknown;
  for (const item of items) {
    try {
      if (await step(item)) changed.push(item.id);
      else skipped++;
    } catch (error) {
      firstError ??= error;
      failed.push(item.id);
    }
  }
  if (!changed.length && failed.length) throw firstError;
  return { changed, failed, skipped };
};

// What Undo leaves after going through many records: undone, or still done
// with the ones that failed kept so Undo can be tried again for them.
const undoneOrLeft = (failed: string[], skipped = 0): Outcome =>
  failed.length
    ? { status: "done", recordIds: failed, failed: failed.length, skipped }
    : { status: "undone", failed: 0, skipped };

// A home's fields a home update changes; see homeState in the backend.
interface HomeState {
  status: string;
  notes: string;
  not_home_tries: number;
  dnc_time: string;
  types: string[];
  type_names: string[];
}

export const parseHome = (raw?: string): HomeState => ({
  status: "",
  notes: "",
  not_home_tries: 0,
  dnc_time: "",
  types: [],
  type_names: [],
  ...parseObject(raw)
});

const STALE: Outcome = { status: "stale" };
const done = (extra: Outcome = {}): Outcome => ({
  status: "done",
  doneAt: Date.now(),
  ...extra
});

const fetchRecord = (
  collection: string,
  id: string,
  congregation: string,
  fields: string,
  requestKey: string
) =>
  getFirstItemOfList(
    collection,
    `id="${id}" && congregation="${congregation}"`,
    { fields, requestKey }
  );

export const hasPoint = (value: unknown) => pointKey(value) !== "";

// Stored points arrive as an object or as JSON text; compare them as text.
const pointKey = (value: unknown): string => {
  let point = value;
  if (typeof value === "string") {
    if (!value.trim()) return "";
    try {
      point = JSON.parse(value);
    } catch {
      return "";
    }
  }
  return isValidCoordinate(point) ? `${point.lat},${point.lng}` : "";
};

const sameTime = (a: string, b: string) =>
  (!a && !b) || (!!a && !!b && Date.parse(a) === Date.parse(b));

const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((x) => b.includes(x));

// Writes one home from `from` to `to`, if it still holds `from`.
const writeHome = async (
  { key }: Context,
  item: ProposalItem | undefined,
  from: HomeState,
  to: HomeState
): Promise<boolean> => {
  if (!item) return false;
  const [current, options] = await Promise.all([
    getFirstItemOfList("addresses", `id="${item.id}" && map="${item.map}"`, {
      fields: "id,status,notes,not_home_tries,dnc_time,coordinates",
      requestKey: key(`home-check-${item.id}`)
    }),
    fetchAddressOptionMap(item.id, item.map)
  ]);
  if (!current) return false;
  const unchanged =
    (current.status ?? "") === from.status &&
    (current.notes ?? "") === from.notes &&
    Number(current.not_home_tries ?? 0) === from.not_home_tries &&
    sameTime(current.dnc_time ?? "", from.dnc_time) &&
    sameSet([...options.keys()], from.types);
  if (!unchanged) return false;
  await batchUpdateAddress({
    headers: SOURCE,
    addressId: item.id,
    mapId: item.map,
    updateData: {
      notes: to.notes,
      status: to.status,
      not_home_tries: to.not_home_tries,
      dnc_time: to.dnc_time,
      // Kept as it is: a home update never moves a home.
      coordinates: current.coordinates
        ? JSON.stringify(current.coordinates)
        : null
    },
    toDeleteAoIds: [...options.entries()]
      .filter(([option]) => !to.types.includes(option))
      .map(([, aoId]) => aoId),
    toAddOptionIds: to.types.filter((option) => !options.has(option))
  });
  return true;
};

// Sets a flag on the listed messages that do not have it yet. Every map is
// read before the first message is changed, so a failed read changes nothing.
const flagMessages = async (
  { proposal, key }: Context,
  filter: string,
  data: Record<string, boolean>
) => {
  const items = proposal.items ?? [];
  const pending = new Set<string>();
  for (const map of new Set(items.map((item) => item.map))) {
    const records = await getList("messages", {
      filter: `map="${map}" && ${filter}`,
      fields: "id",
      requestKey: key(`messages-${map}`)
    });
    for (const record of records) pending.add(record.id);
  }
  return changeEach(
    items.filter((item) => pending.has(item.id)),
    async (item) => {
      await updateDataById("messages", item.id, data, {
        requestKey: key(`message-${item.id}`)
      });
      return true;
    }
  );
};

// Each swap below changes one thing from `from` to `to` if it still holds
// `from`, and reports whether it did. Confirm and Undo run the same swap in
// opposite directions.

const swapName = async (
  { proposal, congregation, key }: Context,
  from: string,
  to: string
) => {
  const target = proposal.target;
  if (!target) return false;
  const collection = proposal.kind === "map_rename" ? "maps" : "territories";
  const record = await fetchRecord(
    collection,
    target.id,
    congregation,
    "id,description",
    key("check")
  );
  if (!record || (record.description ?? "") !== from) return false;
  // undefined when the write was aborted, so nothing changed.
  return !!(await updateDataById(
    collection,
    target.id,
    { description: to },
    { requestKey: key("rename") }
  ));
};

const swapLocation = async (
  { proposal, congregation, key }: Context,
  from: unknown,
  to: string | null
) => {
  const target = proposal.target;
  if (!target) return false;
  const map = await fetchRecord(
    "maps",
    target.id,
    congregation,
    "id,coordinates",
    key("check")
  );
  if (!map || pointKey(map.coordinates) !== pointKey(from)) return false;
  return !!(await updateDataById(
    "maps",
    target.id,
    { coordinates: to },
    { requestKey: key("location") }
  ));
};

// A type, not an interface, so it passes as a record to updateDataById.
export type CongregationSettings = {
  max_tries: number;
  expiry_hours: number;
  completion_threshold: number;
};

const toSettings = (record: Record<string, unknown>): CongregationSettings => ({
  max_tries: Number(record.max_tries ?? 0),
  expiry_hours: Number(record.expiry_hours ?? 0),
  completion_threshold: Number(record.completion_threshold ?? 0)
});

export const parseSettings = (raw?: string) => toSettings(parseObject(raw));

const swapSettings = async (
  { congregation, key }: Context,
  from?: string,
  to?: string
) => {
  const record = await pb.collection("congregations").getOne(congregation, {
    fields: "id,max_tries,expiry_hours,completion_threshold",
    requestKey: key("settings-check")
  });
  const current = toSettings(record);
  const expected = parseSettings(from);
  const fields = Object.keys(current) as Array<keyof CongregationSettings>;
  if (fields.some((field) => current[field] !== expected[field])) return false;
  await updateDataById("congregations", congregation, parseSettings(to), {
    requestKey: key("settings")
  });
  return true;
};

const swapTerritory = async (
  { proposal, congregation, key }: Context,
  from: string,
  to: string
) => {
  const target = proposal.target;
  if (!target) return false;
  const map = await fetchRecord(
    "maps",
    target.id,
    congregation,
    "id,territory",
    key("check")
  );
  if (!map || map.territory !== from) return false;
  await callFunction("/map/territory/update", {
    method: "POST",
    requestKey: key("move"),
    body: { map: target.id, new_territory: to, old_territory: from }
  });
  return true;
};

const mapExists = ({ congregation, key }: Context, mapId: string) =>
  fetchRecord("maps", mapId, congregation, "id", key("check"));

// A reset cannot be undone and its card states how many homes go back to not
// done, so it runs only while the map or territory still holds exactly those:
// a card confirmed after more work was recorded stops instead.
const resetUnchanged = async (
  { proposal, key }: Context,
  column: "map" | "territory"
) => {
  const count = async (status: string) =>
    (
      await pb.collection("addresses").getList(1, 1, {
        filter: `${column}="${proposal.target?.id}" && status="${status}"`,
        fields: "id",
        requestKey: key(`reset-${status}`)
      })
    ).totalItems;
  return (
    (await count("done")) === Number(proposal.data?.done) &&
    (await count("not_home")) === Number(proposal.data?.not_home)
  );
};

// Applies the proposal's change to each listed home that still holds what it
// held when prepared; homes changed since are left and counted.
const updateHomes = async (ctx: Context, undo?: ProposalState) => {
  const patch = parseObject(ctx.proposal.value) as Partial<HomeState>;
  const ids = undo ? new Set(undo.recordIds) : undefined;
  const items = (ctx.proposal.items ?? []).filter(
    (item) => !ids || ids.has(item.id)
  );
  const { changed, failed, skipped } = await changeEach(items, (item) => {
    const before = parseHome(item.detail);
    const after = { ...before, ...patch };
    const [from, to] = undo ? [after, before] : [before, after];
    return writeHome(ctx, item, from, to);
  });
  if (undo) return undoneOrLeft(failed, skipped);
  return changed.length
    ? done({ recordIds: changed, skipped, failed: failed.length })
    : STALE;
};

const rename = async (ctx: Context) =>
  (await swapName(ctx, ctx.proposal.previous ?? "", ctx.proposal.value ?? ""))
    ? done()
    : STALE;

// An account that left the congregation since a link card was prepared. Any
// other refusal is shown as it is, not as a card gone stale.
const assigneeLeft = (error: unknown) =>
  error instanceof ClientResponseError &&
  error.status === 400 &&
  /assignee/i.test(error.message);

// The role record a change is about, as it stands now.
const roleNow = (
  { congregation, key }: Context,
  filter: string,
  step: string
) =>
  getFirstItemOfList("roles", `${filter} && congregation="${congregation}"`, {
    fields: "id,role",
    requestKey: key(step)
  });

// Changes or removes the picked person's role, if it is still what the card showed.
const changeRole = async (ctx: Context) => {
  const { proposal, candidate, key } = ctx;
  if (!candidate?.roleId) return STALE;
  const current = await roleNow(ctx, `id="${candidate.roleId}"`, "role-check");
  if (!current || current.role !== roleChangeFor(proposal, candidate).from) {
    return STALE;
  }
  if (proposal.kind === "role_revoke") {
    const deleted = await deleteDataById("roles", candidate.roleId, {
      requestKey: key("revoke")
    });
    if (!deleted) return STALE;
  } else {
    await updateDataById(
      "roles",
      candidate.roleId,
      { role: proposal.to },
      { requestKey: key("change") }
    );
  }
  return done({ roleId: candidate.roleId });
};

// pb.filter escapes group names, which may hold quotes.
const groupNow = (
  { congregation, key }: Context,
  by: { id: string } | { name: string },
  step: string
) =>
  getFirstItemOfList(
    "groups",
    "id" in by
      ? pb.filter("id = {:id} && congregation = {:congregation}", {
          id: by.id,
          congregation
        })
      : pb.filter("name = {:name} && congregation = {:congregation}", {
          name: by.name,
          congregation
        }),
    { fields: "id,name,members", requestKey: key(step) }
  );

// Only accounts the card could show from the roster.
const seen = ({ members }: Context, ids: string[]) =>
  members
    ? ids.filter((id) => members.some((member) => member.id === id))
    : ids;

// By edit index, for Undo.
interface GroupApplied {
  created: Record<string, string>;
  renamed: number[];
  deleted: Record<string, { name: string; members: string[] }>;
  added: Record<string, string[]>;
  removed: Record<string, string[]>;
}

// members+ and members- leave everyone else in the group alone. Answers who
// was changed: an aborted write changed nobody.
const changeMembers = async (
  { key }: Context,
  group: string,
  add: string[],
  remove: string[],
  step: string
) => {
  const saved = async (field: string, ids: string[], part: string) =>
    ids.length &&
    (await updateDataById(
      "groups",
      group,
      { [field]: ids },
      { requestKey: key(`${step}-${part}-${group}`) }
    ))
      ? ids
      : [];
  return {
    added: await saved("members+", add, "in"),
    removed: await saved("members-", remove, "out")
  };
};

// Every group is checked before anything is written. Deletes go first, so a
// new group may take a deleted one's name.
const runGroupEdit = async (ctx: Context): Promise<Outcome> => {
  const { proposal, congregation, choices, key } = ctx;
  const edits = groupEdits(proposal);
  const deleting = edits
    .filter((edit) => edit.delete)
    .map((edit) => edit.group);
  const current: Record<number, Record<string, unknown>> = {};
  // Groups are renamed one at a time, so one renamed away still holds its name.
  const nameFree = async (name: string, index: number, self = "") => {
    const holder = await groupNow(ctx, { name }, `name-${index}`);
    return !holder || holder.id === self || deleting.includes(holder.id);
  };
  for (const [index, edit] of edits.entries()) {
    if (edit.create) {
      if (!(await nameFree(edit.name, index))) return STALE;
      continue;
    }
    const record = await groupNow(ctx, { id: edit.group }, `group-${index}`);
    if (!record || record.name !== edit.name) return STALE;
    if (edit.rename && !(await nameFree(edit.rename, index, edit.group)))
      return STALE;
    current[index] = record;
  }
  const applied: GroupApplied = {
    created: {},
    renamed: [],
    deleted: {},
    added: {},
    removed: {}
  };
  try {
    for (const [index, edit] of edits.entries()) {
      if (!edit.delete) continue;
      const deleted = await deleteDataById("groups", edit.group, {
        requestKey: key(`delete-${index}`)
      });
      if (deleted) {
        applied.deleted[index] = {
          name: edit.name,
          members: listOf(current[index].members)
        };
      }
    }
    for (const [index, edit] of edits.entries()) {
      if (!edit.create) continue;
      const add = seen(ctx, groupChoice(edit, index, choices).add);
      const group = await createData(
        "groups",
        { congregation, name: edit.name, members: add },
        { requestKey: key(`create-${index}`) }
      );
      applied.created[index] = group.id;
      applied.added[index] = add;
    }
    for (const [index, edit] of edits.entries()) {
      if (edit.create || edit.delete) continue;
      if (
        edit.rename &&
        (await updateDataById(
          "groups",
          edit.group,
          { name: edit.rename },
          { requestKey: key(`rename-${index}`) }
        ))
      ) {
        applied.renamed.push(index);
      }
      const members = listOf(current[index].members);
      const choice = groupChoice(edit, index, choices);
      const changed = await changeMembers(
        ctx,
        edit.group,
        seen(ctx, choice.add).filter((id) => !members.includes(id)),
        seen(ctx, choice.remove).filter((id) => members.includes(id)),
        `members-${index}`
      );
      applied.added[index] = changed.added;
      applied.removed[index] = changed.removed;
    }
  } catch (error) {
    return partlyDone(applied, error);
  }
  return done({ applied: JSON.stringify(applied) });
};

// A run that fails after writing something is still done, so Undo can take
// back what it wrote.
const partlyDone = (applied: object, error: unknown) => {
  const wrote = Object.values(applied).some((part: object) =>
    Object.values(part).some(
      (value) => !Array.isArray(value) || value.length > 0
    )
  );
  if (!wrote) throw error;
  return done({ applied: JSON.stringify(applied), error: messageOf(error) });
};

// Each step checks first, so pressing Undo again repeats nothing.
const undoGroupEdit: Undo = async (ctx, state, left) => {
  const { proposal, congregation, key } = ctx;
  const applied = parseJson<GroupApplied>(state.applied);
  if (!applied) return left;
  const edits = groupEdits(proposal);
  let all = true;
  for (const [index, group] of Object.entries(applied.created)) {
    const record = await groupNow(ctx, { id: group }, `made-${index}`);
    if (!record) continue;
    if (
      !sameSet(listOf(record.members), applied.added[index] ?? []) ||
      !(await deleteDataById("groups", group, {
        requestKey: key(`unmake-${index}`)
      }))
    )
      all = false;
  }
  for (const [index, edit] of edits.entries()) {
    if (edit.create || edit.delete) continue;
    const record = await groupNow(ctx, { id: edit.group }, `check-${index}`);
    if (!record) {
      all = false;
      continue;
    }
    if (
      applied.renamed.includes(index) &&
      record.name !== edit.name &&
      (record.name !== edit.rename ||
        !(await updateDataById(
          "groups",
          edit.group,
          { name: edit.name },
          { requestKey: key(`rename-${index}`) }
        )))
    )
      all = false;
    const back = applied.removed[index] ?? [];
    const out = applied.added[index] ?? [];
    const undone = await changeMembers(
      ctx,
      edit.group,
      back,
      out,
      `members-${index}`
    );
    if (
      undone.added.length !== back.length ||
      undone.removed.length !== out.length
    )
      all = false;
  }
  for (const [index, { name, members }] of Object.entries(applied.deleted)) {
    // Restored by an earlier Undo, or another group took the name.
    const holder = await groupNow(ctx, { name }, `restored-${index}`);
    if (holder) {
      if (!sameSet(listOf(holder.members), members)) all = false;
      continue;
    }
    try {
      await createData(
        "groups",
        { congregation, name, members },
        { requestKey: key(`restore-${index}`) }
      );
    } catch {
      all = false;
    }
  }
  return all ? UNDONE : left;
};

// The link's name follows its members unless it was typed by hand, as Change
// members does.
const swapLinkMembers = async (
  { proposal, members = [], key }: Context,
  from: string[],
  to: string[],
  step: string
) => {
  const item = proposal.items?.[0];
  if (!item) return false;
  const link = await getFirstItemOfList("assignments", `id="${item.id}"`, {
    fields: "id,assignees,publisher",
    requestKey: key(`${step}-check`)
  });
  if (!link || !sameSet(listOf(link.assignees), from)) return false;
  const people = (ids: string[]) =>
    ids.flatMap((id) => members.find((member) => member.id === id) ?? []);
  const followsMembers =
    from.length > 0 && link.publisher === namesOf(people(from));
  await callFunction("/assignment/assignees", {
    method: "POST",
    requestKey: key(step),
    body: {
      assignment: item.id,
      assignees: to,
      ...(followsMembers && to.length > 0 && { publisher: namesOf(people(to)) })
    }
  });
  return true;
};

const mapsInOrder = async ({ proposal, key }: Context) =>
  (
    await getList("maps", {
      filter: `territory="${proposal.target?.id}"`,
      sort: "sequence,id",
      fields: "id",
      requestKey: key("maps-order")
    })
  ).map((map) => map.id);

const unitsInOrder = async ({ proposal, key }: Context) => {
  const response = await callFunction("/map/codes", {
    method: "POST",
    requestKey: key("units-order"),
    body: { map_id: proposal.target?.id }
  });
  return listOf(response?.codes);
};

const orderIds = (value: unknown) =>
  (Array.isArray(value) ? (value as OrderedMap[]) : []).map((map) => map.id);

const sameOrder = (a: string[], b: string[]) =>
  a.length === b.length && a.every((value, index) => value === b[index]);

const swapMapOrder = async (ctx: Context, from: string[], to: string[]) => {
  if (!sameOrder(await mapsInOrder(ctx), from)) return false;
  await callFunction("/maps/sequence", {
    method: "POST",
    requestKey: ctx.key("maps-sequence"),
    body: { territory_id: ctx.proposal.target?.id, map_ids: to }
  });
  return true;
};

const swapUnitOrder = async (ctx: Context, from: string[], to: string[]) => {
  if (!sameOrder(await unitsInOrder(ctx), from)) return false;
  await callFunction("/map/codes/update", {
    method: "POST",
    requestKey: ctx.key("units-sequence"),
    body: {
      map: ctx.proposal.target?.id,
      codes: to.map((code, index) => ({ code, sequence: index + 1 }))
    }
  });
  return true;
};

// null when nothing could start; a later rename that fails answers the ones
// made so far with its error, so Undo can still take them back.
const swapUnitNames = async (ctx: Context, renames: UnitRename[]) => {
  const codes = await unitsInOrder(ctx);
  // A unit may take its own number in another case.
  const taken = (code: string, from: string) =>
    codes.some(
      (have) => have !== from && have.toLowerCase() === code.toLowerCase()
    );
  if (renames.some(({ from, to }) => !codes.includes(from) || taken(to, from)))
    return null;
  const made: UnitRename[] = [];
  for (const rename of renames) {
    try {
      await callFunction("/map/code/rename", {
        method: "POST",
        requestKey: ctx.key(`unit-rename-${rename.from}`),
        body: { map: ctx.proposal.target?.id, from: rename.from, to: rename.to }
      });
    } catch (error) {
      if (!made.length) throw error;
      return { made, error: messageOf(error) };
    }
    made.push(rename);
  }
  return { made };
};

const swapTerritoryCode = async (
  { proposal, congregation, key }: Context,
  from: string,
  to: string
) => {
  const target = proposal.target;
  if (!target) return false;
  const record = await fetchRecord(
    "territories",
    target.id,
    congregation,
    "id,code",
    key("code-check")
  );
  if (!record || record.code !== from) return false;
  return !!(await updateDataById(
    "territories",
    target.id,
    { code: to },
    { requestKey: key("code") }
  ));
};

// One after another, like Confirm all on quick links, so each map is picked
// knowing the ones before.
const runGroupLinks = async (ctx: Context): Promise<Outcome> => {
  const { proposal, choices, key } = ctx;
  const target = proposal.target;
  if (!target || (usesLocation(proposal) && !ctx.location)) return STALE;
  const made: BatchLink[] = [];
  const failed: string[] = [];
  const origin = usesLocation(proposal)
    ? ctx.location
    : isPoint(proposal.data?.origin)
      ? proposal.data.origin
      : undefined;
  let first: SharedLocation | undefined;
  for (const row of batchRows(proposal).keys()) {
    const assignees = seen(ctx, batchAccounts(proposal, row, choices));
    const names = batchNames(proposal, row);
    const from = origin ?? (proposal.data?.together ? first : undefined);
    try {
      const link = await callFunction("/territory/link", {
        method: "POST",
        requestKey: key(`batch-${row}`),
        body: {
          territory: target.id,
          publisher: names,
          ...(from && { coordinates: { lat: from.lat, lng: from.lng } }),
          ...(assignees.length > 0 && {
            assignees,
            accounts_only: keptToAccounts(
              assignees,
              batchRows(proposal)[row].map((place) => proposal.people?.[place])
            )
          })
        }
      });
      if (!first && isPoint(link.coordinates)) first = link.coordinates;
      trackEvent(ANALYTICS_EVENTS.QUICK_LINK_GENERATED);
      made.push({ row, link: link.linkId, map: link.mapName });
    } catch (error) {
      failed.push(`${names}: ${messageOf(error)}`);
    }
  }
  if (!made.length) return { status: "failed", error: failed.join("; ") };
  return done({
    recordIds: made.map((link) => link.link),
    applied: JSON.stringify(made),
    error: failed.join("; ") || undefined
  });
};

// For Undo: role ids by user, and who was put in each group.
interface OnboardApplied {
  granted: Record<string, string>;
  grouped: Record<string, string[]>;
}

const runOnboard = async (ctx: Context): Promise<Outcome> => {
  const { proposal, congregation, choices, key } = ctx;
  // Checked against the card's candidates, not the roster: people without a
  // role here are not on it.
  const picks = unique(
    onboardPeople(proposal).flatMap((person, index) => {
      const pick = onboardPick(person, index, choices);
      return person.candidates.some((candidate) => candidate.userId === pick)
        ? [pick]
        : [];
    })
  );
  if (!picks.length) return STALE;
  const applied: OnboardApplied = { granted: {}, grouped: {} };
  try {
    for (const user of picks) {
      if (await roleNow(ctx, `user="${user}"`, `role-${user}`)) continue;
      const role = await createData(
        "roles",
        { user, congregation, role: proposal.to },
        { requestKey: key(`grant-${user}`) }
      );
      applied.granted[user] = role.id;
      trackEvent(ANALYTICS_EVENTS.USER_INVITED, { role: proposal.to });
    }
    for (const group of onboardGroups(proposal)) {
      const record = await groupNow(ctx, { id: group.id }, `group-${group.id}`);
      if (!record) continue;
      const members = listOf(record.members);
      const { added } = await changeMembers(
        ctx,
        group.id,
        picks.filter((user) => !members.includes(user)),
        [],
        `onboard-${group.id}`
      );
      applied.grouped[group.id] = added;
    }
  } catch (error) {
    return partlyDone(applied, error);
  }
  return done({ applied: JSON.stringify(applied) });
};

const undoOnboard: Undo = async (ctx, state, left) => {
  const applied = parseJson<OnboardApplied>(state.applied);
  if (!applied) return left;
  let all = true;
  for (const [group, added] of Object.entries(applied.grouped)) {
    if (!(await groupNow(ctx, { id: group }, `onboard-group-${group}`))) {
      all = false;
      continue;
    }
    const { removed } = await changeMembers(
      ctx,
      group,
      [],
      added,
      `onboard-undo-${group}`
    );
    if (removed.length !== added.length) all = false;
  }
  for (const roleId of Object.values(applied.granted)) {
    const current = await roleNow(ctx, `id="${roleId}"`, `role-${roleId}`);
    if (!current) continue;
    if (
      current.role !== ctx.proposal.to ||
      !(await deleteDataById("roles", roleId, {
        requestKey: ctx.key(`ungrant-${roleId}`)
      }))
    )
      all = false;
  }
  return all ? UNDONE : left;
};

// Runs one map of a change to many as its single-map card would.
const forMap = (
  ctx: Context,
  target: MapEditTarget,
  index: number,
  kind: Kind
): Context => ({
  ...ctx,
  proposal: {
    ...ctx.proposal,
    kind,
    target: { id: target.id, name: target.name }
  },
  key: (step) => ctx.key(`${step}-${index}`)
});

const floorFilter = (floors: number[]) =>
  `(${floors.map((floor) => `floor=${floor}`).join(" || ")})`;

const unitFilter = (units: string[]) =>
  pb.filter(
    `(${units.map((_, i) => `code={:c${i}}`).join(" || ")})`,
    Object.fromEntries(units.map((code, i) => [`c${i}`, code]))
  );

// false when the map changed since. record keeps what a change made in
// several steps has done so far, for Undo.
const EDIT_RUN: Record<
  MapEditChange,
  (
    ctx: Context,
    target: MapEditTarget,
    index: number,
    record: (applied: string) => void
  ) => Promise<boolean>
> = {
  floor_add: async (ctx, target, index, record) => {
    const floors = target.new_floors ?? [];
    const top = ctx.proposal.data?.where !== "bottom";
    if (!floors.length) return false;
    // A different edge floor would give the new floors other numbers.
    const edge = await getFirstItemOfList("addresses", `map="${target.id}"`, {
      sort: top ? "-floor" : "floor",
      fields: "floor",
      requestKey: ctx.key(`edge-${index}`)
    });
    if (!edge || Number(edge.floor) !== target.edge) return false;
    const made: number[] = [];
    for (const floor of floors) {
      await callFunction("/map/floor/add", {
        method: "POST",
        requestKey: ctx.key(`floor-add-${index}-${floor}`),
        body: { map: target.id, add_higher: top }
      });
      made.push(floor);
      record(JSON.stringify(made));
    }
    return true;
  },
  unit_add: async (ctx, target, index) => {
    const units = target.units ?? [];
    if (
      !units.length ||
      (await homesOn(target.id, unitFilter(units), ctx.key(`units-${index}`)))
        .length
    )
      return false;
    await callFunction("/map/code/add", {
      method: "POST",
      requestKey: ctx.key(`unit-add-${index}`),
      body: { map: target.id, codes: units }
    });
    return true;
  },
  move: (ctx, target, index) =>
    swapTerritory(
      forMap(ctx, target, index, "map_move"),
      target.territory_id,
      String(ctx.proposal.data?.to_territory_id ?? "")
    ),
  rename: (ctx, target, index) =>
    swapName(
      forMap(ctx, target, index, "map_rename"),
      target.previous ?? "",
      target.value ?? ""
    ),
  location: async (ctx, target, index) => {
    const place = ctx.locations?.[String(index)];
    if (
      !place ||
      !(await swapLocation(
        forMap(ctx, target, index, "map_location"),
        target.previous,
        JSON.stringify({ lat: place.lat, lng: place.lng })
      ))
    )
      return false;
    trackEvent(ANALYTICS_EVENTS.ADDRESS_GEOLOCATION_UPDATED);
    return true;
  }
};

// false when the map was worked or changed since.
const EDIT_UNDO: Record<
  MapEditChange,
  (
    ctx: Context,
    target: MapEditTarget,
    index: number,
    applied: string
  ) => Promise<boolean>
> = {
  floor_add: async (ctx, target, index, applied) => {
    const floors = parseJson<number[]>(applied) ?? target.new_floors ?? [];
    const homes = await homesOn(
      target.id,
      floorFilter(floors),
      ctx.key(`floors-${index}`)
    );
    if (!homes.length || !untouched(homes)) return false;
    // A floor can only come off the top or bottom.
    for (const floor of [...floors].reverse()) {
      await callFunction("/map/floor/remove", {
        method: "POST",
        requestKey: ctx.key(`floor-remove-${index}-${floor}`),
        body: { map: target.id, floor }
      });
    }
    return true;
  },
  unit_add: async (ctx, target, index) => {
    const units = target.units ?? [];
    const homes = await homesOn(
      target.id,
      unitFilter(units),
      ctx.key(`units-${index}`)
    );
    if (!homes.length || !untouched(homes)) return false;
    for (const code of units) {
      await callFunction("/map/code/delete", {
        method: "POST",
        requestKey: ctx.key(`unit-delete-${index}-${code}`),
        body: { map: target.id, code }
      });
    }
    return true;
  },
  move: (ctx, target, index) =>
    swapTerritory(
      forMap(ctx, target, index, "map_move"),
      String(ctx.proposal.data?.to_territory_id ?? ""),
      target.territory_id
    ),
  rename: (ctx, target, index) =>
    swapName(
      forMap(ctx, target, index, "map_rename"),
      target.value ?? "",
      target.previous ?? ""
    ),
  location: (ctx, target, index, applied) =>
    swapLocation(
      forMap(ctx, target, index, "map_location"),
      applied,
      target.previous || null
    )
};

const runMapsEdit = async (ctx: Context): Promise<Outcome> => {
  const change = editChange(ctx.proposal);
  const run = EDIT_RUN[change];
  if (!run) return STALE;
  const applied: Record<string, string> = {};
  const failed: string[] = [];
  let skipped = 0;
  for (const [index, target] of editTargets(ctx.proposal).entries()) {
    const place = ctx.locations?.[String(index)];
    if (change !== "location" || place) {
      try {
        if (
          await run(ctx, target, index, (part) => {
            applied[index] = part;
          })
        )
          applied[index] ??= place
            ? JSON.stringify({ lat: place.lat, lng: place.lng })
            : "";
        else skipped++;
      } catch (error) {
        failed.push(`${target.name}: ${messageOf(error)}`);
      }
    }
    ctx.onProgress?.(index + 1);
  }
  if (!Object.keys(applied).length)
    return failed.length
      ? { status: "failed", error: failed.join("; ") }
      : STALE;
  return done({
    applied: JSON.stringify(applied),
    skipped,
    error: failed.join("; ") || undefined
  });
};

const undoMapsEdit: Undo = async (ctx, state, left) => {
  const undo = EDIT_UNDO[editChange(ctx.proposal)];
  const targets = editTargets(ctx.proposal);
  const applied = parseJson<Record<string, string>>(state.applied);
  if (!applied || !undo) return left;
  let kept = 0;
  let undone = 0;
  // Kept for another try.
  const failed: Record<string, string> = {};
  for (const [index, place] of Object.entries(applied)) {
    try {
      if (await undo(ctx, targets[Number(index)], Number(index), place))
        undone++;
      else kept++;
    } catch {
      failed[index] = place;
    }
  }
  const retry = Object.keys(failed).length;
  if (retry)
    return {
      status: "done",
      applied: JSON.stringify(failed),
      failed: retry,
      skipped: kept
    };
  return undone ? { status: "undone", skipped: kept } : left;
};

const RUN: Partial<Record<Kind, (ctx: Context) => Promise<Outcome>>> = {
  role_change: changeRole,
  role_revoke: changeRole,

  role_grant: async (ctx) => {
    const { proposal, congregation, candidate, key } = ctx;
    if (!candidate) return STALE;
    if (await roleNow(ctx, `user="${candidate.userId}"`, "grant-check")) {
      return STALE;
    }
    const created = await createData(
      "roles",
      { user: candidate.userId, congregation, role: proposal.to },
      { requestKey: key("grant") }
    );
    trackEvent(ANALYTICS_EVENTS.USER_INVITED, { role: proposal.to });
    return done({ roleId: created.id });
  },

  report_email: async ({ congregation }) => {
    await callFunction("/report/generate", {
      method: "POST",
      requestKey: `report-generate-${congregation}`,
      body: { congregation }
    });
    trackEvent(ANALYTICS_EVENTS.REPORT_GENERATED);
    return done();
  },

  map_rename: rename,
  territory_rename: rename,

  share_link: async (ctx) => {
    const { proposal, congregation, key } = ctx;
    const target = proposal.target;
    if (!target || !(await mapExists(ctx, target.id))) return STALE;
    const assignees = ctx.assignees ?? [];
    try {
      const link = await createData(
        "assignments",
        {
          map: target.id,
          user: getUser("id"),
          type: proposal.linkType,
          expiry_date: addHours(proposal.hours ?? 0),
          publisher: proposal.value,
          congregation,
          ...(assignees.length > 0 && {
            assignees,
            accounts_only: keptToAccounts(assignees, proposal.people)
          })
        },
        { requestKey: key("link") }
      );
      return done({ recordId: link.id });
    } catch (error) {
      if (assignees.length > 0 && assigneeLeft(error)) return STALE;
      throw error;
    }
  },

  pin_message: async (ctx) => {
    const { proposal, congregation, key } = ctx;
    const target = proposal.target;
    if (!target || !(await mapExists(ctx, target.id))) return STALE;
    const message = await createData(
      "messages",
      {
        map: target.id,
        message: proposal.value,
        read: true,
        pinned: true,
        created_by: getUser("name"),
        type: "administrator",
        congregation
      },
      { requestKey: key("message") }
    );
    trackEvent(ANALYTICS_EVENTS.MESSAGE_SENT, { role: "administrator" });
    return done({ recordId: message.id });
  },

  mark_read: async (ctx) => {
    const { changed, failed } = await flagMessages(
      ctx,
      `read=false && type!="administrator"`,
      { read: true }
    );
    return changed.length
      ? done({ recordIds: changed, failed: failed.length })
      : STALE;
  },

  unpin_message: async (ctx) => {
    const { changed, failed } = await flagMessages(
      ctx,
      `pinned=true && type="administrator"`,
      { pinned: false }
    );
    if (!changed.length) return STALE;
    trackEvent(ANALYTICS_EVENTS.MESSAGE_PINNED, { pinned: false });
    return done({ recordIds: changed, failed: failed.length });
  },

  map_location: async (ctx) => {
    const { location } = ctx;
    if (!location) return STALE;
    const applied = JSON.stringify({ lat: location.lat, lng: location.lng });
    if (!(await swapLocation(ctx, ctx.proposal.previous, applied)))
      return STALE;
    trackEvent(ANALYTICS_EVENTS.ADDRESS_GEOLOCATION_UPDATED);
    return done({ applied });
  },

  link_revoke: async ({ proposal, key }) => {
    const { changed, failed } = await changeEach(proposal.items ?? [], (item) =>
      deleteDataById("assignments", item.id, {
        requestKey: key(`revoke-${item.id}`)
      })
    );
    return changed.length
      ? done({ recordIds: changed, failed: failed.length })
      : STALE;
  },

  quick_link: async (ctx) => {
    const { proposal, assignees = [], group, key } = ctx;
    const target = proposal.target;
    const from = quickLinkFrom(ctx);
    if (!target || (usesLocation(proposal) && !from)) return STALE;
    try {
      const link = await callFunction("/territory/link", {
        method: "POST",
        requestKey: key("quick-link"),
        body: {
          territory: target.id,
          publisher: proposal.value,
          ...(from && { coordinates: { lat: from.lat, lng: from.lng } }),
          ...(assignees.length > 0 && {
            assignees,
            accounts_only: keptToAccounts(assignees, proposal.people)
          })
        }
      });
      if (
        proposal.data?.together &&
        group &&
        !groupMaps.has(group) &&
        isPoint(link.coordinates)
      ) {
        groupMaps.set(group, link.coordinates);
      }
      trackEvent(ANALYTICS_EVENTS.QUICK_LINK_GENERATED);
      return done({ recordId: link.linkId, label: link.mapName });
    } catch (error) {
      if (assignees.length > 0 && assigneeLeft(error)) return STALE;
      throw error;
    }
  },

  home_update: async (ctx) =>
    (await writeHome(
      ctx,
      ctx.proposal.items?.[0],
      parseHome(ctx.proposal.previous),
      parseHome(ctx.proposal.value)
    ))
      ? done()
      : STALE,

  map_reset: async (ctx) => {
    const target = ctx.proposal.target;
    if (!target || !(await resetUnchanged(ctx, "map"))) return STALE;
    await callFunction("/map/reset", {
      method: "POST",
      requestKey: ctx.key("map-reset"),
      body: { map: target.id }
    });
    return done();
  },

  territory_reset: async (ctx) => {
    const target = ctx.proposal.target;
    if (!target || !(await resetUnchanged(ctx, "territory"))) return STALE;
    await callFunction("/territory/reset", {
      method: "POST",
      requestKey: ctx.key("territory-reset"),
      body: { territory: target.id }
    });
    return done();
  },

  tries_reset: updateHomes,
  homes_status: updateHomes,
  dnc_return: updateHomes,

  settings: async (ctx) =>
    (await swapSettings(ctx, ctx.proposal.previous, ctx.proposal.value))
      ? done()
      : STALE,

  map_move: async (ctx) =>
    (await swapTerritory(
      ctx,
      String(ctx.proposal.previous),
      String(ctx.proposal.value)
    ))
      ? done()
      : STALE,

  floor_add: async (ctx) => {
    const target = ctx.proposal.target;
    const floor = Number(ctx.proposal.data?.floor);
    if (!target || !Number.isFinite(floor)) return STALE;
    // The floor must not exist yet: if it does, the map changed since.
    if (
      (await homesOn(target.id, `floor=${floor}`, ctx.key("floor-check")))
        .length
    )
      return STALE;
    await callFunction("/map/floor/add", {
      method: "POST",
      requestKey: ctx.key("floor-add"),
      body: { map: target.id, add_higher: ctx.proposal.to === "top" }
    });
    return done();
  },

  territory_create: async (ctx) => {
    const { proposal, congregation, key } = ctx;
    const code = proposal.target?.name ?? "";
    const taken = await getFirstItemOfList(
      "territories",
      `code="${code}" && congregation="${congregation}"`,
      { fields: "id", requestKey: key("code-check") }
    );
    if (!code || taken) return STALE;
    const territory = await createData(
      "territories",
      { code, description: proposal.value, congregation },
      { requestKey: key("territory") }
    );
    trackEvent(ANALYTICS_EVENTS.TERRITORY_CREATED);
    const { created, failed } = await createMaps(ctx, territory.id);
    return done({
      recordId: territory.id,
      recordIds: created,
      error: failed.length ? failed.join("; ") : undefined
    });
  },

  maps_create: async (ctx) => {
    const target = ctx.proposal.target;
    if (
      !target ||
      !(await fetchRecord(
        "territories",
        target.id,
        ctx.congregation,
        "id",
        ctx.key("check")
      ))
    )
      return STALE;
    const { created, failed } = await createMaps(ctx, target.id);
    if (!created.length) return { status: "failed", error: failed.join("; ") };
    return done({
      recordIds: created,
      error: failed.length ? failed.join("; ") : undefined
    });
  },

  group_edit: runGroupEdit,
  onboard: runOnboard,

  link_members: async (ctx) => {
    const before = linkMembersBefore(ctx.proposal);
    // Those already on the link stay even when the roster lacks them.
    const after = linkMembersAfter(ctx.proposal, ctx.choices).filter(
      (id) => before.includes(id) || seen(ctx, [id]).length > 0
    );
    return (await swapLinkMembers(ctx, before, after, "members"))
      ? done({ applied: JSON.stringify(after) })
      : STALE;
  },

  group_links: runGroupLinks,

  territory_code: async (ctx) =>
    (await swapTerritoryCode(ctx, ctx.proposal.from, ctx.proposal.to))
      ? done()
      : STALE,

  map_order: async (ctx) =>
    (await swapMapOrder(
      ctx,
      orderIds(ctx.proposal.data?.before),
      orderIds(ctx.proposal.data?.after)
    ))
      ? done()
      : STALE,

  unit_order: async (ctx) =>
    (await swapUnitOrder(
      ctx,
      listOf(ctx.proposal.data?.before),
      listOf(ctx.proposal.data?.after)
    ))
      ? done()
      : STALE,

  unit_rename: async (ctx) => {
    const result = await swapUnitNames(ctx, unitRenames(ctx.proposal));
    if (!result) return STALE;
    return done({ applied: JSON.stringify(result.made), error: result.error });
  },

  maps_edit: runMapsEdit,

  unit_add: async (ctx) => {
    const target = ctx.proposal.target;
    const units = unitsOf(ctx.proposal);
    if (!target || !units.length) return STALE;
    await callFunction("/map/code/add", {
      method: "POST",
      requestKey: ctx.key("unit-add"),
      body: { map: target.id, codes: units }
    });
    return done();
  }
};

// The homes on a map matching a filter, with what Undo checks.
const homesOn = (map: string, filter: string, requestKey: string) =>
  getList("addresses", {
    filter: `map="${map}" && ${filter}`,
    fields: "id,status,notes",
    requestKey
  });

// New homes nobody has visited or noted yet; only those are safe to remove.
const untouched = (homes: Array<Record<string, unknown>>) =>
  homes.every((home) => home.status === "not_done" && !home.notes);

const unitsOf = (proposal: AssistantProposal) => listOf(proposal.data?.units);

type RunInput = Omit<Context, "key">;

export const runProposal = async (input: RunInput): Promise<Outcome> => {
  const run = RUN[input.proposal.kind];
  if (!run) return STALE;
  return run({
    ...input,
    key: (step) => `assistant-${step}-${input.proposal.id}`
  });
};

// What takes each kind of change back. A record is restored only if no one has
// changed it again since; otherwise the card says it was left (`left`).
type Undo = (
  ctx: Context,
  state: ProposalState,
  left: Outcome
) => Promise<Outcome>;

const UNDONE: Outcome = { status: "undone" };
const undone = (swapped: boolean, left: Outcome) => (swapped ? UNDONE : left);

const undoRename: Undo = async (ctx, _state, left) =>
  undone(
    await swapName(ctx, ctx.proposal.value ?? "", ctx.proposal.previous ?? ""),
    left
  );

const undoHomes: Undo = (ctx, state) => updateHomes(ctx, state);

const undoNewMaps: Undo = async (ctx, state, left) => {
  const { proposal } = ctx;
  const maps = state.recordIds ?? [];
  if (!(await mapsUnused(maps, ctx.key("used")))) return left;
  if (proposal.kind === "territory_create" && state.recordId) {
    // Deleting the territory takes every map and home in it, so it must hold
    // nothing but the maps this card made: one moved or added there since
    // stays, and so does the territory.
    const inside = await getList("maps", {
      filter: `territory="${state.recordId}"`,
      fields: "id",
      requestKey: ctx.key("territory-maps")
    });
    if (inside.some((map) => !maps.includes(map.id))) return left;
    await callFunction("/territory/delete", {
      method: "POST",
      requestKey: ctx.key("territory-delete"),
      body: { territory: state.recordId }
    });
  } else {
    for (const map of maps) {
      await deleteDataById("maps", map, {
        requestKey: ctx.key(`map-delete-${map}`)
      });
    }
  }
  return UNDONE;
};

const undoMessages: Undo = async (ctx, state) =>
  undoneOrLeft(
    (
      await changeEach(
        (state.recordIds ?? []).map((id) => ({ id })),
        async ({ id }) => {
          await updateDataById(
            "messages",
            id,
            ctx.proposal.kind === "mark_read"
              ? { read: false }
              : { pinned: true },
            { requestKey: ctx.key(`message-${id}`) }
          );
          return true;
        }
      )
    ).failed
  );

// Removes what the change created: a link, or a pinned instruction.
const undoCreated: Undo = async (ctx, state) => {
  if (state.recordId) {
    await deleteDataById(
      ctx.proposal.kind === "pin_message" ? "messages" : "assignments",
      state.recordId,
      { requestKey: ctx.key("delete") }
    );
  }
  return UNDONE;
};

// A role goes back only while it is still what the card left: another
// administrator may have changed it again in the minutes Undo is offered.
const undoRole: Undo = async (ctx, state, left) => {
  const { proposal, congregation } = ctx;
  const { candidate, roleId } = state;
  if (!candidate || !roleId) return { status: "done" };
  const from = roleChangeFor(proposal, candidate).from;
  if (proposal.kind === "role_revoke") {
    if (await roleNow(ctx, `user="${candidate.userId}"`, "role-check")) {
      return left;
    }
    // restore: no "you were added" email for someone who never left.
    const restored = await createData(
      "roles",
      { user: candidate.userId, congregation, role: from },
      { requestKey: ctx.key("role"), query: { restore: "true" } }
    );
    return { status: "undone", roleId: restored.id };
  }
  const current = await roleNow(ctx, `id="${roleId}"`, "role-check");
  if (!current || current.role !== proposal.to) return left;
  if (proposal.kind === "role_grant") {
    const deleted = await deleteDataById("roles", roleId, {
      requestKey: ctx.key("role")
    });
    return undone(!!deleted, left);
  }
  await updateDataById(
    "roles",
    roleId,
    { role: from },
    { requestKey: ctx.key("role") }
  );
  return UNDONE;
};

const UNDO: Partial<Record<Kind, Undo>> = {
  maps_edit: undoMapsEdit,
  role_change: undoRole,
  role_revoke: undoRole,
  role_grant: undoRole,
  map_rename: undoRename,
  territory_rename: undoRename,
  tries_reset: undoHomes,
  homes_status: undoHomes,
  dnc_return: undoHomes,
  territory_create: undoNewMaps,
  maps_create: undoNewMaps,
  mark_read: undoMessages,
  unpin_message: undoMessages,
  share_link: undoCreated,
  pin_message: undoCreated,
  quick_link: undoCreated,
  group_edit: undoGroupEdit,
  onboard: undoOnboard,

  // A delete answers false when aborted or the link is already gone.
  group_links: async (ctx, state) =>
    undoneOrLeft(
      (
        await changeEach(
          (state.recordIds ?? []).map((id) => ({ id })),
          async ({ id }) => {
            const deleted = await deleteDataById("assignments", id, {
              requestKey: ctx.key(`delete-${id}`)
            });
            if (
              !deleted &&
              (await getFirstItemOfList("assignments", `id="${id}"`, {
                fields: "id",
                requestKey: ctx.key(`still-${id}`)
              }))
            )
              throw new Error("link not taken back");
            return true;
          }
        )
      ).failed
    ),

  link_members: async (ctx, state, left) =>
    undone(
      await swapLinkMembers(
        ctx,
        listOf(parseJson(state.applied)),
        linkMembersBefore(ctx.proposal),
        "members-back"
      ),
      left
    ),

  territory_code: async (ctx, _state, left) =>
    undone(
      await swapTerritoryCode(ctx, ctx.proposal.to, ctx.proposal.from),
      left
    ),

  map_order: async (ctx, _state, left) =>
    undone(
      await swapMapOrder(
        ctx,
        orderIds(ctx.proposal.data?.after),
        orderIds(ctx.proposal.data?.before)
      ),
      left
    ),

  unit_order: async (ctx, _state, left) =>
    undone(
      await swapUnitOrder(
        ctx,
        listOf(ctx.proposal.data?.after),
        listOf(ctx.proposal.data?.before)
      ),
      left
    ),

  unit_rename: async (ctx, state, left) => {
    const made = parseJson<UnitRename[]>(state.applied);
    const renames = made?.length ? made : unitRenames(ctx.proposal);
    const result = await swapUnitNames(
      ctx,
      renames.map(({ from, to }) => ({ from: to, to: from }))
    );
    if (!result) return left;
    if (!result.error) return UNDONE;
    // Keeps the renames still to take back, for another Undo.
    const back = result.made.map(({ to }) => to);
    return {
      status: "done",
      applied: JSON.stringify(
        renames.filter(({ from }) => !back.includes(from))
      ),
      error: result.error
    };
  },

  map_location: async (ctx, state, left) =>
    undone(
      await swapLocation(ctx, state.applied, ctx.proposal.previous || null),
      left
    ),

  settings: async (ctx, _state, left) =>
    undone(
      await swapSettings(ctx, ctx.proposal.value, ctx.proposal.previous),
      left
    ),

  map_move: async (ctx, _state, left) =>
    undone(
      await swapTerritory(
        ctx,
        String(ctx.proposal.value),
        String(ctx.proposal.previous)
      ),
      left
    ),

  home_update: async (ctx, _state, left) =>
    undone(
      await writeHome(
        ctx,
        ctx.proposal.items?.[0],
        parseHome(ctx.proposal.value),
        parseHome(ctx.proposal.previous)
      ),
      left
    ),

  floor_add: async (ctx, _state, left) => {
    const target = ctx.proposal.target;
    const floor = Number(ctx.proposal.data?.floor);
    if (!target || !Number.isFinite(floor)) return { status: "done" };
    const homes = await homesOn(
      target.id,
      `floor=${floor}`,
      ctx.key("floor-check")
    );
    if (!homes.length || !untouched(homes)) return left;
    await callFunction("/map/floor/remove", {
      method: "POST",
      requestKey: ctx.key("floor-remove"),
      body: { map: target.id, floor }
    });
    return UNDONE;
  },

  unit_add: async (ctx, _state, left) => {
    const target = ctx.proposal.target;
    const units = unitsOf(ctx.proposal);
    if (!target || !units.length) return { status: "done" };
    const homes = await homesOn(
      target.id,
      unitFilter(units),
      ctx.key("unit-check")
    );
    if (!untouched(homes)) return left;
    for (const code of units) {
      await callFunction("/map/code/delete", {
        method: "POST",
        requestKey: ctx.key(`unit-delete-${code}`),
        body: { map: target.id, code }
      });
    }
    return UNDONE;
  }
};

// Whether a kind of change can be taken back at all: an email sent, a link
// ended or a reset cannot.
export const undoable = (kind: Kind) => kind in UNDO;

// Takes a change back; `changedSince` is what the card says when it could not.
export const undoProposal = async (
  proposal: AssistantProposal,
  state: ProposalState,
  congregation: string,
  changedSince: string,
  members?: CongregationMember[]
): Promise<Outcome> => {
  const undo = UNDO[proposal.kind];
  if (!undo) return { status: "done" };
  return undo(
    {
      proposal,
      congregation,
      members,
      key: (step) => `assistant-undo-${step}-${proposal.id}`
    },
    state,
    { status: "done", error: changedSince }
  );
};
