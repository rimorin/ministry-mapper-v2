import type { AuthModel } from "pocketbase";
import type { LinkSession, Policy } from "./policies";
export interface userInterface {
  user: AuthModel;
}

interface nameInterface {
  name: string;
}

interface mapInterface {
  mapId: string;
}

interface congregationInterface {
  congregation: string;
}

interface footerInterface {
  footerSaveAcl: string;
}

interface floorInterface {
  floor: number;
  floorDisplay?: string;
}

export interface typeInterface {
  id: string;
  code: string;
  aoId?: string; // address_options record ID, used for delete in status modal
}

export interface unitDetails {
  id: string;
  number: string;
  note: string;
  type: typeInterface[];
  status: string;
  nhcount: string;
  dnctime: number;
  floor: number;
  sequence: number;
  coordinates?: latlongInterface;
  updated?: number;
  updatedBy?: string;
  totalunits?: number;
}

interface addressOptionResponse {
  id: string;
  aoId: string;
}

export interface mapAddressResponse {
  id: string;
  code: string;
  floor: number;
  sequence: number;
  status: string;
  notes: string;
  not_home_tries: number;
  dnc_time: string;
  coordinates: latlongInterface | null;
  updated: string;
  updated_by: string;
  options: addressOptionResponse[];
}

export interface LinkMapResponse {
  expiry_date: string;
  publisher: string;
  map: {
    id: string;
    description: string | Record<string, string> | null;
    type: string;
    coordinates: latlongInterface | null;
    progress: number;
    aggregates: { notDone: number; notHome: number } | null;
    territory: string;
  };
  congregation: {
    id: string;
    max_tries: number;
    origin: string;
    expiry_hours: number;
    options: Array<{
      id: string;
      code: string;
      description: string;
      is_countable: boolean;
      is_default: boolean;
      sequence: number;
    }>;
  };
  addresses: mapAddressResponse[];
}

export interface nothomeProps {
  nhcount?: string;
  classProp?: string;
}

export interface floorDetails extends floorInterface {
  units: Array<unitDetails>;
}

export interface unitProps {
  type: typeInterface[];
  note?: string;
  status: string;
  nhcount?: string;
  defaultOption?: string;
}

export interface valuesDetails extends floorInterface, nameInterface {
  unit: string;
  unitDisplay?: string;
  type: string;
  note: string;
  postal?: string;
  feedback: string;
  status: string;
  link?: string;
  nhcount?: string;
  units?: string;
  floors?: number;
  newPostal?: string;
  code?: string;
  dnctime?: number;
  sequence: string;
  unitlength?: number;
  territoryType?: number;
  password?: string;
  cpassword?: string;
  propertyPostal?: string;
  instructions?: string;
  linkid?: string;
  linkExpiryHrs?: number;
  map?: string;
}

export type DropDirection = "up" | "down";
export type DropDirections = { [key: string]: DropDirection };

export type adminProps = userInterface;

export type TerritoryPolygonCoordinate = latlongInterface[];

export interface territoryDetails extends nameInterface {
  id: string;
  code: string;
  aggregates: number;
  coordinates?: TerritoryPolygonCoordinate;
}

export interface addressDetails extends nameInterface, coordinatesInterface {
  id: string;
  assigneeDetailsList: Array<LinkSession>;
  personalDetailsList: Array<LinkSession>;
  floors: Array<floorDetails>;
  type: string;
  location?: string;
  aggregates: AggregatesProps;
  sequence: number;
  hasLocation: boolean;
  distanceMeters?: number;
}

export type MapSortMode = "sequence" | "progress" | "proximity";

export interface FormProps {
  handleChange?: (event: React.ChangeEvent<HTMLElement>) => void;
  handleClick?: (event: React.MouseEvent<HTMLElement>) => void;
  handleGroupChange?: (value: string) => void;
  handleChangeValues?: (values: string[]) => void;
  handleDateChange?: (date: Date) => void;
  changeDate?: number;
  changeValue?: string;
  changeValues?: string[];
  name?: string;
  label?: string;
  placeholder?: string;
  required?: boolean;
  information?: string;
  inputType?: string;
  readOnly?: boolean;
  focus?: boolean;
  autoComplete?: string;
  onClear?: () => void;
  textareaClassName?: string;
}

