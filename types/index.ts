import { CatalogManual } from "@/types/maintenanceCatalog";

export type Accountant = {
  id: number;
  name: string;
  category: Category;
};

export type AdministrationCompany = {
  id: number;
  name: string;
  rif: string;
  fiscal_address: string;
  phone_number: string;
  created_at: string;
  updated_at: string;
};

/** Registro del catalogo estatico de aeropuertos (public/data/airports.json). */
export type Airport = {
  iata: string;
  icao: string;
  name: string;
  city: string;
  country: string;
};

/** Aeronave de aerolínea: flota propia o externa (solo para registrar carga). */
export type AirlineAircraft = {
  id: number;
  brand: string;
  model: string;
  serial: string;
  acronym: string;
  status: "VENDIDO" | "EN POSESION" | "RENTADO";
  owner: string;
  comments: string | null;
  fabricant_date: string;
  is_external: boolean;
  inac: boolean;
  location_id: number;
  location?: Location;
  manufacturer_id: number | null;
  manufacturer?: Manufacturer;
};

/** Respuesta de `aircraft-acronyms` (ambas ramas). */
export type AircraftAcronym = {
  id: number;
  acronym: string;
  model: string | null;
};

export type AdministrationArticle = {
  id: number;
  serial: string;
  name: string;
  status: "VENDIDO" | "EN POSESION" | "RENTADO";
  price: string;
  brand: string;
  type: string;
};

/** Documento consignado de un artículo (nuevo sistema documental). */
export type ArticleDocument = {
  id: number;
  file_path: string | null;
  file_url: string | null;
  is_physical: boolean;
  is_unavailable?: boolean;
  unavailable_reason?: string | null;
  registered_by?: string | null;
};

/** Requerimiento documental de un artículo: tipo esperado + documentos consignados. */
export type ArticleDocumentRequirementSummary = {
  id: number;
  document_type: { id: number; name: string; regulation: string | null } | null;
  documents: ArticleDocument[];
};

export type Article = {
  id: number;
  article_type?: string;
  part_number: string;
  alternative_part_number?: string[];
  status?: string;
  serial?: string;
  description?: string;
  zone?: string;
  manufacturer?: Manufacturer;
  condition?: Condition;
  condition_id?: string;
  weight?: number;
  cost?: number;
  unit?: string;
  quantity?: number;
  /**
   * Lote del artículo según los endpoints de listado. El endpoint `show`
   * (`/article/{id}`) lo devuelve como `batch`, no aquí: al editar hay que
   * leer `initialData.batch ?? initialData.batches` o el campo queda vacío.
   */
  batches?: Batch;
  batch_id?: number;
  vendor_id?: string;
  has_documentation?: boolean;
  /** Rutas de archivos consignados (lista plana, para vistas simples). */
  certificates?: string[];
  /** Checklist documental completo del artículo. */
  document_requirements?: ArticleDocumentRequirementSummary[];
  image?: File | string;
  primary_unit_id?: number;
  inspector?: string;
  inspect_date?: string;
  ata_code?: string;
  /** Orden de compra del sistema que originó el artículo, si nació de un ciclo de compra. */
  purchase_order_id?: number | null;
  /**
   * Número de orden a mostrar. El backend antepone el de la orden del sistema;
   * cuando no hay orden, es el que compras carga a mano en el formulario.
   */
  purchase_order_number?: string | null;
  needs_calibration?: boolean;
  calibration_date?: string | null;
  next_calibration?: string;
  tool_status?:
    "CALIBRATED" | "IN_CALIBRATION" | "EXPIRED" | "NOT_APPLICABLE" | string;
  /** Caja de herramientas en la que está la herramienta, si está en una. */
  tool_box?: { id: number; name: string | null } | null;
};

export type Bank = {
  id: number;
  name: string;
  slug?: string;
  type: "DOMESTIC" | "FOREIGN";
  registered_by?: string | null;
  updated_by?: string | null;
};

/**
 * Jerarquía: Banco → Cuenta bancaria. Los métodos de pago son un catálogo
 * global habilitado por cuenta (pivote) y las tarjetas pertenecen a una
 * cuenta bajo uno de sus métodos. Las cuentas viven en master y su
 * habilitación por compañía (companies) la administra únicamente un SUPERUSER.
 */
export type BankAccount = {
  id: number;
  name: string;
  slug?: string;
  account_number: string;
  account_type: "CHECKING" | "SAVINGS";
  account_owner: "INDIVIDUAL" | "CORPORATE";
  bank: Bank;
  /** Compañías habilitadas para operar con la cuenta. */
  companies?: Pick<Company, "id" | "name">[];
  /** Métodos de pago (catálogo global) que esta cuenta puede usar. */
  payment_methods?: PaymentMethod[];
  bank_cards?: BankCard[];
  /** La cuenta también pertenece a otras compañías. */
  is_shared?: boolean;
  can_delete?: boolean;
  can_manage_companies?: boolean;
  /** El rol actual solo ve los últimos 4 dígitos. */
  number_masked?: boolean;
  registered_by?: string | null;
  updated_by?: string | null;
};

/**
 * Método de pago: catálogo FIJO definido por el sistema (seeder) — el
 * nombre del registro ES el tipo (Efectivo, Pago Móvil, Tarjeta de
 * Crédito, ...). Solo lectura vía API; solo name + timestamps.
 */
export type PaymentMethod = {
  id: number;
  name: string;
  /** Cuentas habilitadas para usar este método (solo en el listado admin). */
  bank_accounts?: Pick<BankAccount, "id" | "name" | "account_number">[];
  created_at?: string;
  updated_at?: string;
};

export type Batch = {
  id: number;
  name: string;
  slug: string;
  description: string;
  category: string;
  ata_code: string;
  brand: string;
  is_hazardous: boolean;
  unit: Unit;
  /** Nivel que dispara la alerta de stock, contra la suma de sus lotes. */
  min_quantity: number;
  /** Nivel objetivo de reposición, no un tope de existencia. */
  maximum_quantity?: number | null;
  zone: string;
  warehouse_id: number;
  warehouse_name: string;
};

/**
 * Tarjeta bancaria: pertenece a una cuenta y se usa bajo un método de pago
 * del catálogo fijo (habilitado para esa cuenta). El tipo de la tarjeta lo
 * define su método (Tarjeta de Crédito / Débito / Prepagada) — no tiene
 * campo type propio. Su validez por compañía la define un SUPERUSER.
 */
export type BankCard = {
  id: number;
  name: string;
  card_number: string;
  bank_account_id: number;
  bank_account?: BankAccount;
  payment_method_id: number;
  payment_method?: PaymentMethod;
  /** Compañías para las que la tarjeta es válida. */
  companies?: Pick<Company, "id" | "name">[];
  /** La tarjeta también pertenece a otras compañías. */
  is_shared?: boolean;
  can_delete?: boolean;
  can_manage_companies?: boolean;
  /** El rol actual solo ve los últimos 4 dígitos. */
  number_masked?: boolean;
  registered_by?: string | null;
  updated_by?: string | null;
};

export type Cash = {
  id: number;
  name: string;
  total_amount: string;
  coin: "BOLIVARES" | "DOLARES" | "EUROS";
  type: "EFECTIVO" | "TRANSFERENCIA";
};

export type CashMovement = {
  id: number;
  employee_responsible: Employee;
  cash: Cash;
  company: Company;
  date: Date;
  type: "INCOME" | "OUTPUT";
  details: string;
  reference_cod: string;
  total_amount: string;
  bank_account: BankAccount;
  vendor: AdministrationVendor;
  client: AirlineClient;
  accountant: Accountant;
  category: Category;
  cash_movement_details: CashMovementDetails[];
};

export type CashMovementDetails = {
  id: number;
  accountant: Accountant;
  category: Category;
  details: string;
  amount: string;
};

export type Category = {
  id: number;
  name: string;
  accountant: Accountant;
};

export type AeronauticalClient = {
  id: number;
  name: string;
  authorizing: "PROPIETARIO" | "EXPLOTADOR" | null;
  dni: string | null;
  dni_type: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
};

export type AirlineClient = {
  id: number;
  name: string;
  dni: string;
  dni_type: string;
  address: string;
  email: string;
  phone: string;
  balance: number;
  pay_credit_days: number;
};

export type Condition = {
  id: number;
  name: string;
  description: string;
  /** Lo que sale en esta condición (p. ej. resguardo) se informa pero no suma al costo. */
  excluded_from_cost?: boolean;
  registered_by: string;
  updated_by: string;
};

/** Sin `min_quantity`: el nivel que alerta pertenece al renglón, no al lote. */
export interface ConsumableArticle extends Article {
  is_managed?: boolean;
  quantity?: number;
  expiration_date?: string;
  fabrication_date?: string;
}

/**
 * Renglón de consumible bajo su stock mínimo, tal como lo devuelve
 * GET .../articles/low-stock-consumables.
 *
 * La alerta es del renglón y no de un lote suyo: un consumible casi nunca se
 * repite —cada compra entra como artículo nuevo porque trae otro número de
 * lote—, así que comparar lote por lote levantaba una alerta por cada uno
 * sobre un renglón que en total estaba sobrado. `stored_quantity` es la suma
 * de los lotes almacenados, que es lo que se contrasta contra el mínimo.
 */
export interface LowStockConsumableBatch extends Pick<
  Batch,
  "id" | "name" | "min_quantity" | "unit"
> {
  maximum_quantity?: number | null;
  stored_quantity: number;
  /**
   * Existencia que quedó FUERA de `stored_quantity` por estar declarada en otra
   * unidad. La unidad se declara por lote, así que un renglón puede tener lotes
   * en unidades distintas y sin equivalencia entre ellas; sumarlos daría un
   * número sin significado, así que se apartan y se muestran aparte.
   */
  excluded_stock?: {
    unit_id: number | null;
    quantity: number;
    unit_label: string | null;
  }[];
  in_transit?: InTransitDetail[];
}

/**
 * Conversión de un artículo hacia una unidad alterna, ya orientada hacia la
 * unidad base: `base_per_unit` es cuántas unidades base hay en 1 unidad
 * alterna, de modo que pasar a base es siempre una multiplicación.
 *
 *   1 CAJA = 100 UNIDAD (base UNIDAD)  → base_per_unit = 100
 *   1 mL   = 0.001 LITRO (base LITRO)  → base_per_unit = 0.001
 */
export type Convertion = {
  id: number;
  unit: Unit;
  base_per_unit: number;
  lectura: string;
  /**
   * La equivalencia dicha en la dirección en que se declaró. Preferirla siempre
   * al mostrarla: `lectura` es literal y se vuelve ilegible cuando el factor
   * queda por debajo de 1 ("1 YARDA = 0.027777777778 UNIDAD" es lo que se
   * guardó al escribir "1 UNIDAD = 36 YARDAS").
   */
  lectura_legible?: string;
  captured_direction?: "base_per_unit" | "units_per_base" | null;
  preview: string;
};

export type Company = {
  id: number;
  name: string;
  description: string;
  slug: string;
  rif: string;
  cod_inac: string;
  fiscal_address: string;
  phone_number: string;
  alt_phone_number: string | null;
  cod_iata: string;
  cod_oaci: string;
  acronym: string;
  isOMAC: boolean;
  logo: string | null;
  modules: Module[];
  created_at: string;
  updated_at: string;
};

export type Module = {
  id: number;
  label: string;
  value: string;
  registered_by: string;
};

