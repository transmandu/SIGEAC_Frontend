import { useMemo } from "react";
import { useCompanyStore } from "@/stores/CompanyStore";
import { useAfterDelay } from "@/hooks/helpers/use-after-delay";
import {
  CriticalAlertSourceKey,
  useCriticalAlertSources,
} from "./useCriticalAlertSources";
import { useGetMaintenanceControls } from "@/hooks/mantenimiento/planificacion/useGetMaintenanceControls";
import { useGetComponentControls } from "@/hooks/mantenimiento/planificacion/useGetComponentControls";
import { useGetAvionicsControls } from "@/hooks/mantenimiento/planificacion/useGetAvionicsControls";
import { useGetDirectiveControls } from "@/hooks/mantenimiento/planificacion/useGetDirectiveControls";
import { computeMaintenanceItem, fmtDate } from "@/lib/maintenanceControlCalc";
import { parseISO } from "date-fns";
import { COMPONENT_ACTION_LABELS } from "@/lib/componentControlLabels";
import { AVIONICS_ACTION_LABELS } from "@/lib/avionicsControlLabels";
import { DIRECTIVE_COMPLIANCE_TYPE_LABELS } from "@/lib/directiveControlLabels";
import {
  ComputedMaintenanceInterval,
  MaintenanceControlItemComputed,
} from "@/types";
import {
  ControlAlertType,
  CriticalAlert,
  MaintenanceWarningMeta,
} from "./types";

const STATUS_SEVERITY: Record<string, number> = {
  OK: 0,
  WARNING: 1,
  CRITICAL: 2,
  OVERDUE: 3,
};

/**
 * Quién ve cada alerta lo decide la configuración de la compañía (Ajustes →
 * Organización → Alertas críticas): el backend publica la fuente solo si está
 * activa y el usuario está en su audiencia. Ver la fuente no abre el módulo:
 * los listados siguen exigiendo el rol de cada control.
 */
const CONTROL_CONFIG: Record<
  ControlAlertType,
  { source: CriticalAlertSourceKey; route: string }
> = {
  maintenance: {
    source: "maintenance_control",
    route: "control_mantenimiento",
  },
  component: { source: "component_control", route: "control_componentes" },
  avionics: { source: "avionics_control", route: "control_avionica" },
  directive: { source: "directive_control", route: "control_directivas" },
};

/** Espera antes de pedir los listados de los controles (ver `useAfterDelay`). */
const CONTROL_LISTS_DELAY_MS = 2500;

const HREF_LABEL: Record<ControlAlertType, string> = {
  maintenance: "Ver control de mantenimiento",
  component: "Ver control de componentes",
  avionics: "Ver control de aviónica",
  directive: "Ver control de directivas",
};

/**
 * El estado de un intervalo PARA ALERTAR: no es el del color. Un intervalo en
 * horas o ciclos bajo el umbral pero con la fecha estimada lejos (fuera de la
 * anticipación de la compañía) llega con `alert_status` OK y no debe alertar
 * aunque se vea naranja.
 */
const alertStatusOf = (interval: ComputedMaintenanceInterval) =>
  interval.alert_status ?? interval.status;

/**
 * El intervalo que causó la alerta del ítem: mismo criterio "el peor manda"
 * que MaintenanceControlCalculator::worse() en el backend. Se usa para tomar
 * el objetivo/remanente/progreso a mostrar cuando el ítem tiene más de un
 * intervalo ("lo que ocurra primero").
 */
function worstInterval(
  intervals: ComputedMaintenanceInterval[],
): ComputedMaintenanceInterval | undefined {
  return intervals
    .filter((interval) => alertStatusOf(interval) !== null)
    .reduce<ComputedMaintenanceInterval | undefined>((worst, interval) => {
      if (!worst) return interval;
      return (STATUS_SEVERITY[alertStatusOf(interval)!] ?? -1) >
        (STATUS_SEVERITY[alertStatusOf(worst)!] ?? -1)
        ? interval
        : worst;
    }, undefined);
}

/** Lo mínimo que la alerta necesita de un ítem, sea del control que sea. */
type AlertSubject = {
  control: ControlAlertType;
  controlId: number;
  /** Ítem (o tarea, en aviónica) que se evalúa. */
  id: number | undefined;
  aircraftAcronym: string;
  title: string;
  partName?: string | null;
  scopeLabel: string;
  item: Parameters<typeof computeMaintenanceItem>[0];
  computed: MaintenanceControlItemComputed | null | undefined;
};