export interface FloorProps {
  handleChange?: (event: React.ChangeEvent<HTMLElement>) => void;
  changeValue: number;
}

export interface TitleProps extends nameInterface, floorInterface {
  unit: string;
  type?: string;
}

export interface BrandingProps {
  naming?: string;
  hideNameOnMobile?: boolean;
}

export interface TerritoryListingProps {
  showListing: boolean;
  hideFunction: () => void;
  selectedTerritory?: string;
  selectedTerritoryId?: string;
  handleSelect?: (
    eventKey: string | null,
    e: React.SyntheticEvent<unknown>
  ) => void;
  territories?: territoryDetails[];
  hideSelectedTerritory?: boolean;
  congregationCode?: string;
}

export interface AuthorizerProp {
  requiredPermission: string;
  userPermission: string | undefined;
  children: React.ReactElement;
}

export interface aggregateBadgeProp {
  aggregate?: number;
  width?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export interface territoryHeaderProp {
  name: string | undefined;
  isMapView?: boolean;
  isAssignmentLoading?: boolean;
  hasSelectedTerritory?: boolean;
  userAccessLevel?: string;
  onToggleView?: () => void;
  onGenerateLink?: () => void;
  onCreateMap?: () => void;
  sortMode?: MapSortMode;
  onSortModeChange?: (mode: MapSortMode) => void;
  isLoadingLocation?: boolean;
}

export interface backToTopProp {
  showButton: boolean;
  onScrollToTop?: () => void;
}

export interface AddressFilter {
  statuses: string[];
  types: string[];
}

export interface territoryTableProps {
  mapView?: boolean;
  showLayoutControls?: boolean;
  filter: AddressFilter;
  policy: Policy;
  addressDetails: addressDetails;
  assignmentId?: string;
  territoryId: string;
  preloadedAddresses?: mapAddressResponse[];
  handleUnitStatusUpdate?: (event: React.MouseEvent<HTMLElement>) => void;
  handleUnitNoUpdate?: (event: React.MouseEvent<HTMLElement>) => void;
  handleFloorDelete?: (event: React.MouseEvent<HTMLElement>) => void;
}

export interface territoryMultiProps {
  floors: floorDetails[];
  filter: AddressFilter;
  addressDetails: addressDetails;
  policy: Policy;
  maxUnitLength: number;
  pendingAddressIds?: Set<string>;
  savedCopy?: boolean;
  handleUnitStatusUpdate: (event: React.MouseEvent<HTMLElement>) => void;
  handleFloorDelete?: (event: React.MouseEvent<HTMLElement>) => void;
  handleUnitDelete?: (event: React.MouseEvent<HTMLElement>) => void;
}

export interface territorySingleProps {
  houses: floorDetails;
  filter: AddressFilter;
  policy: Policy;
  addressDetails: addressDetails;
  pendingAddressIds?: Set<string>;
  savedCopy?: boolean;
  handleHouseUpdate: (event: React.MouseEvent<HTMLElement>) => void;
  handleAddMoreClick?: () => void;
}

export interface SignInDifferentProps {
  handleClick?: (event: React.MouseEvent<HTMLElement>) => void;
}

export interface userDetails extends nameInterface {
  email: string;
  verified: boolean;
  // Not signed in yet, and when they were invited: an invitation lapses 14
  // days on. A role the assistant's Undo gave back carries no date.
  pending: boolean;
  invited?: string;
  role: string;
  roleId: string;
  userId: string;
}

export type CongregationAccessObject = {
  code: string;
  name: string;
  access: string;
};

export interface CongregationListingProps {
  showListing: boolean;
  hideFunction: () => void;
  currentCongCode: string;
  handleSelect?: (
    eventKey: string | null,
    e: React.SyntheticEvent<unknown>
  ) => void;
  congregations?: CongregationAccessObject[];
}

export interface UserListingProps {
  showListing: boolean;
  hideFunction: () => void;
  // Settles once the member's dialog is done with, so the list can catch up.
  handleSelect?: (
    eventKey: string | null,
    e: React.SyntheticEvent<unknown>
  ) => void | Promise<void>;
  users?: userDetails[];
  // Where the publisher role is switched on, the sheet is People: Members and
  // Groups tabs, and a button to invite someone.
  people?: { congregation: string; onInvite: () => void | Promise<void> };
}

export interface UserRoleProps {
  handleRoleChange?: (value: string) => void;
  role?: string;
}

export interface UserModalProps
  extends nameInterface, congregationInterface, footerInterface {
  email?: string | null;
  uid: string;
  role?: string | undefined;
  // The account, for the groups it is in; uid is its role.
  userId?: string;
  // Invited and not signed in yet: the invitation can be sent again.
  pending?: boolean;
}

export interface SelectProps {
  value: string;
  label: string;
}

export interface HouseholdProps {
  handleChange?: (option: SelectProps[]) => void;
  changeValue?: typeInterface[];
  options: Array<SelectProps>;
}

export interface HHOptionProps {
  id: string;
  code: string;
  description: string;
  isCountable: boolean;
  isDefault?: boolean;
  sequence: number;
  isNew?: boolean;
  isDeleted?: boolean;
}

export interface EnvironmentIndicatorProps {
  environment: string;
}

export interface UserRoleBadgeProps {
  role: string | undefined;
}

export type WelcomeProps = nameInterface;
export interface AssignmentModalProps extends congregationInterface {
  assignments: LinkSession[];
  assignmentType?: string;
  assignmentTerritory?: string;
}

export interface ChangeAddressNameModalProps
  extends nameInterface, footerInterface, congregationInterface, mapInterface {}

export interface latlongInterface {
  lat: number;
  lng: number;
}

export interface AddressCoordinatesFieldProps {
  coordinates?: latlongInterface;
  onChange: (coordinates: latlongInterface) => void;
  onSelectOnMap: () => void;
}

interface coordinatesInterface {
  coordinates: latlongInterface;
}

interface originInterface {
  origin: string;
}

export interface ConfigureAddressCoordinatesModalProps
  extends
    mapInterface,
    congregationInterface,
    footerInterface,
    nameInterface,
    originInterface {
  coordinates?: latlongInterface;
  center?: latlongInterface;
  isSelectOnly: boolean;
}

export interface GetMapGeolocationModalProps
  extends coordinatesInterface, originInterface, nameInterface {}

export interface ChangeTerritoryDetailsModalProps
  extends congregationInterface, footerInterface {
  territoryCode: string;
  territoryId: string;
  name: string | undefined;
  onDelete: () => Promise<boolean>;
}

export interface UpdateCongregationOptionsModalProps {
  currentCongregation: string;
}

export interface UpdateCongregationSettingsModalProps {
  currentName: string;
  currentCongregation: string;
  currentMaxTries: number;
  currentDefaultExpiryHrs: number;
  currentIsMultipleSelection: boolean;
}

export interface NewPrivateAddressModalProps
  extends congregationInterface, footerInterface, originInterface {
  territoryCode: string;
  defaultType: string;
}

export interface NewTerritoryCodeModalProps
  extends congregationInterface, footerInterface, originInterface {
  neighbours: TerritoryPolygonCoordinate[];
}

export interface ConfigureTerritoryCoordinatesModalProps
  extends footerInterface, originInterface {
  territoryId?: string;
  territoryName?: string;
  coordinates?: TerritoryPolygonCoordinate;
  isSelectOnly?: boolean;
  // Other territories' boundaries, drawn faintly so a new one lines up.
  neighbours: TerritoryPolygonCoordinate[];
}

export interface NewUnitModalProps
  extends mapInterface, footerInterface, congregationInterface {
  addressData: addressDetails;
  defaultType: string;
}

export interface UpdateProfileModalProps extends userInterface {
  // Offer push notifications: the account can be given maps.
  notifications?: boolean;
}

export interface ConfirmSlipDetailsModalProps {
  addressElement: addressDetails;
  policy: Policy;
  userId: string;
  isPersonalSlip: boolean;
  territoryName?: string;
  existingLinks: LinkSession[];
}

export interface UpdateAddressFeedbackModalProps
  extends nameInterface, mapInterface {
  policy: Policy;
  messageType: string;
  assignmentId?: string;
}

export interface QueuedOp {
  addressId: string;
  assignmentId: string;
  congregation: string;
  updateData: {
    notes: string;
    status: string;
    not_home_tries: number;
    dnc_time: string;
    coordinates: string | null;
  };
  /** Option IDs the user saw when opening the modal — used for 3-way merge at flush time. */
  initialOptionIds: string[];
  /** Option IDs the user wants after saving — the intended final state. */
  desiredOptionIds: string[];
  /** Final rendered type array at enqueue time — used to overlay ops on server snapshots. */
  newTypes?: typeInterface[];
  ts: number;
  /**
   * Present only for address creation ops (absent = update).
   * Flush path checks `op.kind === "create"` to call batchCreateAddress
   * instead of batchUpdateAddress.
   */
  kind?: "create";
  /** Server-record fields that only exist for create ops. */
  createPayload?: {
    map: string;
    territory: string;
    code: string;
    floor: number;
    sequence: number;
    congregation: string;
    source: string;
  };
}

export interface WriteUpdateParams {
  addressId: string;
  mapId: string;
  congregation: string;
  updateData: QueuedOp["updateData"];
  initialTypes: NonNullable<QueuedOp["newTypes"]>;
  desiredTypes: NonNullable<QueuedOp["newTypes"]>;
  onOptimistic?: () => void;
}

export interface WriteCreateParams {
  mapId: string;
  congregation: string;
  createPayload: NonNullable<QueuedOp["createPayload"]>;
  updateData: QueuedOp["updateData"];
  desiredTypes: NonNullable<QueuedOp["newTypes"]>;
  onOptimistic?: (clientId: string) => void;
}

export interface UpdateAddressStatusModalProps {
  addressData: addressDetails | undefined;
  unitDetails: unitDetails;
  policy: Policy;
  writeUpdate: (params: WriteUpdateParams) => Promise<void>;
  onOptimisticUpdate?: (
    addressId: string,
    updateData: QueuedOp["updateData"],
    newTypes: Array<{ id: string; code: string; aoId?: string }>
  ) => void;
}

export interface CreateAddressModalProps {
  addressData: addressDetails;
  policy: Policy;
  sequence: number;
  existingCodes: Set<string>;
  territoryId: string;
  writeCreate: (params: WriteCreateParams) => Promise<void>;
  onOptimisticCreate?: (newUnit: unitDetails) => void;
}

interface AggregatesProps {
  value: number;
  display: string;
  notHome: number;
  notDone: number;
}

export interface Message {
  id: string;
  message: string;
  read: boolean;
  pinned: boolean;
  created: Date;
  created_by: string;
  type: string;
}

export interface MapListingProps {
  sortedAddressList: addressDetails[];
  mapViews: Map<string, boolean>;
  setMapViews: React.Dispatch<React.SetStateAction<Map<string, boolean>>>;
  processingMap: { isProcessing: boolean; mapId: string | null };
  policy: Policy;
  userAccessLevel: string;
  setValues: React.Dispatch<React.SetStateAction<object>>;
  toggleAddressTerritoryListing: () => void;
  addFloorToMap: (mapId: string, higherFloor?: boolean) => Promise<void>;
  resetMap: (mapId: string) => Promise<void>;
  deleteMap: (mapId: string, name: string, showAlert: boolean) => Promise<void>;
  values: object;
  accordionKeys: string[];
  setAccordionKeys: React.Dispatch<React.SetStateAction<string[]>>;
  isReadonly: boolean;
  territoryId: string;
  territoryName?: string;
  // The map at the top of the list, for the assistant to know what is open.
  onMapInView?: (mapId: string) => void;
}

export interface MapRowProps {
  sortedAddressList: addressDetails[];
  mapViews: Map<string, boolean>;
  processingMap: { isProcessing: boolean; mapId: string | null };
  policy: Policy;
  userAccessLevel: string;
  accordionKeys: string[];
  isReadonly: boolean;
  dropDirections: DropDirections;
  territoryId: string;
  territoryName?: string;
  handlers: {
    handleDropdownDirection: (
      event: React.MouseEvent<HTMLElement, globalThis.MouseEvent>,
      dropdownId: string
    ) => void;
    handleToggleMapView: (mapId: string) => void;
    handleShowGetLocation: (addressElement: addressDetails) => void;
    handleShowChangeLocation: (
      mapId: string,
      currentMapName: string,
      coordinates: latlongInterface
    ) => void;
    handleChangeTerritory: (mapId: string, mapName: string) => void;
    handleShowChangeName: (mapId: string, mapName: string) => void;
    handleShowAddUnit: (mapId: string, addressElement: addressDetails) => void;
    handleAddHigherFloor: (mapId: string) => void;
    handleAddLowerFloor: (mapId: string) => void;
    handleResetMap: (mapId: string, mapName: string) => void;
    handleDeleteMap: (mapId: string, mapName: string) => void;
    handleToggleMapExpansion: (mapId: string) => void;
    handleSequenceUpdate: (mapId: string) => void;
  };
  t: import("i18next").TFunction;
}

export interface GenericDropdownButtonProps {
  label: React.ReactNode;
  className?: string;
  align?:
    | "start"
    | "end"
    | { sm: "start" | "end" }
    | { md: "start" | "end" }
    | { lg: "start" | "end" }
    | { xl: "start" | "end" }
    | { xxl: "start" | "end" };
  variant?: string;
  size?: "sm" | "lg";
  drop?: DropDirection;
  "aria-label"?: string;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  children: React.ReactNode;
}

export interface GenericDropdownItemProps {
  onClick?: () => void;
  children: React.ReactNode;
  icon?: React.ReactNode;
  variant?: "default" | "destructive";
}

export interface GenericButtonProps {
  label: React.ReactNode;
  size?: "sm" | "lg";
  variant?: string;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement> | undefined;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  dataAttributes?: Record<string, string>;
  "aria-label"?: string;
  title?: string;
}

export interface MapViewProps {
  sortedAddressList: addressDetails[];
  policy: Policy;
  territoryName?: string;
  onOpenMap: (mapId: string) => void;
}

export interface MissingSetupPageProps {
  message: string;
}

export interface MapControlProps {
  onClick: () => void;
}

export type TravelMode = "WALKING" | "DRIVING";

export interface TravelModeButtonsProps {
  travelMode: TravelMode;
  onTravelModeChange: (travelMode: TravelMode) => void;
  isLoading?: boolean;
}

export interface AssignmentStatus {
  hasAssignments: boolean;
  hasPersonal: boolean;
}

export type LanguageContextType = {
  currentLanguage: string;
  changeLanguage: (language: string) => void;
  languageOptions: { value: string; label: string }[];
};

export interface LanguageProviderProps {
  children: React.ReactNode;
}

export interface LanguageListingProps {
  showListing: boolean;
  hideFunction: () => void;
  handleSelect: (language: string) => void;
  currentLanguage: string;
  languageOptions: Array<{ label: string; value: string }>;
}

export interface CongregationManagementOptions {
  userId: string;
}

export type ThemeMode = "light" | "dark" | "system";

export type ColorTheme =
  | "default"
  | "tangerine"
  | "perpetuity"
  | "cosmic"
  | "mocha";

export interface ThemeContextType {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  actualTheme: "light" | "dark";
  colorTheme: ColorTheme;
  setColorTheme: (colorTheme: ColorTheme) => void;
}

export interface MapSequenceUpdateModalProps
  extends mapInterface, congregationInterface, footerInterface {}

export interface TerritoryMapSequenceModalProps extends footerInterface {
  territoryId: string;
}

export interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "primary" | "secondary";
  focusConfirm?: boolean;
}