export interface ComponentArticle extends Article {
  expiration_date?: string;
  fabrication_date?: string;
  hour_date?: number;
  cycle_date?: number;
  calendar_date?: string;
  component_id?: number;
}

export type Credit = {
  id: number;
  renting: Renting;
  flight: Flight;
  vendor: AdministrationVendor;
  client: AirlineClient;
  details: string;
  type: "PAGAR" | "COBRAR";
  opening_date: Date;
  closing_date: Date;
  deadline: Date;
  debt: number;
  payed_amount: number;
  status: "PENDIENTE" | "PAGADO";
};

export type CreditPayment = {
  id: number;
  bank_account: BankAccount;
  pay_method: "EFECTIVO" | "TRANSFERENCIA";
  pay_amount: string;
  payment_date: Date;
  pay_description: string;
};

export type LibraryFolderNode = {
  id: string;
  name: string;
  path: string;
  children: LibraryFolderNode[];
  /** Visible solo para una lista de empleados. */
  restricted?: boolean;
  /** Carpeta ajena que solo se recorre para llegar a una compartida. */
  navigation_only?: boolean;
};

export type Department = {
  id: number;
  name: string;
  email: string;
  acronym: string;
  registered_by: string;
  updated_by: string | null;
  library_folder_tree: LibraryFolderNode[] | null;
  department_parent_id?: number | null;
  descendants: Department[];
};

export type AeronauticalAircraft = {
  id: number;
  client: AeronauticalClient;
  manufacturer: Manufacturer;
  serial: string;
  model: string;
  acronym: string;
  flight_hours: number | string; // Puede venir como "4,324.00"
  flight_cycles: number | string; // Puede venir como "324.00"
  fabricant_date: string;
  aircraft_parts: MaintenanceAircraftPart[];
  aircraft_assignments?: AircraftAssingment[];
  uninstalled_parts?: AircraftAssingment[];
  location: Location;
  comments: string;
};

export type AircraftAssingment = {
  id: string;
  aircraft: AeronauticalAircraft;
  aircraft_part: MaintenanceAircraftPart;
  assigned_date: string | Date;
  removed_date: string | Date | null;
  time_since_new: number | null;
  cycles_since_new: number | null;
  time_since_overhaul: number | null;
  cycles_since_overhaul: number | null;
  /** Lectura de la parte al removerse; null en remociones anteriores a que se guardara. */
  removed_time_since_new?: number | null;
  removed_cycles_since_new?: number | null;
  removed_time_since_overhaul?: number | null;
  removed_cycles_since_overhaul?: number | null;
  position: string | null;
  ata_chapter: string | null;
  part_order: number | null;
};

export type MaintenanceAircraftPart = {
  id?: number;
  part_number: string;
  /** Ya no existe en la base: se nombra por tipo (`partLabel`); queda para vistas que aún lo leen. */
  part_name?: string;
  serial?: string | null;
  condition_type: string;
  time_since_new?: number | string | null;
  time_since_overhaul?: number | string | null;
  cycles_since_new?: number | string | null;
  cycles_since_overhaul?: number | string | null;
  is_father?: boolean;
  aircraft_id?: string;
  parent_part_id?: number | null;
  /** Solo en las desinstaladas: la parte de la que colgaba. */
  parent_part?: Pick<
    MaintenanceAircraftPart,
    "id" | "part_number" | "type"
  > | null;
  sub_parts?: MaintenanceAircraftPart[];
  aircraft?: AeronauticalAircraft;
  type: string;
  description: string;
  manufacturer_id?: number | string | null;
  /** En las subpartes llegan de su instalación vigente; en las raíces están en la asignación. */
  position?: string | null;
  ata_chapter?: string | null;
  part_order?: number | null;
  /** Solo en las respuestas de los controles; `part_order` fija su número ("Motor 1"). */
  current_assignment?: { part_order?: number | null } | null;
};

export type MaintenanceCountingMethod = "HOURS" | "CYCLES" | "DAYS";

export type MaintenanceProvider = {
  id: number;
  name: string;
};

export type ComplianceStatus = "CURRENT" | "COMPLETED";

/**
 * Un período de cumplimiento, igual en los cuatro controles: nace VIGENTE al
 * iniciarse y pasa a CUMPLIDO al cerrarse con su fecha, lecturas de fin y la
 * OT que lo culminó. Un ítem tiene a lo sumo uno vigente; sin él no hay reloj.
 */
export type ControlComplianceBase = {
  id: number;
  status: ComplianceStatus;
  /** "A realizar": el ítem nunca se ha realizado; el cumplimiento es solo el punto de partida y no tiene entidad. */
  never_performed?: boolean;
  maintenance_provider_id?: number | string | null;
  maintenance_provider?: MaintenanceProvider | null;
  /** Null en un período por horas o ciclos cuya fecha de inicio no se conoce: el reloj parte de la lectura. */
  applied_date: string | null;
  applied_hours?: number | string | null;
  applied_cycles?: number | string | null;
  completed_date?: string | null;
  completed_hours?: number | string | null;
  completed_cycles?: number | string | null;
  work_order_id?: number | string | null;
  work_order?: WorkOrder | null;
  // Manual del catálogo vigente al iniciarse el cumplimiento, congelado:
  // no cambia si el manual se renombra o se revisa después.
  maintenance_catalog_manual_id?: number | string | null;
  manual_revision?: string | null;
  manual_effective_date?: string | null;
  catalog_manual?: CatalogManual | null;
  notes?: string | null;
  registered_by?: string;
  created_at?: string;
};

export type MaintenanceCompliance = ControlComplianceBase & {
  maintenance_control_item_id: number;
  maintenance_control_item?: MaintenanceControlItem;
};

/**
 * Un intervalo de vencimiento del ítem (unidad + límite). N por ítem, máximo
 * uno por unidad ("lo que ocurra primero", ej. 6000 Hrs Ó 1825 Días — hasta
 * 3). `initial_value` solo viaja al guardar el ítem: es la lectura de esa
 * unidad en la aplicación (`applied_date`) y el backend la guarda en el
 * cumplimiento vigente, no en el intervalo.
 */
export type MaintenanceControlItemInterval = {
  id?: number;
  counting_method: MaintenanceCountingMethod;
  limit_value: number | string;
  initial_value?: number | string | null;
};

export type MaintenanceItemStatus = "OK" | "WARNING" | "CRITICAL" | "OVERDUE";

/** Un intervalo ya resuelto por MaintenanceControlCalculator (backend). */
export type ComputedMaintenanceInterval = {
  counting_method: MaintenanceCountingMethod;
  limit_value: number;
  /** Lectura inicial (o del último cumplimiento) en la unidad de este intervalo; null en DAYS. */
  applied_value: number | null;
  /** Lo que el componente ya traía gastado al evento (0 en servicios de aeronave/motor). */
  consumed_at_event: number;
  /** Acumulado hoy desde el último overhaul/reemplazo ("Componente desde OH" del 43-004). */
  since_event_value: number | null;
  next_value: number | null;
  next_date: string | null;
  remaining_value: number | null;
  estimate_date: string | null;
  /** null = no calculable (falta la lectura inicial): no aporta al estado del ítem. */
  status: MaintenanceItemStatus | null;
  /**
   * El estado que cuenta para ALERTAR, aparte del color (`status`): un intervalo
   * en horas o ciclos bajo el umbral pero con la fecha estimada más allá de la
   * anticipación de la compañía (4 meses por defecto) no alerta y viene "OK".
   * Ausente en datos viejos.
   */
  alert_status?: MaintenanceItemStatus | null;
};

/**
 * Aplicada/Próximo/Remanente/Estimación/Estado de un ítem, calculado en el
 * backend (MaintenanceControlCalculator) — única fuente de verdad, tanto
 * para esta pantalla como para el PDF INAC-43-008. El frontend solo formatea
 * estos números/fechas, ver lib/maintenanceControlCalc.ts.
 */
export type MaintenanceControlItemComputed = {
  /** Null cuando la fecha de inicio del período no se conoce (solo posible sin límites en días). */
  applied_date: string | null;
  applied_value: number | null;
  applied_unit: MaintenanceCountingMethod | null;
  provider_name: string | null;
  never_performed?: boolean;
  status: MaintenanceItemStatus;
  /** El peor `alert_status` de sus intervalos: lo que usan las alertas; el color sigue a `status`. */
  alert_status?: MaintenanceItemStatus;
  intervals: ComputedMaintenanceInterval[];
};

/**
 * Un ítem tal como lo devuelve GET .../snapshot — el estado del control
 * reconstruido a una fecha pasada (MaintenanceControlSnapshotService), no
 * un MaintenanceControlItem completo. `computed` alcanza para reusar
 * computeMaintenanceItem() sin cambios.
 */
export type MaintenanceControlSnapshotItem = {
  id: number;
  item_type: "CERTIFICATE" | "SERVICE";
  description: string;
  declared_description?: string | null;
  /** Parte de la que cuelga el servicio; null si es de la aeronave como conjunto. */
  aircraft_part_id: number | null;
  part_label: string | null;
  /** null = a esa fecha el ítem no tenía cumplimiento vigente. */
  computed: MaintenanceControlItemComputed | null;
};

/** Identificación de una parte a la fecha consultada (TSN/CSN reconstruidos). */
export type MaintenanceControlSnapshotPart = {
  id: number;
  type: string | null;
  /** Posición asignada en la aeronave; fija qué parte es "Motor 1". */
  part_order: number | null;
  manufacturer: string | null;
  part_number: string | null;
  serial: string | null;
  tsn: number | null;
  csn: number | null;
};

/** Lo común de los cuatro snapshots: corte, aeronave, partes y parámetros del control. */
export type ControlSnapshotBase = {
  as_of: string;
  control: {
    id: number;
    title: string;
    remaining_percentage: number;
    has_percentage_overrides: boolean;
  };
  /** Promedio diario de los 30 días previos al corte; null sin matrícula. */
  daily_average: {
    daily_average_hours: number;
    daily_average_cycles: number;
    days_considered: number;
  } | null;
  aircraft: {
    acronym: string;
    manufacturer: string | null;
    model: string | null;
    serial: string | null;
    flight_hours: number;
    flight_cycles: number;
  };
  /** Ya en el orden del control en vivo (tipo, `part_order`, id). */
  parts: MaintenanceControlSnapshotPart[];
};

export type MaintenanceControlSnapshot = ControlSnapshotBase & {
  items: MaintenanceControlSnapshotItem[];
};

/** Una AD a la fecha consultada (DirectiveControlSnapshotService). */
export type DirectiveControlSnapshotItem = {
  id: number;
  ad_number: string;
  authority: DirectiveAuthority;
  revision: string | null;
  description: string;
  declared_description?: string | null;
  reference_document: string | null;
  compliance_method: string | null;
  compliance_type: DirectiveComplianceType;
  remaining_percentage: number | string | null;
  aircraft_part_id: number | null;
  /** A esa fecha tenía un cumplimiento vigente (con o sin plazo). */
  has_current_compliance: boolean;
  /** null = sin reloj: cumplida (única vez), sin cumplimiento vigente o sin plazo. */
  computed: MaintenanceControlItemComputed | null;
  /** Fecha en que se cumplió, si era de única vez y ya estaba cumplida a esa fecha. */
  complied_at: string | null;
  complied_method: string | null;
  complied_provider: string | null;
};