function buildMeta(
  subject: AlertSubject,
  status: MaintenanceWarningMeta["status"],
): MaintenanceWarningMeta | undefined {
  const interval = worstInterval(subject.computed?.intervals ?? []);
  if (!interval || interval.remaining_value === null) return undefined;

  const limitValue = Number(interval.limit_value);
  const remainingValue = interval.remaining_value;
  const consumed =
    limitValue > 0
      ? Math.min(Math.max((limitValue - remainingValue) / limitValue, 0), 1)
      : 0;

  const estimateDate =
    interval.counting_method === "DAYS"
      ? interval.next_date
      : interval.estimate_date;

  return {
    status,
    control: subject.control,
    scopeLabel: subject.scopeLabel,
    unit: interval.counting_method,
    remainingValue,
    estimate: estimateDate ? fmtDate(parseISO(estimateDate)) : null,
    estimateIso: estimateDate ?? null,
    remainingPercent: limitValue > 0 ? (remainingValue / limitValue) * 100 : 0,
    progress: consumed,
    aircraftAcronym: subject.aircraftAcronym,
  };
}

const SOURCE_ID: Record<ControlAlertType, string> = {
  maintenance: "maintenance-control-item",
  component: "component-control-item",
  avionics: "avionics-control-task",
  directive: "directive-control-item",
};

function toAlert(
  subject: AlertSubject,
  companySlug: string | undefined,
): CriticalAlert | null {
  // Alerta con el estado de alerta, no con el del color: ver alertStatusOf.
  const status =
    subject.computed?.alert_status ??
    computeMaintenanceItem(subject.item).status;

  if (status !== "WARNING" && status !== "CRITICAL" && status !== "OVERDUE") {
    return null;
  }

  // Sin datos para dibujar la tarjeta (el intervalo no trae remanente) no hay
  // alerta: emitirla la contaría en la campana sin mostrar nada.
  const maintenanceMeta = buildMeta(subject, status);
  if (!maintenanceMeta) return null;

  const config = CONTROL_CONFIG[subject.control];

  return {
    // El prefijo por control mantiene los ids únicos: un ítem de componentes
    // y uno de mantenimiento pueden compartir número.
    id: `${SOURCE_ID[subject.control]}-${subject.id}`,
    source: SOURCE_ID[subject.control],
    sourceId: subject.id ?? 0,
    variant: "maintenance-warning",
    tone: "maintenance",
    // Vencido pesa más que lo demás. Todo lo que alerta sin estar vencido pesa
    // igual: ya está dentro de su anticipación, y entre esas alertas manda la
    // fecha estimada y luego el porcentaje (ver compareControlAlerts), no el
    // color: uno en alerta temprana que vence en 10 días va antes que uno
    // crítico que vence en 100.
    weight: status === "OVERDUE" ? 150 : 90,
    // El plazo corre igual aunque se oculte el aviso.
    isDismissable: false,
    title: subject.title,
    label: [subject.aircraftAcronym, subject.partName]
      .filter(Boolean)
      .join(" · "),
    severity: status === "OVERDUE" ? "critical" : "warning",
    href: companySlug
      ? `/${companySlug}/planificacion/${config.route}/${subject.controlId}`
      : undefined,
    hrefLabel: HREF_LABEL[subject.control],
    maintenanceMeta,
  } satisfies CriticalAlert;
}

/**
 * Vencimientos de los cuatro controles de planificación (mantenimiento,
 * componentes, aviónica y directivas) en estado ALERTA TEMPRANA, CRÍTICO o
 * VENCIDO. Cuenta el estado de ALERTA que calcula el backend (`alert_status`):
 * coincide con el color salvo en horas/ciclos con la fecha estimada más allá de
 * la anticipación de la compañía, que se ven con su color pero no alertan. Los cuatro
 * comparten la tarjeta "maintenance-warning"; la tarjeta rotula de qué
 * control viene cada ítem.
 */
