import { TaskFormData } from "@/actions/mantenimiento/catalogo/tareas/actions";
import { RevisionServiceFormData } from "@/actions/mantenimiento/catalogo/manuales/actions";
import { CatalogService, CatalogTask } from "@/types/maintenanceCatalog";

/**
 * Pasa una tarea guardada al formato del formulario: los nulos de la API se
 * vuelven cadenas vacías porque un <input> controlado con `null` pasa a no
 * controlado y React avisa por consola.
 */
export function toTaskFormData(task: CatalogTask): TaskFormData {
  return {
    task_number: task.task_number ?? "",
    ata: task.ata ?? "",
    msg3_type: task.msg3_type,
    description: task.description,
    reference: task.reference ?? "",
    estimated_man_hours: task.estimated_man_hours,
    required_skill: task.required_skill ?? "",
    intervals: task.intervals.map((i) => ({
      counting_method: i.counting_method,
      interval_value: i.interval_value,
    })),
    requirements: task.requirements.map((r) => ({
      id: r.id,
      requirement_type: r.requirement_type,
      part_number: r.part_number ?? "",
      description: r.description,
      quantity: r.quantity,
      unit_id: r.unit_id,
      is_mandatory: r.is_mandatory,
      notes: r.notes ?? "",
    })),
  };
}

/**
 * Precarga un servicio existente como candidato a copiarse en una revisión
 * nueva. El `id` de cada requisito se descarta: la copia crea filas propias y
 * mandar el id del original haría que el backend intentara reutilizarlo.
 */
export function toRevisionServiceFormData(
  service: CatalogService,
): RevisionServiceFormData {
  return {
    source_service_id: service.id,
    category: service.category,
    name: service.name,
    code: service.code ?? "",
    description: service.description ?? "",
    intervals: service.intervals.map((i) => ({
      counting_method: i.counting_method,
      interval_value: i.interval_value,
    })),
    aircraft_ids: service.aircrafts?.map((a) => a.id) ?? [],
    // Sin los ids de requisito: la copia crea filas propias y reenviar el id
    // del original haría que el backend intentara reutilizarlo.
    tasks: (service.tasks ?? []).map((task) => {
      const form = toTaskFormData(task);
      return {
        ...form,
        requirements: form.requirements.map(({ id, ...req }) => req),
      };
    }),
  };
}

/**
 * Valida que una tarea (que puede estar plegada en un acordeón) tenga
 * descripción, intervalos mayores a cero y requisitos con descripción.
 * Devuelve el primer mensaje de error o `null` si está lista para enviarse.
 */
export function validateTaskFormData(task: TaskFormData): string | null {
  if (!task.description.trim()) {
    return "Ingrese la descripción de la tarea.";
  }

  if (
    task.intervals.some(
      (i) => !Number.isFinite(i.interval_value) || i.interval_value <= 0,
    )
  ) {
    return "Todos los intervalos de la tarea deben tener un valor mayor a cero.";
  }

  const emptyReqIndex = task.requirements.findIndex(
    (r) => !r.description.trim(),
  );
  if (emptyReqIndex !== -1) {
    return `Ingrese la descripción del requisito ${emptyReqIndex + 1}.`;
  }

  return null;
}

/**
 * Valida un servicio (y opcionalmente sus tareas) antes de enviarlo, para
 * evitar errores 422 cuando una tarea plegada quedó incompleta o un intervalo
 * quedó en cero.
 */
export function validateServicePayload(service: {
  name: string;
  intervals: { interval_value: number }[];
  tasks?: TaskFormData[];
}): { message: string; invalidTaskIndex?: number } | null {
  if (!service.name.trim()) {
    return { message: "Ingrese el nombre del servicio o certificado." };
  }

  if (
    service.intervals.some(
      (i) => !Number.isFinite(i.interval_value) || i.interval_value <= 0,
    )
  ) {
    return {
      message: "Todos los intervalos deben tener un valor mayor a cero.",
    };
  }

  if (service.tasks) {
    for (let i = 0; i < service.tasks.length; i++) {
      const taskError = validateTaskFormData(service.tasks[i]);
      if (taskError) {
        return {
          message: `Tarea ${i + 1}: ${taskError}`,
          invalidTaskIndex: i,
        };
      }
    }
  }

  return null;
}