export type DirectiveControlSnapshot = ControlSnapshotBase & {
  items: DirectiveControlSnapshotItem[];
};

/** Un componente a la fecha consultada (ComponentControlSnapshotService). */
export type ComponentControlSnapshotItem = {
  id: number;
  description: string;
  declared_description?: string | null;
  part_number: string;
  serial: string;
  position: string | null;
  action: ComponentAction;
  flags: ControlItemFlag[];
  remaining_percentage: number | string | null;
  limit_kinds: ComponentLimitKind[];
  aircraft_part_id: number | null;
  computed: MaintenanceControlItemComputed | null;
};

export type ComponentControlSnapshot = ControlSnapshotBase & {
  items: ComponentControlSnapshotItem[];
};

/** Una tarea de un equipo de aviónica a la fecha consultada. */
export type AvionicsControlSnapshotTask = {
  id: number;
  action: AvionicsAction;
  is_on_condition: boolean;
  remaining_percentage: number | string | null;
  /** null = por condición, o sin cumplimiento vigente a esa fecha. */
  computed: MaintenanceControlItemComputed | null;
};

export type AvionicsControlSnapshotItem = {
  id: number;
  description: string;
  declared_description?: string | null;
  part_number: string;
  serial: string;
  position: string | null;
  reference_document: string | null;
  flags: ControlItemFlag[];
  tasks: AvionicsControlSnapshotTask[];
};

export type AvionicsControlSnapshot = ControlSnapshotBase & {
  items: AvionicsControlSnapshotItem[];
};

// ─── Bandeja de trabajo ─────────────────────────────────────────────────────
// Transversal a los cuatro controles: lo que el usuario fue marcando en
// Mantenimiento, Componentes, Aviónica y Directivas, de cualquier aeronave,
// para resolverlo después. Acumula libre; se valida al emitir.

/** Los mismos nombres que usa el backend (ControlQueueEntry::TYPES). */
export type ControlQueueType =
  | "maintenance_control_item"
  | "component_control_item"
  | "avionics_control_task"
  | "directive_control_item";

/**
 * A qué conjunto de la aeronave pertenece el ítem, que es lo que decide en qué
 * hoja del formato entra: los certificados van en la suya, los servicios de la
 * aeronave en la de aeronave, y cada motor/hélice en la propia.
 */
export type ControlQueueGroupKind = "CERTIFICATE" | "AIRCRAFT" | "PART";

export type ControlQueueEntry = {
  id: number;
  type: ControlQueueType;
  item_id: number;
  aircraft_id: number;
  aircraft_acronym?: string | null;
  /** Solo en entradas cuyo ítem se eliminó después de entrar a la bandeja. */
  missing?: boolean;
  group_kind?: ControlQueueGroupKind;
  /** Identifica el conjunto concreto: dos motores son dos grupos distintos. */
  group_key?: string;
  group_label?: string;
  part_type?: string | null;
  /** Serial de la parte, suelto: la etiqueta se rearma sin parsear `group_label`. */
  part_serial?: string | null;
  control_id?: number | null;
  control_title?: string | null;
  label?: string;
  /** Acción del ítem (componentes/aviónica); se traduce en el frontend. */
  action?: ComponentAction | AvionicsAction | null;
  /** Null cuando el ítem no tiene estado calculable (por condición, AD de única vez cumplida). */
  computed?: MaintenanceControlItemComputed | null;
  retired_at?: string | null;
  pending_work_order?: {
    id: number;
    order_number: string;
    status: string;
  } | null;
  note?: string | null;
  queued_at?: string;
  /** false = el ítem no tiene cumplimiento vigente y no admite OT. */
  has_current_compliance?: boolean;
};

export type ControlQueue = {
  entries: ControlQueueEntry[];
};

/** Un formato INAC con filas en lo seleccionado. */
export type ControlQueueFormat = {
  format: string;
  label: string;
  rows: number;
};

/** Resultado de atar una OT a la selección: lo que entró y lo que no. */
export type ControlQueueAttachResult = {
  work_order: { id: number; order_number: string };
  attached: { id: number; label?: string }[];
  skipped: { id: number; label?: string; reason: string }[];
};

// ─── Control de Componentes (Forma INAC-43-004) ─────────────────────────────
// Hermano del Control de Mantenimiento: mismo `computed` (el calculador es el
// mismo), pero cada ítem es un componente físico P/N + S/N.

/** Qué exige el límite al cumplirse ("descripción del trabajo" del 43-004). */
export type ComponentAction = "OVERHAUL" | "CHECK" | "TEST";

/** HARD_TIME se overhaulea al límite; LIFE_LIMIT se descarta y se reemplaza. */
export type ComponentLimitKind = "HARD_TIME" | "LIFE_LIMIT";

export type ComponentControlItemInterval = {
  id?: number;
  counting_method: MaintenanceCountingMethod;
  limit_kind: ComponentLimitKind;
  limit_value: number | string;
  /** Lectura del PADRE (aeronave/motor/hélice) en el evento; null en DAYS. */
  initial_value?: number | string | null;
  /** Lo que el componente ya traía gastado al instalarse ("HRS INT"/"CYC INST"). */
  consumed_at_event?: number | string | null;
};

export type ComponentCompliance = ControlComplianceBase & {
  component_control_item_id: number;
  component_control_item?: ComponentControlItem;
  /** Qué se le hizo al componente en este período. */
  action: ComponentAction;
  /** Lo que el componente traía consumido al iniciarse (0 tras un overhaul). */
  consumed_hours: number | string;
  consumed_cycles: number | string;
  consumed_days?: number | string;
};

/** Lo que tiene cumplimientos no se elimina: se da de baja y queda fuera del cálculo. */
export type Retirable = {
  retired_at?: string | null;
  retired_by?: string | null;
};

/** Banderas de un ítem de control; los códigos los define el backend (ControlItemFlag). */
export type ControlItemFlag = "HAZARDOUS" | "EMERGENCY_EQUIPMENT";

export type PartCounterSource = "TSN" | "TSO";

export type ComponentControlItem = Retirable & {
  id?: number;
  component_control_id?: number;
  /** Motor/hélice del que cuelga; null = fuselaje. */
  aircraft_part_id?: number | string | null;
  counter_source?: PartCounterSource;
  aircraft_part?: MaintenanceAircraftPart | null;
  maintenance_provider_id?: number | string | null;
  maintenance_provider?: MaintenanceProvider;
  maintenance_catalog_service_id?: number | null;
  flags: ControlItemFlag[];
  description: string;
  /** Redacción para formatos (OT, INAC...); si falta se usa `description`. */
  declared_description?: string | null;
  part_number: string;
  serial: string;
  position?: string | null;
  action: ComponentAction;
  reference_document?: string | null;
  /** Null = hereda el `remaining_percentage` del control. */
  remaining_percentage?: number | string | null;
  intervals: ComponentControlItemInterval[];
  /** null = sin cumplimiento vigente: no hay reloj que calcular. */
  computed?: MaintenanceControlItemComputed | null;
  current_compliance?: ComponentCompliance | null;
  last_completed_compliance?: ComponentCompliance | null;
};

export type ComponentControl = Retirable & {
  id: number;
  aircraft_id: number | string;
  aircraft: AeronauticalAircraft;
  title: string;
  description?: string | null;
  has_reference_manual: boolean;
  reference_manual?: string | null;
  maintenance_catalog_manual_id?: number | string | null;
  catalog_manual?: CatalogManual | null;
  remaining_percentage: number | string;
  active_items_count?: number;
  items?: ComponentControlItem[];
  registered_by?: string;
  updated_by?: string;
  created_at?: string;
  updated_at?: string;
};

// ─── Control de Aviónica (Forma INAC-43-005) ────────────────────────────────
// Inventario certificado de equipos de aviónica. El vencimiento vive en la
// TAREA (un equipo puede tener varias, con reloj propio); "por condición" =
// sin plazo, solo se lista y se verifica.

export type AvionicsAction =
  | "FUNCTIONAL_CHECK"
  | "CERTIFICATION"
  | "CALIBRATION"
  | "REPLACEMENT"
  | "DATA_DOWNLOAD";

export type AvionicsControlTaskInterval = {
  id?: number;
  counting_method: MaintenanceCountingMethod;
  limit_value: number | string;
  initial_value?: number | string | null;
};

export type AvionicsCompliance = ControlComplianceBase & {
  avionics_control_task_id: number;
  task?: AvionicsControlTask;
};

export type AvionicsControlTask = Retirable & {
  id?: number;
  avionics_control_item_id?: number;
  maintenance_provider_id?: number | string | null;
  maintenance_provider?: MaintenanceProvider | null;
  action: AvionicsAction;
  is_on_condition: boolean;
  /** Null = hereda el `remaining_percentage` del control. */
  remaining_percentage?: number | string | null;
  intervals: AvionicsControlTaskInterval[];
  /** null cuando la tarea es por condición o no tiene cumplimiento vigente. */
  computed?: MaintenanceControlItemComputed | null;
  current_compliance?: AvionicsCompliance | null;
  last_completed_compliance?: AvionicsCompliance | null;
};

export type AvionicsControlItem = Retirable & {
  id?: number;
  avionics_control_id?: number;
  aircraft_part_id?: number | string | null;
  aircraft_part?: MaintenanceAircraftPart | null;
  maintenance_catalog_service_id?: number | null;
  flags: ControlItemFlag[];
  description: string;
  /** Redacción para formatos (OT, INAC...); si falta se usa `description`. */
  declared_description?: string | null;
  part_number: string;
  serial: string;
  position?: string | null;
  reference_document?: string | null;
  tasks: AvionicsControlTask[];
  /** Peor estado entre sus tareas programadas; null si todas son por condición. */
  status_computed?: MaintenanceItemStatus | null;
};

export type AvionicsControl = Retirable & {
  id: number;
  aircraft_id: number | string;
  aircraft: AeronauticalAircraft;
  title: string;
  description?: string | null;
  has_reference_manual: boolean;
  reference_manual?: string | null;
  maintenance_catalog_manual_id?: number | string | null;
  catalog_manual?: CatalogManual | null;
  remaining_percentage: number | string;
  active_items_count?: number;
  items?: AvionicsControlItem[];
  registered_by?: string;
  updated_by?: string;
  created_at?: string;
  updated_at?: string;
};

// ─── Control de Directivas de Aeronavegabilidad (Formulario INAC 39-001) ────
// Una AD por conjunto (aeronave / motor / hélice). Solo las APPLICABLE llevan
// reloj; única vez cumplida → cerrada (complied_at).

export type DirectiveAuthority = "INAC" | "FAA" | "EASA" | "OTHER";
export type DirectiveComplianceType = "ONE_TIME" | "RECURRENT";

export type DirectiveControlItemInterval = {
  id?: number;
  counting_method: MaintenanceCountingMethod;
  limit_value: number | string;
  initial_value?: number | string | null;
};

export type DirectiveCompliance = ControlComplianceBase & {
  directive_control_item_id: number;
  directive_control_item?: DirectiveControlItem;
  compliance_method?: string | null;
};