export const useControlAlerts = () => {
  const { selectedCompany } = useCompanyStore();
  const companySlug = selectedCompany?.slug;

  const { hasSource } = useCriticalAlertSources();

  // `hasSource` dice que el módulo está montado, la compañía tiene la alerta
  // activa y este usuario está en su audiencia; `isOMAC` solo dice qué TIPO de
  // empresa es, y hay empresas OMAC sin estos módulos.
  const canSee = useMemo(
    () =>
      (Object.keys(CONTROL_CONFIG) as ControlAlertType[]).reduce(
        (acc, control) => {
          acc[control] = hasSource(CONTROL_CONFIG[control].source);
          return acc;
        },
        {} as Record<ControlAlertType, boolean>,
      ),
    [hasSource],
  );

  // Estos cuatro listados son los más pesados de la app (todos los ítems de
  // todas las aeronaves, con su estado y su estimación) y esto se monta en el
  // encabezado de CADA pantalla: pedirlos al instante competía con lo que la
  // pantalla necesita para pintarse. Se piden pasado un momento.
  const ready = useAfterDelay(CONTROL_LISTS_DELAY_MS);

  // Los listados omiten la fecha estimada salvo que se pida (cuesta una
  // consulta de vuelos por control), y la tarjeta la muestra.
  const maintenance = useGetMaintenanceControls(
    ready && canSee.maintenance ? companySlug : undefined,
    false,
    true,
  );
  const component = useGetComponentControls(
    ready && canSee.component ? companySlug : undefined,
    false,
    true,
  );
  const avionics = useGetAvionicsControls(
    ready && canSee.avionics ? companySlug : undefined,
    false,
    true,
  );
  const directive = useGetDirectiveControls(
    ready && canSee.directive ? companySlug : undefined,
    false,
    true,
  );

  const alerts = useMemo<CriticalAlert[]>(() => {
    const subjects: AlertSubject[] = [];

    if (canSee.maintenance) {
      for (const control of maintenance.data ?? []) {
        if (!control.aircraft) continue;
        for (const item of control.items ?? []) {
          if (item.retired_at) continue;
          subjects.push({
            control: "maintenance",
            controlId: control.id,
            id: item.id,
            aircraftAcronym: control.aircraft.acronym,
            title: item.description,
            partName: item.aircraft_part?.part_name,
            scopeLabel: maintenanceScope(item),
            item,
            computed: item.computed,
          });
        }
      }
    }

    if (canSee.component) {
      for (const control of component.data ?? []) {
        if (!control.aircraft) continue;
        for (const item of control.items ?? []) {
          if (item.retired_at) continue;
          subjects.push({
            control: "component",
            controlId: control.id,
            id: item.id,
            aircraftAcronym: control.aircraft.acronym,
            title: item.description,
            partName: item.aircraft_part?.part_name,
            scopeLabel: COMPONENT_ACTION_LABELS[item.action] ?? item.action,
            item,
            computed: item.computed,
          });
        }
      }
    }

    if (canSee.avionics) {
      for (const control of avionics.data ?? []) {
        if (!control.aircraft) continue;
        for (const item of control.items ?? []) {
          if (item.retired_at) continue;
          for (const task of item.tasks ?? []) {
            if (task.retired_at || task.is_on_condition) continue;
            subjects.push({
              control: "avionics",
              controlId: control.id,
              id: task.id,
              aircraftAcronym: control.aircraft.acronym,
              title: item.description,
              partName: item.aircraft_part?.part_name,
              scopeLabel: AVIONICS_ACTION_LABELS[task.action] ?? task.action,
              item: task,
              computed: task.computed,
            });
          }
        }
      }
    }

    if (canSee.directive) {
      for (const control of directive.data ?? []) {
        if (!control.aircraft) continue;
        for (const item of control.items ?? []) {
          if (item.retired_at) continue;
          subjects.push({
            control: "directive",
            controlId: control.id,
            id: item.id,
            aircraftAcronym: control.aircraft.acronym,
            title: `${item.ad_number} · ${item.description}`,
            partName: item.aircraft_part?.part_name,
            scopeLabel:
              DIRECTIVE_COMPLIANCE_TYPE_LABELS[item.compliance_type] ??
              item.compliance_type,
            item,
            computed: item.computed,
          });
        }
      }
    }

    return subjects
      .map((subject) => toAlert(subject, companySlug))
      .filter((alert): alert is CriticalAlert => alert !== null);
  }, [
    canSee,
    maintenance.data,
    component.data,
    avionics.data,
    directive.data,
    companySlug,
  ]);

  return {
    alerts,
    isLoading:
      // Mientras esperan, siguen "cargando": no es "sin alertas".
      (!ready && Object.values(canSee).some(Boolean)) ||
      (canSee.maintenance && maintenance.isLoading) ||
      (canSee.component && component.isLoading) ||
      (canSee.avionics && avionics.isLoading) ||
      (canSee.directive && directive.isLoading),
  };
};

function maintenanceScope(item: {
  item_type: "CERTIFICATE" | "SERVICE";
  aircraft_part?: unknown;
}): string {
  if (item.aircraft_part) {
    return item.item_type === "CERTIFICATE"
      ? "Certificado de parte"
      : "Servicio de parte";
  }
  return item.item_type === "CERTIFICATE"
    ? "Certificado de aeronave"
    : "Servicio de aeronave";
}
