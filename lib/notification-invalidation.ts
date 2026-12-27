import type { QueryClient, QueryKey } from "@tanstack/react-query";
import type { Notification } from "@/types/notifications/types";

/**
 * Mapa reactivo de notificaciones in-app (WebSocket) → `queryKey`s de dominio.
 *
 * Cuando otro usuario o sesión realiza un cambio, el evento `.new-notification`
 * llega por Echo: sin esta invalidación, la pantalla abierta (o visitada
 * dentro del `staleTime` de 60 s) seguía mostrando la caché vieja aunque el
 * aviso ya hubiera llegado.
 *
 * Cada regla devuelve prefijos exactos usados por los hooks de cada módulo.
 */
type NotificationRule = {
  match: RegExp;
  keys: (company: string) => QueryKey[];
};

const NOTIFICATION_INVALIDATION_RULES: NotificationRule[] = [
  {
    match: /^EMPLOYEE_BASIC_DATA_UPDATED$/,
    keys: (company) => [
      ["employees", company],
      ["employee", company],
      ["employee-change-logs", company],
      ["employee-update-links-all", company],
      ["employee-update-links", company],
      ["me-employee"],
    ],
  },
  {
    match: /^EMPLOYEE_ONBOARDING_REQUEST_SUBMITTED$/,
    keys: (company) => [["employee-onboarding-requests", company]],
  },
  {
    match: /^REQUISITION_/,
    keys: () => [
      ["requisitions-orders"],
      ["requisition-order"],
      ["requisition-observations"],
      ["active-general-article-requisitions"],
      ["warehouse-articles", "purchase-trail"],
      ["general-articles", "purchase-trail"],
    ],
  },
  {
    match: /^QUOTE_/,
    keys: (company) => [
      ["quotes"],
      ["quote"],
      ["quote-drafts", company],
      ["purchase-orders"],
      ["purchase-order"],
      ["requisitions-orders"],
      ["requisition-order"],
      ["warehouse-articles", "purchase-trail"],
      ["general-articles", "purchase-trail"],
    ],
  },
  {
    match: /^CALENDAR_EVENT_REMINDER$/,
    keys: (company) => [
      ["calendar-events", company],
      ["calendar-manual-events", company],
    ],
  },
  {
    match: /^GENERAL_ARTICLE_INTAKE/,
    keys: () => [
      ["general-article-intakes"],
      ["general-articles"],
      ["requisitions-orders"],
      ["requisition-order"],
      ["purchase-orders"],
    ],
  },
  {
    match:
      /^(ARTICLE_|TOOL_|QUARANTINE_|INCOMING_BLOCKED|DISPATCH_RETURN|LOCATION_TRANSFER|ENGINEERING_CHECK)/,
    keys: () => [
      ["warehouse-articles"],
      ["articles-across-locations"],
      ["article-status-history"],
      ["requisitions-orders"],
      ["requisition-order"],
      ["purchase-orders"],
    ],
  },
  {
    match: /^ERROR_REPORT_/,
    keys: () => [["error-reports"], ["my-error-reports"]],
  },
];

export function queryKeysForNotification(
  notification: Pick<Notification, "data">,
  company: string,
): QueryKey[] {
  const type = (notification.data?.type ?? "").toUpperCase();
  if (!type) return [];

  const keys: QueryKey[] = [];

  for (const rule of NOTIFICATION_INVALIDATION_RULES) {
    if (rule.match.test(type)) {
      keys.push(...rule.keys(company));
    }
  }

  return keys;
}

export function invalidateQueriesForNotification(
  queryClient: QueryClient,
  notification: Pick<Notification, "data">,
  company: string,
): void {
  const keys = queryKeysForNotification(notification, company);

  for (const queryKey of keys) {
    void queryClient.invalidateQueries({
      queryKey,
      refetchType: "active",
    });
  }
}