export type DirectiveControlItem = Retirable & {
  id?: number;
  directive_control_id?: number;
  aircraft_part_id?: number | string | null;
  counter_source?: PartCounterSource;
  aircraft_part?: MaintenanceAircraftPart | null;
  maintenance_provider_id?: number | string | null;
  maintenance_provider?: MaintenanceProvider | null;
  maintenance_catalog_service_id?: number | null;
  ad_number: string;
  authority: DirectiveAuthority;
  revision?: string | null;
  description: string;
  /** Redacción para formatos (OT, INAC...); si falta se usa `description`. */
  declared_description?: string | null;
  reference_document?: string | null;
  compliance_method?: string | null;
  compliance_type: DirectiveComplianceType;
  /** Null = hereda el `remaining_percentage` del control. */
  remaining_percentage?: number | string | null;
  intervals: DirectiveControlItemInterval[];
  /** null = sin reloj: ya cumplida (única vez), sin cumplimiento vigente o sin plazo. */
  computed?: MaintenanceControlItemComputed | null;
  /** Fecha de fin cuando es de única vez y ya se cumplió. */
  complied_at?: string | null;
  current_compliance?: DirectiveCompliance | null;
  last_completed_compliance?: DirectiveCompliance | null;
};

export type DirectiveControl = Retirable & {
  id: number;
  aircraft_id: number | string;
  aircraft: AeronauticalAircraft;
  title: string;
  description?: string | null;
  has_reference_manual: boolean;
  reference_manual?: string | null;
  maintenance_catalog_manual_id?: number | string | null;
  catalog_manual?: CatalogManual | null;
  remaining_percentage: number | string;
  active_items_count?: number;
  items?: DirectiveControlItem[];
  registered_by?: string;
  updated_by?: string;
  created_at?: string;
  updated_at?: string;
};

export type MaintenanceControlItem = Retirable & {
  id?: number;
  maintenance_control_id?: number;
  /** Parte (motor/hélice...) a la que aplica; null = la aeronave. */
  aircraft_part_id?: number | null;
  counter_source?: PartCounterSource;
  aircraft_part?: MaintenanceAircraftPart | null;
  maintenance_provider_id?: number | string | null;
  maintenance_provider?: MaintenanceProvider;
  /** Entrada del catálogo; todo ítem la tiene (si se cargó a mano, nace sin manual). */
  maintenance_catalog_service_id?: number | null;
  item_type: "CERTIFICATE" | "SERVICE";
  description: string;
  /** Redacción para formatos (OT, INAC...); si falta se usa `description`. */
  declared_description?: string | null;
  /** Null = hereda el `remaining_percentage` del control. */
  remaining_percentage?: number | string | null;
  intervals: MaintenanceControlItemInterval[];
  /** null = sin cumplimiento vigente: no hay reloj que calcular. */
  computed?: MaintenanceControlItemComputed | null;
  current_compliance?: MaintenanceCompliance | null;
  last_completed_compliance?: MaintenanceCompliance | null;
  maintenance_control?: MaintenanceControl;
};

export type MaintenanceControl = Retirable & {
  id: number;
  aircraft_id: number | string;
  aircraft: AeronauticalAircraft;
  title: string;
  description?: string;
  has_reference_manual: boolean;
  reference_manual?: string | null;
  maintenance_catalog_manual_id?: number | string | null;
  catalog_manual?: CatalogManual | null;
  remaining_percentage: number | string;
  certificates_count?: number;
  services_count?: number;
  items?: MaintenanceControlItem[];
  registered_by?: string;
  updated_by?: string;
  created_at?: string;
  updated_at?: string;
};

export type CalendarEventDisplay = "event" | "marker";

/** Evento tal como lo devuelve GET /calendar-events, ya filtrado por visibilidad. */
export type CalendarEventDto = {
  id: string;
  source_key: string | null;
  calendar_event_type_id?: number | null;
  title: string;
  description?: string | null;
  start: string;
  end: string;
  all_day: boolean;
  notify_in_app?: boolean;
  notify_same_day?: boolean;
  notify_days_before?: number | null;
  url?: string | null;
  color?: string | null;
  display: CalendarEventDisplay;
  editable: boolean;
  draggable?: boolean;
};

export type CalendarEventType = {
  id: number;
  key?: string | null;
  label: string;
  color: string;
  icon?: string | null;
  is_system: boolean;
  registered_by?: string;
  updated_by?: string;
};

/** Cómo se comporta una fuente sin ninguna regla configurada. */
export type CalendarVisibilityDefault = "deny" | "allow" | "own";

export type CalendarEventSourceInfo = {
  key: string;
  label: string;
  /** Etiqueta genérica que pinta la celda del mes; la manda el provider, no el cliente. */
  short_label: string;
  visibility_default: CalendarVisibilityDefault;
};

export type CalendarVisibilityScopeType = "SOURCE" | "EVENT";
export type CalendarVisibilityGrantType =
  "DEPARTMENT" | "DEPARTMENT_TREE" | "USER" | "EXCLUDE_USER" | "ALL";

export type CalendarVisibilityRule = {
  id: number;
  scope_type: CalendarVisibilityScopeType;
  source_key?: string | null;
  calendar_event_id?: number | null;
  grant_type: CalendarVisibilityGrantType;
  department_id?: number | null;
  department?: Department;
  user_id?: number | null;
  registered_by?: string;
  created_at?: string;
};

/** Evento manual (tabla calendar_events) para el panel de administración. */
export type ManualCalendarEvent = {
  id: number;
  calendar_event_type_id?: number | null;
  calendar_event_type?: CalendarEventType;
  title: string;
  description?: string | null;
  start_at: string;
  end_at: string;
  all_day: boolean;
  notify_in_app?: boolean;
  notify_same_day?: boolean;
  notify_days_before?: number | null;
  registered_by?: string;
  updated_by?: string;
};

export type CalendarNotificationSetting = {
  source_key: string;
  label: string;
  notify_in_app: boolean;
  notify_same_day: boolean;
  notify_days_before: number | null;
  updated_by?: string | null;
  updated_at?: string | null;
};

export type WorkOrderTaskEvent = {
  id: number;
  start_date: string;
  end_date: string;
  start: string;
  end: string;
  title: string;
  description: string;
  priority: "LOW" | "MEDIUM" | "HIGH";
  calendarId: string;
};

export type FlightLeg = {
  id: number;
  flight_day_id?: number | null;
  aircraft_id?: number;
  flight_number: string | null;
  aircraft_operator: string | null;
  origin: string | null;
  destination: string | null;
  flight_date: string;
  flight_hours: number;
  flight_cycles: number;
};

export type FlightDay = {
  id: number;
  aircraft_id: number;
  flight_date: string;
  total_hours: number;
  total_cycles: number;
  is_manual_total: boolean;
  notes?: string | null;
  registered_by?: string | null;
  updated_by?: string | null;
  aircraft?: AeronauticalAircraft;
  flights: FlightLeg[];
};

export type FlightControl = {
  id: number;
  flight_number: string;
  aircraft_operator: string;
  origin: string;
  destination: string;
  flight_date: string;
  flight_hours: number;
  flight_cycles: number;
  aircraft: AeronauticalAircraft;
};

export type AssignedTechnician = {
  name: string;
  hours: number;
};

export type WorkOrderTask = {
  id: number;
  description_task: string;
  status: string;
  technician_responsable?: string;
  assigned_technicians?: AssignedTechnician[];
  total_man_hours?: number;
  inspector_responsable?: string;
  ata: string;
  task_number: string;
  origin_manual: string;
  old_technician?: string[];
  task_items: {
    article_serial: string;
    article_part_number: string;
    article_alt_part_number: string;
  }[];
  non_routine?: {
    id: number;
    ata: string;
    description: string;
    status: string;
    action?: string;
    needs_task: boolean;
    work_order_task: Omit<WorkOrderTask, "non_routine">;
    no_routine_task?: Omit<WorkOrderTask, "non_routine">[];
  };
  task_events?: WorkOrderTaskEvent[];
};

export interface WorkOrder extends Request {
  order_number: string;
  client: AeronauticalClient;
  aircraft: AeronauticalAircraft;
  status: string;
  date: string;
  description: string;
  elaborated_by: string;
  reviewed_by: string;
  approved_by: string;
  preliminary_inspection?: PrelimInspection;
  work_order_report_pages?: WorkOrderReport;
  work_order_tasks: WorkOrderTask[];
  document?: string;
}

export type WorkOrderReport = {
  id: number | string;
  reports: WorkOrderReportItem[];
};

export type WorkOrderReportItem = {
  ata_code: string;
  report: string;
  action_taken: string;
};

export type PrelimInspection = {
  id: number | string;
  work_order: WorkOrder;
  status: string;
  authorizing: string;
  observation: string;
  pre_inspection_items: PrelimInspectionItem[];
};

export type PrelimInspectionItem = {
  id: number | string;
  ata: string;
  description: string;
  location: string;
};

export interface DispatchRequest extends Request {
  part_number: string;
  destination_place: string;
  batch: {
    id: string;
    name: string;
    category: string;
    article_count: number;
    min_quantity: number;
    articles: {
      article_id: string;
      serial: string;
      part_number: string;
      quantity: string;
      unit: Convertion[];
    }[];
  };
  category: string;
}

export type Flight = {
  id: number;
  guide_code: string;
  client: AirlineClient;
  route: Route;
  aircraft: AirlineAircraft;
  date: string;
  details: string;
  fee: string;
  total_amount: string;
  type: "CARGA" | "PAX" | "CHART";
  payed_amount: string;
  debt_status: "PENDIENTE" | "PAGADO";
  bank_account: BankAccount;
};

export type AdministrationFlight = {
  id: string;
  guide_code: string;
  fee: string;
  total_amount: string;
  payed_amount: string;
  type: string;
  debt_status: string;
  registered_by: string;
  updated_by: string;
  date: string;
  details: string;
  client: AirlineClient;
  flight: Flight;
};

export type FlightPayment = {
  id: number;
  bank_account: BankAccount;
  flight: Flight;
  client: AirlineClient;
  pay_method: "EFECTIVO" | "TRANSFERENCIA";
  pay_amount: string;
  payment_date: Date;
  pay_description: string;
};

export type JobTitle = {
  id: number;
  name: string;
  description: string | null;
  /** Empleados con este cargo (lo trae el listado). */
  employees_count?: number;
};

export type SmsTrainingGroup = {
  id: number;
  name: string;
  description?: string | null;
  sms_training_module_pattern_id: number;
  pattern?: SmsTrainingModulePattern | null;
  job_titles: JobTitle[];
  active_employees_count: number;
  initial_total_hours?: number;
  recurrent_total_hours?: number;
  registered_by?: string;
  updated_by?: string | null;
};

export type SmsTrainingModule = {
  id: number;
  number: number;
  name: string;
  description?: string | null;
  is_active: boolean;
  registered_by?: string;
  updated_by?: string | null;
};

export type SmsTrainingPatternModule = SmsTrainingModule & {
  pivot: {
    initial_hours: string | number;
    sort_order: number;
  };
};

export type SmsTrainingModulePattern = {
  id: number;
  name: string;
  description?: string | null;
  is_active: boolean;
  modules: SmsTrainingPatternModule[];
  initial_total_hours: number;
  recurrent_total_hours: number;
  registered_by?: string;
  updated_by?: string | null;
};

export type SmsTrainingGroupEmployee = {
  dni: string;
  dni_type?: string | null;
  first_name: string;
  last_name: string;
  job_title?: {
    id?: number;
    name: string;
  } | null;
};

export type Location = {
  id: number;
  /** Opcional: distingue dos sedes de una misma ciudad. Sin él, se usa `address`. */
  name?: string | null;
  address: string;
  isMainBase: boolean;
  cod_iata: string;
  companies: Company[];
};

