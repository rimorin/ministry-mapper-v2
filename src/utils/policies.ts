import { RecordModel } from "pocketbase";
import i18n from "../i18n";
import { resolveLocalized } from "./resolveLocalized";
import {
  COUNTABLE_HOUSEHOLD_STATUS,
  STATUS_CODES,
  LINK_TYPES,
  DEFAULT_CONGREGATION_MAX_TRIES,
  ENDGAME_PROGRESS_THRESHOLD,
  DEFAULT_MAP_DIRECTION_CONGREGATION_LOCATION,
  USER_ACCESS_LEVELS,
  DEFAULT_SELF_DESTRUCT_HOURS
} from "./constants";
import { HHOptionProps, unitDetails } from "./interface";

export const isEndgame = (progress: number) =>
  progress >= ENDGAME_PROGRESS_THRESHOLD;

export class Policy {
  userName: string;
  userRole: string;
  maxTries: number;
  countableTypes: Array<string>;
  defaultType: string;
  origin: string;
  options: Array<HHOptionProps>;
  defaultExpiryHours: number;
  congregation: string;
  constructor(
    userName = "",
    options?: Array<HHOptionProps>,
    maxtries = DEFAULT_CONGREGATION_MAX_TRIES,
    origin = DEFAULT_MAP_DIRECTION_CONGREGATION_LOCATION,
    userRole = USER_ACCESS_LEVELS.CONDUCTOR.CODE,
    defaultExpiryHours = DEFAULT_SELF_DESTRUCT_HOURS,
    congregation = ""
  ) {
    this.userName = userName;
    this.userRole = userRole;
    this.maxTries = maxtries;
    this.countableTypes = [];
    this.defaultType = "";
    this.defaultExpiryHours = defaultExpiryHours;
    this.origin = origin;
    this.options = options || [];
    this.congregation = congregation;
    options?.forEach((option) => {
      if (option.isCountable) {
        this.countableTypes.push(option.id);
      }
      if (option.isDefault) {
        this.defaultType = option.id;
      }
    });
  }
  isCountable(unit: unitDetails): boolean {
    return (
      COUNTABLE_HOUSEHOLD_STATUS.includes(unit.status as string) &&
      unit.type &&
      unit.type.length > 0 &&
      unit.type.some((type) => this.countableTypes.includes(type.id))
    );
  }
  isCompleted(unit: unitDetails): boolean {
    const tries: number = parseInt(unit.nhcount as string);
    return (
      unit.status === STATUS_CODES.DONE ||
      (unit.status === STATUS_CODES.NOT_HOME && tries >= this.maxTries)
    );
  }
  isAvailable(unit: unitDetails): boolean {
    return this.isCountable(unit) && !this.isCompleted(unit);
  }
  getUnitColor(unit: unitDetails, endgame: boolean): string {
    if (!this.isAvailable(unit)) return "";
    return endgame ? "available cell-highlight" : "available";
  }
  // A change staff made themselves outside the tap path, such as a map reset.
  // A link's name is shared by everyone working it, and their own changes all
  // go through the tap path, so link sessions never count a change as theirs.
  isOwnChange(unit: unitDetails): boolean {
    return (
      this.userRole !== USER_ACCESS_LEVELS.PUBLISHER.CODE &&
      unit.updatedBy === this.userName
    );
  }
  // Markers sit on tiles, not on an opaque cell, so they carry their own classes.
  getMarkerColor(unit: unitDetails, endgame: boolean): string {
    if (!this.isAvailable(unit)) return "";
    return endgame ? "marker-available marker-endgame" : "marker-available";
  }
  isFromAdmin(): boolean {
    return (
      this.userRole === USER_ACCESS_LEVELS.TERRITORY_SERVANT.CODE ||
      this.userRole === USER_ACCESS_LEVELS.CONDUCTOR.CODE ||
      this.userRole === USER_ACCESS_LEVELS.READ_ONLY.CODE
    );
  }
  hasOptions(): boolean {
    return this.options.length > 0;
  }
  getOptionMap(): Map<string, HHOptionProps> {
    return new Map(this.options.map((option) => [option.id, option]));
  }
}

export class LinkSession {
  id: string;
  tokenEndtime: number;
  mapId: string;
  maxTries: number;
  linkType: string;
  userId: string;
  congregation: string | undefined;
  tokenCreatetime: number;
  key: string;
  name: string;
  publisherName: string;
  assignerName: string;
  // The accounts the link was given to; empty for one shared by hand.
  holders: Array<{ id: string; name: string }>;
  constructor(linkData?: RecordModel, key?: string) {
    this.id = "";
    this.tokenEndtime = 0;
    this.mapId = "";
    this.maxTries = DEFAULT_CONGREGATION_MAX_TRIES;
    this.linkType = LINK_TYPES.ASSIGNMENT;
    this.tokenCreatetime = new Date().getTime();
    this.userId = "";
    this.congregation = "";
    this.key = "";
    this.name = "";
    this.publisherName = "";
    this.assignerName = "";
    this.holders = [];
    if (!linkData) return;
    this.id = linkData?.id || "";
    this.key = key || "";
    this.userId = linkData.user;
    this.linkType = linkData.type || LINK_TYPES.ASSIGNMENT;
    this.tokenCreatetime = new Date(linkData.created).getTime();
    this.name = resolveLocalized(
      linkData.expand?.map.description,
      i18n.language
    );
    this.publisherName = linkData.publisher;
    this.assignerName = linkData.expand?.user?.name ?? "";
    this.congregation = linkData.congregation ?? "";
    // The expand drops accounts the caller may not see, so names can be fewer
    // than the ids.
    const names = new Map<string, string>(
      (linkData.expand?.assignees ?? []).map(
        (user: { id: string; name: string }) => [user.id, user.name]
      )
    );
    this.holders = ((linkData.assignees as string[]) ?? []).map((id) => ({
      id,
      name: names.get(id) ?? ""
    }));
    this.tokenEndtime = new Date(linkData.expiry_date).getTime();
  }
}

export class LinkDetails {
  assigneeDetailsList: Array<LinkSession>;
  personalDetailsList: Array<LinkSession>;
  constructor() {
    this.assigneeDetailsList = [];
    this.personalDetailsList = [];
  }
}