export type Manufacturer = {
  id: number;
  name: string;
  type:
    "AIRCRAFT" | "ENGINE" | "APU" | "PROPELLER" | "GENERAL" | "PART" | "TOOL"; // AIRCRAFT para aeronaves, los demás para partes
  description: string;
};

export type Vendor = {
  id: string | number;
  name: string;
  phone: string;
  type: "VENDOR" | "BENEFICIARY";
  address: string;
  email: string;
};

/**
 * Comercio / lugar de compra de artículos generales: tienda física (centro
 * comercial, librería, ferretería, supermercado) o sitio en línea (p. ej.
 * Mercado Libre). Es el equivalente al Vendor para el mundo general.
 */
export type Retailer = {
  id: string | number;
  name: string;
  address?: string | null;
  phone?: string | null;
};

export type ThirdParty = {
  id: string;
  name: string;
  type: string;
};

export type Workshop = {
  id: number;
  name: string;
  rif?: string | null;
  address?: string | null;
  phone?: string | null;
  contact_name?: string | null;
  status: "ACTIVE" | "INACTIVE";
};

export type Permission = {
  id: number;
  name: string;
  label: string;
  modules: {
    id: number;
    name: string;
    description: string;
    registered_by: string;
    company_id: string;
    pivot: {
      permission_id: string;
      module_id: string;
    };
    company: {
      id: number;
      name: string;
      description: string;
    };
  }[];
};

export type Renting = {
  id: number;
  description: string;
  status: "EN PROCESO" | "CULMINADO" | "RETRASADO";
  type: "AERONAVE" | "ARTICULO";
  price: number;
  payed_amount: number;
  start_date: Date;
  end_date: Date;
  deadline: Date;
  article: AdministrationArticle;
  aircraft: AirlineAircraft;
  client: AirlineClient;
  debt_status: "PENDIENTE" | "PAGADO";
  bank_account: BankAccount;
  //reference_pic: string,
};

export type Request = {
  id: number;
  request_number: string;
  justification: string;
  submission_date: string;
  work_order?: WorkOrder;
  requisition_order?: string;
  article?: Article;
  requested_by: string;
  created_by: string;
};

export type AdministrationRequisition = {
  id: number;
  order_number: string;
  status: string;
  created_by: User;
  requested_by: string;
  batch: {
    batch_articles: {
      description: string;
      quantity: number;
    };
  }[];
  received_by: string;
  justification: string;
  submission_date: Date;
  aircraft?: AirlineAircraft;
};

export type Role = {
  id: number;
  name: string;
  label: string;
  company_id: string | null;
  company: {
    id: number;
    name: string;
    description: string;
  } | null;
};

export type Route = {
  id: number;
  from: string;
  to: string;
  layover: string[];
};

export type Sell = {
  id: number;
  client: AirlineClient;
  concept: string;
  total_price: number;
  payed_amount: number;
  date: Date;
  reference_pic: string;
};

export interface ToolArticle extends Article {
  is_special: boolean;
}

export type ToolBox = {
  id: number;
  name: string;
  created_by: string;
  delivered_by: string;
  employee: Employee | null;
  tool: {
    serial: string;
    article: ToolArticle;
    /** Quién la tiene si está fuera de la caja. */
    holder?: import("@/types/general-article-individual").ToolHolder | null;
  }[];
  /** Piezas de ferretería con identidad propia que guarda la caja. */
  individuals?: import("@/types/general-article-individual").ToolBoxIndividual[];
};

export type Unit = {
  id: number;
  value: string;
  label: string;
  /** Habilita la unidad para declarar medidas en artículos dimensionados. */
  is_dimensional?: boolean;
  /** Se despacha por fracciones (1/2, 1/4… de galón): atajos y escritura «1/2» en las salidas. */
  allows_fractions?: boolean;
  updated_by: string;
  registered_by: string;
  created_at: Date;
  updated_at: Date;
};

export type CompanyModule = {
  id: number;
  label: string;
};

export type User = {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  isActive: boolean;
  /**
   * Única fuente de verdad del rol SUPERUSER: la calcula el backend
   * (User::isAdmin) y viaja en el payload del usuario autenticado. No derivar
   * SUPERUSER recorriendo `roles` — es un rol GLOBAL (company_id null) y esa
   * segunda fórmula puede separarse de la del backend. Ver useIsSuperuser().
   */
  is_superuser?: boolean;
  roles?: {
    id: number;
    name: string;
    label: string;
    company_id: string | null;
    permissions: Permission[];
  }[];
  permissions: Permission[];
  companies: Company[];
  employee: Employee[];
  modules_by_company?: {
    company_id: number;
    modules: CompanyModule[];
  }[];
};

export type EmployeePersonalReference = {
  id?: number;
  first_name: string;
  last_name: string;
  full_name?: string;
  relationship?: string | null;
  phone: string;
  years_known?: number | null;
  address?: string | null;
  parish?: string | null;
  municipality?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  full_address?: string | null;
};

export type Employee = {
  id: number;
  first_name: string;
  middle_name?: string | null;
  last_name: string;
  second_last_name?: string | null;
  dni: string;
  dni_type: string;
  blood_type: string;
  gender: "MALE" | "FEMALE";
  marital_status?: string | null;
  rif_type?: string | null;
  rif?: string | null;
  education_level?: string | null;
  birth_date?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  country?: string | null;
  state?: string | null;
  city?: string | null;
  municipality?: string | null;
  parish?: string | null;
  personal_references?: EmployeePersonalReference[];
  location: Location;
  location_id?: number;
  job_title: JobTitle;
  job_title_id?: number;
  department: Department;
  department_id?: number;
  user?: User;
  user_id?: number | null;
  /** Inicio y fin del periodo laboral más reciente (aplanados por el backend). */
  start_date?: string | null;
  end_date?: string | null;
  isActive: boolean;
  /** Periodo laboral más reciente: el vigente o, si ya egresó, el último. */
  period?: EmploymentPeriod;
  /** Asignación más reciente: la vigente o, si ya egresó, la última. */
  assignment?: EmployeeAssignment;
  photo_url?: string | null;
  photo_url_lg?: string | null;
  company?: string;
};

export type EmploymentStartType = "HIRE" | "REHIRE";

export type EmploymentEndType =
  | "RESIGNATION"
  | "DISMISSAL"
  | "CONTRACT_END"
  | "MUTUAL_AGREEMENT"
  | "RETIREMENT"
  | "DISABILITY"
  | "DEATH"
  | "JOB_ABANDONMENT"
  | "OTHER";

export type AssignmentChangeType =
  | "INITIAL"
  | "PROMOTION"
  | "DEMOTION"
  | "LATERAL_MOVE"
  | "RESTRUCTURING"
  | "OPERATIONAL_NEED"
  | "EMPLOYEE_REQUEST"
  | "OTHER";

/** Un tramo en que la persona estuvo contratada. `ended_at` nulo = vigente. */
export type EmploymentPeriod = {
  id: number;
  employee_id: number;
  started_at: string;
  ended_at: string | null;
  start_type: EmploymentStartType;
  end_type: EmploymentEndType | null;
  end_reason: string | null;
  registered_by: string;
  closed_by: string | null;
};

/** Cargo, departamento y sede de un empleado durante un tramo de tiempo. */
export type EmployeeAssignment = {
  id: number;
  employment_period_id: number;
  employee_id: number;
  job_title_id: number;
  department_id: number;
  location_id: number;
  started_at: string;
  ended_at: string | null;
  change_type: AssignmentChangeType;
  reason: string | null;
  registered_by: string;
  closed_by: string | null;
  job_title?: Pick<JobTitle, "id" | "name"> | null;
  department?: Pick<Department, "id" | "name" | "acronym"> | null;
  location?: Location | null;
};

export type EmployeeHistoryPeriod = EmploymentPeriod & {
  assignments: EmployeeAssignment[];
};

export type AdministrationVendor = {
  id: string | number;
  name: string;
  email: string;
  phone: string;
  address: string;
  type: "VENDOR" | "BENEFICIARY";
  created_at: Date;
  updated_at: Date;
};

export type Warehouse = {
  id: string;
  name: string;
  location: {
    id?: number;
    address: string;
    name?: string | null;
    cod_iata?: string | null;
  };
  company: string;
  /** `AERONAUTICAL` o `GENERAL`; vacío en las compañías cuya tabla no lo guarda. */
  type: string | null;
  /** Registros que cuelgan del almacén (lo trae el listado de ajustes). */
  records_count?: number;
};

export interface WorkOrder extends Request {
  order_number: string;
  service: string;
  aircraft: AeronauticalAircraft;
  description: string;
  employee: Employee;
}

export type ActivityReport = {
  id: number;
  date: string;
  user: User;
  activities: Activity[];
  observation?: string;
};

export type Activity = {
  id: number;
  start_hour: string;
  final_hour: string;
  description: string;
  result?: string;
};

export type Certificate = {
  id: number;
  name: string;
};

export type Pilot = {
  id: number;
  employee_dni: string;
  employee: Employee;
  license_number: string;
  rank?: string;
};

export type InformationSource = {
  id: string;
  name: string;
  type: "PROACTIVO" | "REACTIVO" | "PREDICTIVO";
};

export type ObligatoryReport = {
  id: number;
  report_number: string;
  incident_location: string;
  description: string;
  report_date: Date;
  incident_date: Date;
  incident_time: string;
  flight_time: string;
  pilot: Pilot;
  copilot: Pilot;
  aircraft: AirlineAircraft;
  flight_number: string;
  flight_origin: string;
  flight_destiny: string;
  flight_alt_destiny: string;
  incidents: string;
  other_incidents: string;
  status: string;
  danger_identification: DangerIdentification;
  email?: string | null;
  phone_number?: string | null;
  image?: string;
  document?: string;
  imageUrl?: string;
  documentUrl?: string;
  close_date?: string;
  library_document_id?: number | null;
};

export type VoluntaryReport = {
  id: number;
  report_number?: string;
  report_date: Date;
  identification_date: Date;
  danger_location: string;
  danger_area: string;
  description: string;
  airport_location: string;
  possible_consequences: string;
  danger_identification_id: number;
  danger_identification: DangerIdentification; //TENER EN CUENTA QUE CREO QUE HAY  QUE AGREGARLO AL ROS, O ELIMIANR ESTE QUE NO CREO PERO BUENO GGs
  status: string;
  reporter_name?: string;
  reporter_last_name?: string;
  reporter_phone?: string;
  reporter_email?: string;
  image?: File | string;
  document?: File | string;
  imageUrl?: string;
  documentUrl?: string;
  close_date?: string;
  library_document_id?: number | null;
};

export type DangerIdentification = {
  id: number;
  danger: string;
  current_defenses: string;
  danger_area: string;
  danger_type: string;
  description: string;
  possible_consequences: string;
  consequence_to_evaluate: string;
  root_cause_analysis: string;
  information_source: InformationSource;
  risk_management_start_date: Date;
  analysis: Analysis;
  voluntary_report: VoluntaryReport;
  obligatory_report: ObligatoryReport;
};

export type FollowUpControl = {
  id: number;
  date: Date;
  description: string;
  mitigation_measure_id: number;
  implementation_responsible?: string;
  follow_up_responsible?: string;
  image?: string;
  images?: string[];
  document?: string;
};

export type MitigationMeasure = {
  id: number;
  description: string;
  implementation_supervisor: string;
  implementation_responsible: string;
  estimated_date: Date;
  execution_date?: Date | null;
  mitigation_plan_id: number;
  follow_up_controls: FollowUpControl[];
};

export type MitigationPlan = {
  id: number;
  description: string;
  responsible: string[];
  start_date: Date;
  measures: MitigationMeasure[];
  analysis: Analysis;
};

export type Analysis = {
  id: number;
  probability: string;
  severity: string;
  result: string;
};

export type MitigationTable = {
  id: number;
  danger: string;
  current_defenses: string;
  risk_management_start_date: Date;
  danger_location: string;
  danger_area: string;
  description: string;
  possible_consequences: string;
  consequence_to_evaluate: string;
  danger_type: string;
  root_cause_analysis: string;
  information_source_id: number;
  information_source: InformationSource;
  analysis: Analysis;
  mitigation_plan: MitigationPlan | null;
  obligatory_report: ObligatoryReport;
  voluntary_report: VoluntaryReport;
  close_date?: string;
};

export type ReportsByArea = {
  name: string;
  reports_number: string;
};

export type DangerIdentificationsByType = {
  name: string;
  identifications_number: string;
};

export type GeneralStats = {
  total: number;
  open: number;
  closed: number;
  open_percentage?: number;
  closed_percentage?: number;
};

export type pieChartData = {
  name: string;
  value: number;
};

export type Areas = {
  id: number;
  name: string;
};

export type StatsByMonth = {
  average_per_month: number;
  months: number;
  result: number;
  percentage_change: number;
  from: string;
  to: string;
};

export type DangerIdentificationWithAll = {
  id: number;
  description: string;
  measures: MitigationMeasure[];
  analysis: Analysis;
};

export type ActivityCategory = {
  id: string;
  name: string;
};

export type SMSActivity = {
  id: number;
  title: string;
  activity_name: string;
  activity_number: string;
  start_date: Date;
  end_date: Date;
  start_time: string;
  end_time: string;
  place: string;
  topics: string;
  objetive: string;
  description: string;
  authorized_by: Employee;
  planned_by: Employee;
  executed_by: string;
  image?: File | string;
  document?: File | string;
  imageUrl?: string;
  documentUrl?: string;
  status: string;
  categories: ActivityCategory[];
  drill_type?: "PARCIAL" | "MESA" | null;
  drill_evaluation?: {
    id: number;
    sms_activity_id: number;
    type: "PARCIAL" | "MESA";
    number: string;
  } | null;
  is_pre?: boolean;
  library_folder_paths?: string[];
  library_document_id?: number | null;
};

export type SMSActivityAttendance = {
  sms_activity_id: number;
  employee_id?: number;
  employee_dni?: string;
  authorized_employee_id?: number;
  attended: boolean;
};

export type Course = {
  id: string;
  name: string;
  department: Department;
  description: string;
  duration: string;
  time: string;
  hours?: number;
  start_date: Date;
  end_date: Date;
  start_time: string;
  end_time: string;
  course_type: string;
  instructor?: string;
  status: string;
  /** Ruta del PDF dentro de la biblioteca. */
  document?: string | null;
  library_document_id?: number | null;
  /** Carpetas de la biblioteca donde vive el documento. */
  library_folder_paths?: string[];
};

export type CourseAttendance = {
  course: Course;
  employee_dni: string;
  employee: Employee;
};

export type CourseUploadedCertificate = {
  id: number;
  employee_dni: string;
  course_id: number;
  completion_date: string;
  document: string;
  employee?: {
    dni: string;
    first_name: string;
    last_name: string;
  } | null;
};

export type SMSTrainingHistoryEntry = {
  id: number;
  employee_dni: string;
  /** VENCIDO | RENOVADO | INICIAL_TOMADO */
  event_type: string;
  base_course_id?: number | null;
  course_id?: number | null;
  last_enrollment_id?: number | null;
  expiration: Date | null;
  created_at?: string;
  course?: Course | null;
  base_course?: Course | null;
  last_enrollment?: CourseAttendance | null;
};

export type SMSTraining = {
  employee: Employee;
  base_course_id?: number | null;
  /** Curso inicial (base). Null cuando venció el recurrente y hay que repetirlo. */
  course: Course | null;
  last_enrollment: CourseAttendance | null;
  /** Null cuando no hay vigencia (PENDIENTE). */
  expiration: Date | null;
  status: string;
  is_initial: boolean | null;
  /** Últimas transiciones (línea de tiempo). */
  history?: SMSTrainingHistoryEntry[];
};

export type CourseStats = {
  pending_courses: number;
  completed_courses: number;
  total_courses: number;
};

export type Answer = {
  id: string;
  question: Question;
  option: Option;
  survey: Survey;
  text: string;
};

export type Option = {
  id: string;
  text: string;
  is_correct: boolean | null; //NULL MEANS IS NOT SURVEY OPTION OF TYPE QUIZ
};

export type Question = {
  id: string;
  text: string;
  type: "SINGLE" | "MULTIPLE" | "OPEN";
  is_required: boolean;
  options?: Option[];
};

export type Survey = {
  id: string;
  title: string;
  survey_number: string;
  type: "QUIZ" | "SURVEY";
  is_active: boolean;
  description: string;
  registered_by: string;
  updated_by: string;
  location: string;
  setting?: string;
  answers_count: number;
  questions: Question[];
};

export type SafetyBulletin = {
  id: string;
  date: Date;
  title: string;
  description: string;
  image?: string;
  document?: string;
};

export type MeetingMinutes = {
  id: number;
  minute_number: string;
  date: Date;
  place: string;
  location_id: number;
  objective?: string;
  topics?: string | string[];
  photo?: string;
  document?: string;
  chaired_by: Employee;
  filled_out_by: Employee;
  reviewed_by?: Employee;
  approved_by?: Employee;
  agreements?: MeetingAgreement[];
  attendees?: Attendace[];
  is_comite?: boolean;
  library_folder_paths?: string[];
  library_document_id?: number | null;
};

export type AuthorizedEmployeeRef = {
  id: number;
  dni_employee: string;
  from_company_db: string;
  full_name?: string;
};

export type MeetingAgreement = {
  id?: number;
  meeting_id?: number;
  description: string;
  responsible_employee_id?: number;
  responsible_authorized_employee_id?: number;
  responsible_name?: string;
  responsible_job_title?: string;
  responsible_employee?: Employee;
  responsible_authorized_employee?: AuthorizedEmployeeRef;
};

export type Attendace = {
  id?: number;
  attendable_type?: string;
  attendable_id?: number;
  attendee_name?: string;
  job_title?: string;
  employee_id?: number;
  authorized_employee_id?: number;
  authorized_employee?: AuthorizedEmployeeRef;
  employee?: Employee;
  has_attended: boolean;
};

export type FlightHistory = {
  id: number;
  flight_number: string;
  aircraft_part_id: string | number;
  aircraft_part?: MaintenanceAircraftPart;
  flight?: FlightControl;
  time_since_new: number | string;
  time_since_overhaul: number | string;
  cycles_since_new: number | string;
  cycles_since_overhaul: number | string;
  flight_cycles: number | string;
  flight_hours: number | string;
  created_at: string;
  updated_at: string;
};
export interface WarehouseDashboard {
  storedCount: number;
  dispatchCount: number;
  dispatchAircraftCount: number;
  dispatchWorkOrderCount: number;
  dispatchByCategory: {
    component: number;
    part: number;
    consumable: number;
    tool: number;
    general: number;
  };
  tool_need_calibration_count: number;
  returnToolsCount: number;
  restockCount: number;
  /** Intakes de artículos generales confirmados esta semana. */
  generalArticleIntakeCount: number;
  /** Artículos por lote con reception_date dentro de la semana. */
  batchReceptionCount: number;
  /** Suma de ambos: el sistema no tiene un concepto único de "entrada". */
  incomingCount: number;
  generalArticlesAvailablePercentage: number;
  generalArticlesRestockCount: number;
  tools_need_calibration: {
    tool_id: number;
    batch_name: string;
    article_id: number;
    part_number: string;
    next_calibration: string;
    status: string;
  }[];
  toolsToReturn: any[];
  articlesOutOfStock: {
    id: number | string;
    description: string;
    part_number: string;
    serial: string | null;
    category: string;
    condition: string;
    zone: string;
  }[];
  expired_tools_count: number;
  expired_tools: {
    tool_id: number;
    article_id: number;
    batch_name: string;
    part_number: string;
    next_calibration: string;
    status: string;
  }[];
  userStats: {
    id: number;
    username: string;
    name: string;
    job_title: string;
    dispatch_count: number;
    incoming_count: number;
    last_used_at: string | null;
  }[];
}

// Una entrada del historial de precios de un GeneralArticle: viene de una
// compra confirmada (source: PURCHASE, con quantity y purchase_order_number)
// o de una edición manual desde Gestión de Costos (source: MANUAL).
export type GeneralArticleCostHistoryEntry = {
  source: "PURCHASE" | "MANUAL" | "SEED";
  cost: number | null;
  quantity: number | null;
  // Unidad en la que está expresado este costo. En compras viene del intake;
  // en ajustes manuales, de la unidad anclada del cambio de costo.
  unit_id?: number | null;
  unit_label?: string | null;
  date: string | null;
  by: string | null;
  /** Solo en compras: quien registró la entrega desde compras. Nombre completo. */
  registered_by?: string | null;
  /** Solo en compras: quien confirmó el ingreso al almacén. Nombre completo. */
  confirmed_by?: string | null;
  purchase_order_number?: string | null;
  requisition_order_number?: string | null;
};

/**
 * Compra ya en curso para un artículo: existe entre la aprobación de la
 * solicitud y la confirmación del intake, intervalo en el que el inventario
 * sigue bajo pero la reposición ya está pedida. La alerta lo muestra en vez
 * de ocultarse, que es lo que permitía volver a comprar lo mismo.
 */
export type InTransitDetail = {
  requisition_number: string | null;
  requisition_status: string;
  purchase_order_number?: string | null;
  intake_status?: string | null;
  quantity: number | string | null;
  unit_label?: string | null;
  approved_at?: string | null;
  /** Días desde la aprobación; null mientras la solicitud sigue abierta. */
  days_waiting?: number | null;
  stage:
    | "REQUISITION_OPEN"
    | "APPROVED_WITHOUT_PURCHASE_ORDER"
    | "PURCHASE_ORDER_PLACED"
    | "INTAKE_PENDING"
    | "INTAKE_REJECTED";
};

/** Lo que los listados mandan de la unidad base de un artículo general. */
export type GeneralArticleUnit = Pick<Unit, "id" | "label" | "value">;

export type GeneralArticle = {
  id: number;
  description: string;
  variant_type?: string | null;
  quantity: number;
  minimum_quantity?: number | null;
  /** Nivel al que repone la requisición automática, no un tope de existencia. */
  maximum_quantity?: number | null;
  brand_model?: string | null;
  /**
   * Solo lo traen alertas y supervisión; los listados de inventario y el
   * catálogo mandan `warehouse_id`.
   */
  warehouse?: Warehouse;
  warehouse_id?: number;
  primary_unit_id?: number | null;
  tags?: { id: number; name: string; color: string }[];
  general_primary_unit: GeneralArticleUnit;
  /** Solo lo traen los listados de compras y supervisión. */
  cost?: number | null;
  image?: string | null;
  cost_history?: GeneralArticleCostHistoryEntry[];
  /** Solo lo carga el endpoint de low-stock. */
  in_transit?: InTransitDetail[];
  /** Existencia sin los artículos individuales: lo que cuenta para el stock mínimo. Solo en low-stock. */
  alert_quantity?: number;
  /**
   * Presente solo si el artículo se mide por dimensiones: su stock vive
   * repartido en piezas individuales y `quantity` es su equivalente en piezas.
   */
  dimension?: ArticleDimension | null;
  /** Artículos individuales vigentes y los que siguen en el almacén. */
  individuals?: { total: number; stocked: number };
  /** Solo el catálogo de formularios: los individuales disponibles para sacar. */
  stocked_individuals?: {
    id: number;
    identifier: string;
    status: string;
    tool_box?: { id: number; name: string } | null;
  }[];
};

/**
 * Resumen dimensional que acompaña a un artículo en los listados.
 *
 * No es exclusivo del artículo general: el perfil es polimórfico y lo comparten
 * los consumibles y cualquier modelo con stock que se dimensione.
 */
export type ArticleDimension = {
  /** 2 = se corta por área (lámina, tela); 1 = a lo largo (cable, rollo). */
  axes: number;
  piece_length: number;
  piece_width: number | null;
  piece_magnitude: number;
  measure_unit_id: number;
  measure_unit_label: string | null;
  /** "METRO²" o "METRO", según los ejes. */
  magnitude_label: string;
  available_pieces: number;
  total_pieces: number;
  total_remaining: number;
  /** Piezas sin empezar: las únicas que rinden un corte del tamaño completo. */
  whole_pieces: number;
  pieces: {
    id: number;
    code: string;
    remaining: number;
    initial: number;
  }[];
};

export interface SMSCertificate {
  id: number;
  employee_id: number;
  course_id: number;
  completion_date: string;
  document: string;
  course?: {
    id: number;
    name: string;
  };
}

/** Estado de una carga masiva de certificados (job en cola). */
export type SMSCertificateImportStatus =
  "queued" | "running" | "completed" | "failed";

export interface SMSCertificateImportResult {
  /** Nombre original del PDF. */
  file: string;
  /** DNI leído del nombre del archivo. */
  dni: string | null;
  /** Empleado al que se asignó, si se encontró. */
  employee: string | null;
  status: "imported" | "failed";
  /** Motivo del fallo, solo cuando `status` es `failed`. */
  message: string | null;
}

export interface SMSCertificateImport {
  id: string;
  status: SMSCertificateImportStatus;
  course_id: number;
  course_name: string;
  completion_date: string;
  total: number;
  processed: number;
  imported: number;
  failed: number;
  percentage: number;
  results: SMSCertificateImportResult[];
  error: string | null;
  created_at: string;
  updated_at: string;
  started_at: string | null;
  finished_at: string | null;
}

export type CourseExamImportStatus =
  "queued" | "running" | "completed" | "failed";

export interface CourseExamImportResult {
  /** Nombre original del archivo. */
  file: string;
  /** DNI leído del nombre del archivo. */
  dni: string | null;
  /** Empleado al que se asignó, si se encontró. */
  employee: string | null;
  status: "imported" | "failed";
  /** Motivo del fallo, solo cuando `status` es `failed`. */
  message: string | null;
}

export interface CourseExamImport {
  id: string;
  status: CourseExamImportStatus;
  course_exam_id: number;
  exam_name: string;
  course_name: string;
  total: number;
  processed: number;
  imported: number;
  failed: number;
  percentage: number;
  results: CourseExamImportResult[];
  error: string | null;
  created_at: string;
  updated_at: string;
  started_at: string | null;
  finished_at: string | null;
}
export interface ShippingAgency {
  id: number;
  name: string;
  code: string;
  description?: string | null;
  type: "NATIONAL" | "INTERNATIONAL";
  phone?: string | null;
  email?: string | null;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
}

export type CargoShipmentItem = {
  id: number;
  cargo_shipment_id: number;
  product_description: string;
  units: number;
  weight: number;
  // Campos de disponibilidad (calculados en backend)
  units_available?: number;
  weight_available?: number;
  units_dispatched?: number;
  weight_dispatched?: number;
};

export type CargoShipment = {
  id: number;
  guide_number: string;
  registration_date: string;
  carrier: Carrier | null;
  issuer: string;
  issuer_user?: User;
  pilot_id: number;
  copilot_id: number | null;
  pilot?: Pilot;
  copilot?: Pilot;
  external_pilot_id: number | null;
  external_copilot_id: number | null;
  externalPilot?: ExternalPilot;
  externalCopilot?: ExternalPilot;
  client: AirlineClient;
  aircraft: AirlineAircraft;
  external_aircraft?: string | null;
  month: number;
  year: number;
  total_units: number;
  total_weight: number;
  items: CargoShipmentItem[];
  registered_by: string;
  updated_by: string;
  manifest_status: "PENDING" | "PARTIAL" | "MANIFESTED" | "MODIFIED";
  weight_dispatched: number;
  units_dispatched: number;
};

export type AircraftCargoStats = {
  id: number;
  acronym: string;
  model: string;
  serial: string;
  cargo_count: number;
  is_external?: boolean;
};

export type AircraftCargoResponse = {
  registered: AircraftCargoStats[];
  external: AircraftCargoStats[];
};

export type Carrier = {
  id: number;
  name: string;
  last_name: string;
  dni: string;
  phone?: string;
};

export type CargoManifest = {
  id: number;
  manifest_number: string;
  aircraft_id: number | null;
  aircraft?: AirlineAircraft | null;
  month: number;
  year: number;
  total_weight: number;
  total_units: number;
  created_by: string;
  created_at?: string;
  updated_at?: string;
  updated_by?: string | null;
  items: CargoManifestItem[];
};

export type AvailableCargoManifestSummary = {
  id: number;
  updated_at?: string | null;
  manifest_number: string;
  total_weight: number;
  aircraft_label?: string | null;
  aircraft_model?: string | null;
  aircraft_id?: number | string | null;
  external_aircraft?: string | null;
  captain_id?: number | string | null;
  external_captain_id?: number | string | null;
  first_officer_id?: number | string | null;
  external_first_officer_id?: number | string | null;
  captain_label?: string;
  first_officer_label?: string;
  crew_conflict?: boolean;
  items_count?: number;
  client_breakdown?: Record<string, number>;
};

export type CargoManifestItem = {
  id: number;
  manifest_id: number;
  cargo_shipment_id: number;
  cargo_shipment_item_id: number;
  weight_in_manifest: number;
  units_in_manifest: number;
  shipment?: CargoShipment;
  shipmentItem?: CargoShipmentItem;
};

export type CargoCharge = {
  id: number;
  manifest_id: number;
  cargo_shipment_id: number;
  billing_date: string;
  guide_number: string;
  aircraft_model: string | null;
  aircraft_registration: string | null;
  weight: number;
  route: string | null;
  concept: string | null;
  charge_type: string;
  tariff: number | null;
  total_amount: number;
  amount_paid: number;
  pending_amount: number;
  updated_by: string | null;
  // Conciliación: el saldo guardado contra la caja (suma de abonos).
  // Vienen en null cuando la consulta no trajo la caja (por ejemplo, en la
  // respuesta del guardado en lote).
  abonos_total: number | null;
  diferencia: number | null;
  estado: "reconciled" | "saldo_sin_abono" | "abono_sin_saldo" | null;
  reconciled_at: string | null;
  reconciled_by: string | null;
  reconciliation_note: string | null;
};

export type CargoBillingClientSummary = {
  id: number;
  name: string;
  dni: string;
  total_services: number;
  total_pending: number;
};

export type CargoChargesResponse = {
  client: AirlineClient;
  charges: CargoCharge[];
  summary: {
    total_services: number;
    total_pending: number;
    unreconciled_count: number;
    unreconciled_amount: number;
  };
};

export type CargoChargePayment = {
  id: number;
  cargo_charge_id: number;
  amount: number;
  concept: string | null;
  payment_method_id: number | null;
  registered_by: string;
  created_at: string;
  charge?: { id: number; guide_number: string };
  payment_method?: { id: number; name: string } | null;
};

export type FuelVehicleStatus = "active" | "inactive";

export type FuelVehicleType =
  "car" | "truck" | "motorcycle" | "crane" | "mule" | "other";

export type FuelType = "GASOLINE" | "DIESEL";

// Saldos discriminados por tipo de combustible (breaking change del backend:
// antes eran numeros planos).
export type FuelBalanceByFuelType = {
  GASOLINE: number;
  DIESEL: number;
};

export type FuelMovementStatus = "active" | "annulled";

export type FuelMovementType =
  | "warehouse_initial_balance"
  | "vehicle_initial_balance"
  | "external_refuel"
  | "warehouse_unload"
  | "warehouse_dispatch_vehicle"
  | "warehouse_dispatch_third_party"
  | "vehicle_daily_consumption"
  | "vehicle_trip"
  | "annulment";

export type FuelVehicle = {
  id: number;
  plate: string | null;
  brand?: string | null;
  model?: string | null;
  color?: string | null;
  type: FuelVehicleType;
  type_other?: string | null;
  fuel_type: FuelType;
  responsible?: string | null;
  tank_capacity_liters: number;
  current_balance_liters: number;
  km_per_liter?: number | null;
  initial_km?: number | null;
  status: FuelVehicleStatus;
  created_at?: string;
  updated_at?: string;
};

export type FuelSummary = {
  warehouse_balance_liters: FuelBalanceByFuelType;
  vehicle_balance_liters: FuelBalanceByFuelType;
  vehicle_balance_liters_all: FuelBalanceByFuelType;
  active_vehicle_count: number;
  movement_count_for_period?: number;
  has_active_warehouse_initial_balance?: {
    GASOLINE: boolean;
    DIESEL: boolean;
  };
};

export type FuelMovement = {
  id: number;
  type: FuelMovementType;
  operational_date: string;
  created_at?: string;
  created_by?: User | string | null;
  liters: number;
  fuel_type: FuelType;
  vehicle?: FuelVehicle | null;
  vehicle_id?: number | null;
  third_party?: ThirdParty | null;
  third_party_id?: string | number | null;
  dispatch_purpose?: string | null;
  odometer_km?: number | null;
  status: FuelMovementStatus;
  observation?: string | null;
  annulled_by_movement_id?: number | null;
  original_movement_id?: number | null;
};

export type FuelFifoRow = {
  entry_movement_id: number;
  entry_type: FuelMovementType;
  entry_operational_date: string;
  source_vehicle?: FuelVehicle | null;
  liters_taken: number;
  remaining_liters_after_dispatch?: number;
};

export type FuelFifoRowsPage = {
  current_page: number;
  data: FuelFifoRow[];
  first_page_url: string | null;
  last_page: number;
  last_page_url: string | null;
  links: { url: string | null; label: string; active: boolean }[];
  next_page_url: string | null;
  path: string;
  per_page: number;
  prev_page_url: string | null;
  to: number | null;
  total: number;
};

export type FuelTraceabilityDetail = {
  dispatch_movement_id: number;
  total_liters: number;
  destination_type: "vehicle" | "third_party";
  destination_label: string;
  fifo_rows: FuelFifoRowsPage;
};

export type CreateFuelVehiclePayload = {
  plate?: string | null;
  brand?: string | null;
  model?: string | null;
  color?: string | null;
  type: FuelVehicleType;
  type_other?: string | null;
  fuel_type: FuelType;
  responsible?: string | null;
  tank_capacity_liters: number;
  initial_balance_liters: number;
  km_per_liter?: number | null;
  initial_km?: number | null;
};

// Actualizacion de vehiculo: mismos campos de configuracion que la creacion,
// sin el saldo inicial (current_balance_liters no es editable directamente).
export type UpdateFuelVehiclePayload = {
  plate?: string | null;
  brand?: string | null;
  model?: string | null;
  color?: string | null;
  type: FuelVehicleType;
  type_other?: string | null;
  fuel_type: FuelType;
  responsible?: string | null;
  tank_capacity_liters: number;
  km_per_liter?: number | null;
  initial_km?: number | null;
};

export type CreateFuelMovementPayload = {
  type: FuelMovementType;
  operational_date: string;
  liters: number;
  // Se envia (y el backend lo exige) para WAREHOUSE_INITIAL_BALANCE,
  // WAREHOUSE_DISPATCH_THIRD_PARTY y EXTERNAL_REFUEL; en el resto se deriva
  // del vehiculo. En EXTERNAL_REFUEL con GASOIL, vehicle_id va en null.
  fuel_type?: FuelType | null;
  vehicle_id?: number | null;
  third_party_id?: string | number | null;
  dispatch_purpose?: string | null;
  odometer_km?: number | null;
  observation?: string | null;
};

export type AnnulFuelMovementPayload = {
  reason?: string | null;
};

export type ExternalPilot = {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  license_number: string;
  rank?: string;
};

export type ErrorReportStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";
export type ErrorReportSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type ErrorReportImage = {
  id: number;
  image_url: string;
};

export type ErrorReportContextData = {
  title?: string;
  message?: string;
  hint?: string;
  kind?: string;
  request?: string;
  user_agent?: string;
  viewport?: string;
  language?: string;
  online?: boolean;
};

export type ErrorReport = {
  id: number;
  reported_by: string;
  phone: string | null;
  source: string;
  /** Compañía desde la que se reportó. Null en los reportes por WhatsApp. */
  company_slug: string | null;
  module: string | null;
  description: string;
  severity: ErrorReportSeverity | null;
  http_status: number | null;
  http_status_label: string | null;
  /** Código del aviso de error desde el que se reportó (`ERR-XXXXXX`); es el mismo del log. */
  error_reference: string | null;
  error_code: string | null;
  /** Pantalla donde ocurrió, sin dominio. */
  page_url: string | null;
  /** Lo técnico del aviso (solo lo devuelve la API a SUPERUSER). */
  error_context?: ErrorReportContextData | null;
  technical_cause: string | null;
  diagnostic_steps: string[] | null;
  duplicate_count: number;
  images: ErrorReportImage[];
  reported_at: string;
  status: ErrorReportStatus;
  resolved_by: string | null;
  resolution: string | null;
  resolved_at: string | null;
  resolution_minutes: number | string | null;
};

export type ImportHistoryStatus =
  "queued" | "running" | "completed" | "paused_quota";

export type ErrorReportImport = {
  id: number;
  status: ImportHistoryStatus;
  stats: Record<string, number> | null;
  resume_from: string | null;
  error: string | null;
  created_at: string;
  updated_at: string;
};

// ─── Change Request (Solicitud de Cambio) ──────────────────────────

export type ChangeType =
  | "facilities"
  | "documentary"
  | "staff"
  | "equipment"
  | "procedures"
  | "technology"
  | "other";

export type ChangeStatus =
  | "BORRADOR"
  | "EN_REVISION"
  | "APROBADO"
  | "RECHAZADO"
  | "EN_EJECUCION"
  | "CERRADO";

export type TolerabilityLevel = "aceptable" | "tolerable" | "intolerable";

export type RiskLevel = "bajo" | "moderado" | "alto" | "extremo";

export type PhotographicStage = "before" | "after";

export type ChangeRequiredItem = {
  id: number;
  change_request_id: number;
  item_description: string;
  created_at: string;
  updated_at: string;
};

export type ChangeFinancialResource = {
  id: number;
  change_request_id: number;
  description: string;
  estimated_value: number;
  currency_unit: string;
  created_at: string;
  updated_at: string;
};

export type ChangeRiskAssessment = {
  id: number;
  change_request_id: number;
  hazard_description: string;
  probability_value: number;
  severity_value: string;
  /**
   * Evaluaciones nuevas: probabilidad (1-5) x severidad (A=5 ... E=1), 1-25.
   * Historicas: celda de la matriz anterior, por ejemplo "2B".
   */
  risk_index: number | string;
  /** null en evaluaciones historicas: conservan la matriz anterior. */
  risk_level: RiskLevel | null;
  tolerability_level: TolerabilityLevel;
  created_at: string;
  updated_at: string;
};

export type ChangeActivity = {
  id: number;
  change_request_id: number;
  activity_description: string;
  assigned_employee_id?: number | null;
  authorized_employee_id?: number | null;
  assigned_employee: Employee | null;
  authorized_employee?: {
    id: number;
    dni_employee: string;
    from_company_db: string;
    full_name?: string | null;
  } | null;
  created_at: string;
  updated_at: string;
};

export type ChangePhotographicRecord = {
  id: number;
  change_request_id: number;
  stage: PhotographicStage;
  image_url: string;
  created_at: string;
  updated_at: string;
};

export type ChangeRequest = {
  id: number;
  status: ChangeStatus;
  request_number: string;
  request_date: string;
  department_id: string;
  requested_by: Employee;
  is_temporary: boolean;
  temporary_duration: string | null;
  change_type: ChangeType;
  other_type_description: string | null;
  description: string;
  scope: string;
  justification: string;
  estimated_change_date: string | null;
  mitigation_plan: string | null;
  planned_changes: string | null;
  cutoff_date: string | null;
  stabilization_period: string | null;
  project_lead_by: Employee | null;
  reviewed_by: Employee | null;
  approved_by: Employee | null;
  registered_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
  department: Department;
  required_items: ChangeRequiredItem[];
  financial_resources: ChangeFinancialResource[];
  risk_assessments: ChangeRiskAssessment[];
  activities: ChangeActivity[];
  photographic_records: ChangePhotographicRecord[];
  document: string | null;
  library_document_id: number | null;
  library_folder_paths?: string[];
};

export type StoreChangeRequestPayload = {
  request_date: string;
  department_id: number;
  requested_by: number;
  is_temporary: boolean;
  temporary_duration?: string;
  change_type: ChangeType;
  other_type_description?: string;
  description: string;
  scope: string;
  justification: string;
  estimated_change_date?: string;
  mitigation_plan?: string;
  planned_changes?: string;
  cutoff_date?: string;
  stabilization_period?: string;
  project_lead_by?: number;
  reviewed_by?: number;
  approved_by?: number;
  required_items?: Array<{ item_description: string }>;
  financial_resources?: Array<{
    description: string;
    estimated_value: number;
    currency_unit?: string;
  }>;
  risk_assessments?: Array<{
    hazard_description: string;
    probability_value: number;
    severity_value: string;
  }>;
  activities?: Array<{
    activity_description: string;
    assigned_employee_id?: number | null;
    authorized_employee_id?: number | null;
  }>;
  photographic_records?: Array<{
    stage: PhotographicStage;
    image_url: string;
  }>;
  document?: string | null;
  library_folder_paths?: string[];
};

export type UpdateChangeRequestPayload = {
  status?: ChangeStatus;
  request_date?: string;
  department_id?: number;
  requested_by?: number;
  is_temporary?: boolean;
  temporary_duration?: string | null;
  change_type?: ChangeType;
  other_type_description?: string | null;
  description?: string;
  scope?: string;
  justification?: string;
  estimated_change_date?: string | null;
  mitigation_plan?: string | null;
  planned_changes?: string | null;
  cutoff_date?: string | null;
  stabilization_period?: string | null;
  project_lead_by?: number | null;
  reviewed_by?: number | null;
  approved_by?: number | null;
  required_items?: Array<{ id?: number; item_description: string }>;
  financial_resources?: Array<{
    id?: number;
    description: string;
    estimated_value: number;
    currency_unit?: string;
  }>;
  risk_assessments?: Array<{
    id?: number;
    hazard_description: string;
    probability_value: number;
    severity_value: string;
  }>;
  activities?: Array<{
    id?: number;
    activity_description: string;
    assigned_employee_id?: number | null;
    authorized_employee_id?: number | null;
  }>;
  photographic_records?: Array<{
    id?: number;
    stage: PhotographicStage;
    image_url: string;
  }>;
  document?: string | null;
  library_folder_paths?: string[];
};

export type FlightType = "PAX" | "CARGO_ONLY" | "HYBRID";
export type FlightStatus = "DRAFT" | "FINALIZED" | "BORRADOR" | "FINALIZADO";
export type LodgeType =
  | "TOURIST"
  | "PARTICULAR"
  | "RESIDENT"
  | "EMPLOYEE"
  | "N/A"
  | "TURISTAS"
  | "TURISTA"
  | "RESIDENTE"
  | "EMPLEADO";

export type PaxPassenger = {
  id?: number;
  pax_flight_id?: number;
  seat_number: number;
  full_name: string;
  nationality: string;
  id_number: string;
  lodge_type: LodgeType;
  agency?: string | null;
  luggage_weight?: string | null;
  body_weight?: number | null;
  payment_method?: string | null;
  amount_paid?: number | null;
  return_flight?: boolean | null;
  registered_by?: string;
};

export type PaxFlight = {
  id: number;
  flight_code: string;
  flight_date: string | null;
  flight_date_raw: string | null;
  route: string;
  aircraft_id: number | null;
  external_aircraft: string | null;
  aircraft_label: string;
  aircraft_model: string;
  captain_id: number | null;
  first_officer_id: number | null;
  external_captain_id: number | null;
  external_first_officer_id: number | null;
  captain_label: string;
  first_officer_label: string;
  flight_type: FlightType;
  status: FlightStatus;
  cargo_manifest_id: number | null;
  cargo_manifest_number?: string | null;
  month: number;
  year: number;
  passengers: PaxPassenger[];
  cargo_breakdown: Record<string, number>;
  created_by: string;
  updated_by?: string | null;
};

export type CreatePaxFlightInput = {
  flight_date: string;
  route: string;
  aircraft_id?: number | null;
  external_aircraft?: string | null;
  captain_id?: number | null;
  first_officer_id?: number | null;
  external_captain_id?: number | null;
  external_first_officer_id?: number | null;
  flight_type: FlightType;
  cargo_manifest_id?: number | null;
  manifest_updated_at?: string | null;
  passengers?: Omit<PaxPassenger, "id">[];
};

// ─── WhatsApp Import ────────────────────────────────────────────────────────

export type WhatsAppItemType = "pax" | "frio" | "carga" | "agua";

export interface WhatsAppParsedItem {
  client: string;
  type: WhatsAppItemType;
  weight: number;
  pax_count: number;
}

export interface WhatsAppParsedFlight {
  items: WhatsAppParsedItem[];
  total_weight: number;
  pax_count: number;
  cargo_weight: number;
}

export interface WhatsAppParseResult {
  flights: WhatsAppParsedFlight[];
  warnings: string[];
}
