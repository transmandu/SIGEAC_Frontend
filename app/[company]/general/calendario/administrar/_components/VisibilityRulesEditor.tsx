"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronsUpDown,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
  UserX,
  Users,
} from "lucide-react";

import {
  useCreateCalendarVisibilityRule,
  useDeleteCalendarVisibilityRule,
} from "@/actions/general/calendario/actions";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import {
  selectTriggerClass,
  triggerButtonClass,
} from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { ActionTriggerButton } from "@/components/misc/ActionTriggerButton";
import { EmptyState } from "@/components/misc/EmptyState";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useGetDepartments } from "@/hooks/ajustes/departamento/useGetDepartment";
import { useGetUsers } from "@/hooks/sistema/usuario/useGetUsers";
import { fullName } from "@/lib/person-name";
import { cn } from "@/lib/utils";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  CalendarVisibilityDefault,
  CalendarVisibilityGrantType,
  CalendarVisibilityRule,
} from "@/types";

const GRANT_LABELS: Record<CalendarVisibilityGrantType, string> = {
  DEPARTMENT: "Departamento",
  DEPARTMENT_TREE: "Departamento + árbol",
  USER: "Usuario puntual",
  EXCLUDE_USER: "Excluir usuario",
  ALL: "Todos",
};

const DEFAULT_META: Record<
  CalendarVisibilityDefault,
  { icon: typeof Eye; label: string; className: string }
> = {
  deny: {
    icon: EyeOff,
    label:
      "Sin reglas, solo el SUPERUSER puede verlo. Cada regla que agregue habilita el acceso.",
    className:
      "border-amber-500/35 bg-amber-500/8 text-amber-700 dark:border-amber-400/35 dark:bg-amber-400/10 dark:text-amber-300",
  },
  allow: {
    icon: Eye,
    label:
      "Sin reglas, lo ven todos los usuarios. La primera regla que agregue lo restringe a quien indique.",
    className:
      "border-blue-500/35 bg-blue-500/8 text-blue-700 dark:border-blue-400/35 dark:bg-blue-400/10 dark:text-blue-300",
  },
  own: {
    icon: ShieldCheck,
    label: "Esta fuente decide automáticamente quién la ve.",
    className:
      "border-slate-200 bg-muted/40 text-muted-foreground dark:border-slate-700/60",
  },
};

const NEEDS_DEPARTMENT: CalendarVisibilityGrantType[] = [
  "DEPARTMENT",
  "DEPARTMENT_TREE",
];
const NEEDS_USER: CalendarVisibilityGrantType[] = ["USER", "EXCLUDE_USER"];

interface VisibilityRulesEditorProps {
  company: string;
  subject: { sourceKey?: string; calendarEventId?: number };
  rules: CalendarVisibilityRule[];
  isLoading: boolean;
  visibilityDefault: CalendarVisibilityDefault;
  hint?: string;
}

export function VisibilityRulesEditor({
  company,
  subject,
  rules,
  isLoading,
  visibilityDefault,
  hint,
}: VisibilityRulesEditorProps) {
  const { selectedCompany } = useCompanyStore();
  const [grantType, setGrantType] =
    useState<CalendarVisibilityGrantType>("DEPARTMENT");
  const [departmentId, setDepartmentId] = useState<string>("");
  const [userSearchOpen, setUserSearchOpen] = useState(false);
  const [userId, setUserId] = useState<number | undefined>();
  const [deletingRule, setDeletingRule] = useState<
    CalendarVisibilityRule | undefined
  >();

  const { data: departments = [] } = useGetDepartments(company);
  const { data: allUsers = [] } = useGetUsers();
  const { createCalendarVisibilityRule } = useCreateCalendarVisibilityRule();
  const { deleteCalendarVisibilityRule } = useDeleteCalendarVisibilityRule();

  // Solo usuarios activos pertenecientes a la empresa actual para evitar
  // otorgar permisos a cuentas inactivas o de otras compañías.
  const selectableUsers = useMemo(() => {
    const companyId = selectedCompany?.id;
    return allUsers.filter((user) => {
      if (!user.isActive) return false;
      if (!companyId || !user.companies?.length) return true;
      return user.companies.some((c) => c.id === companyId);
    });
  }, [allUsers, selectedCompany?.id]);

  const selectedUser = useMemo(
    () => selectableUsers.find((u) => u.id === userId),
    [selectableUsers, userId],
  );

  const canSubmit =
    grantType === "ALL" ||
    (NEEDS_DEPARTMENT.includes(grantType) && !!departmentId) ||
    (NEEDS_USER.includes(grantType) && !!userId);

  const handleAdd = () => {
    if (!canSubmit) return;

    createCalendarVisibilityRule.mutate(
      {
        company,
        data: {
          scope_type: subject.calendarEventId ? "EVENT" : "SOURCE",
          source_key: subject.sourceKey,
          calendar_event_id: subject.calendarEventId,
          grant_type: grantType,
          department_id: NEEDS_DEPARTMENT.includes(grantType)
            ? Number(departmentId)
            : undefined,
          user_id: NEEDS_USER.includes(grantType) ? userId : undefined,
        },
      },
      {
        onSuccess: () => {
          setDepartmentId("");
          setUserId(undefined);
        },
      },
    );
  };

  const handleConfirmDelete = async () => {
    if (!deletingRule) return;
    await deleteCalendarVisibilityRule.mutateAsync({
      id: deletingRule.id,
      company,
    });
    setDeletingRule(undefined);
  };

  const describeRule = (rule: CalendarVisibilityRule) => {
    if (rule.grant_type === "ALL") return "Todos los usuarios";
    if (rule.grant_type === "DEPARTMENT") {
      return rule.department?.name ?? `Departamento #${rule.department_id}`;
    }
    if (rule.grant_type === "DEPARTMENT_TREE") {
      return `${rule.department?.name ?? `Departamento #${rule.department_id}`} y su árbol`;
    }
    const user = allUsers.find((u) => u.id === rule.user_id);
    return user
      ? `${fullName(user)} (${user.username})`
      : `Usuario #${rule.user_id}`;
  };

  const defaultMeta = DEFAULT_META[visibilityDefault];
  const DefaultIcon = defaultMeta.icon;

  return (
    <div className="flex flex-col gap-4">
      <div
        className={cn(
          "flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed",
          defaultMeta.className,
        )}
      >
        <DefaultIcon className="mt-0.5 size-3.5 shrink-0" />
        <div className="flex flex-col gap-1">
          <span>{defaultMeta.label}</span>
          {hint && <span className="text-muted-foreground">{hint}</span>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <Select
          value={grantType}
          onValueChange={(value) => {
            setGrantType(value as CalendarVisibilityGrantType);
            setDepartmentId("");
            setUserId(undefined);
          }}
        >
          <SelectTrigger
            className={cn(
              selectTriggerClass,
              "h-9 min-w-0 text-sm max-sm:h-10 max-sm:text-base",
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(GRANT_LABELS) as CalendarVisibilityGrantType[]).map(
              (key) => (
                <SelectItem key={key} value={key}>
                  {GRANT_LABELS[key]}
                </SelectItem>
              ),
            )}
          </SelectContent>
        </Select>

        {NEEDS_DEPARTMENT.includes(grantType) && (
          <Select value={departmentId} onValueChange={setDepartmentId}>
            <SelectTrigger
              className={cn(
                selectTriggerClass,
                "h-9 min-w-0 text-sm max-sm:h-10 max-sm:text-base",
              )}
            >
              <SelectValue placeholder="Seleccione un departamento" />
            </SelectTrigger>
            <SelectContent>
              {departments.map((dept) => (
                <SelectItem key={dept.id} value={String(dept.id)}>
                  {dept.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {NEEDS_USER.includes(grantType) && (
          <Popover open={userSearchOpen} onOpenChange={setUserSearchOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                role="combobox"
                aria-expanded={userSearchOpen}
                className={cn(
                  triggerButtonClass,
                  "h-9 min-w-0 text-sm max-sm:h-10 max-sm:text-base",
                )}
              >
                <span className="min-w-0 truncate">
                  {selectedUser
                    ? fullName(selectedUser)
                    : "Seleccione un usuario..."}
                </span>
                <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              matchTriggerWidth
              align="center"
              collisionPadding={12}
              className="max-w-[calc(100vw-2rem)] overflow-hidden p-0"
            >
              <Command>
                <CommandInput placeholder="Busque por nombre o usuario..." />
                <CommandList>
                  <CommandEmpty>Sin resultados.</CommandEmpty>
                  <CommandGroup>
                    {selectableUsers.map((user) => (
                      <CommandItem
                        key={user.id}
                        value={`${fullName(user)} ${user.username}`}
                        onSelect={() => {
                          setUserId(user.id);
                          setUserSearchOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 size-4 shrink-0",
                            userId === user.id ? "opacity-100" : "opacity-0",
                          )}
                        />
                        <span className="min-w-0 truncate">
                          {fullName(user)}{" "}
                          <span className="text-muted-foreground">
                            ({user.username})
                          </span>
                        </span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        )}

        <ActionTriggerButton
          type="button"
          disabled={!canSubmit || createCalendarVisibilityRule.isPending}
          onClick={handleAdd}
          className="h-9 gap-1.5 max-sm:h-10 max-sm:w-full sm:w-auto"
        >
          {createCalendarVisibilityRule.isPending ? (
            <Loader2 className="mr-1.5 size-4 animate-spin" />
          ) : (
            <Plus className="mr-1.5 size-4" />
          )}
          Agregar
        </ActionTriggerButton>
      </div>

      <div className="flex flex-col gap-1.5">
        {isLoading ? (
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-2/3 rounded-lg" />
          </div>
        ) : rules.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-5 dark:border-slate-700/60">
            <EmptyState
              icon={Users}
              title="Sin reglas configuradas"
              description="Agregue una regla arriba si desea modificar la visibilidad por defecto."
            />
          </div>
        ) : (
          rules.map((rule) => (
            <div
              key={rule.id}
              className={cn(
                "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm",
                rule.grant_type === "EXCLUDE_USER"
                  ? "border-rose-500/35 bg-rose-500/8 dark:border-rose-400/35 dark:bg-rose-400/10"
                  : "border-slate-200 bg-muted/20 dark:border-slate-700/60",
              )}
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <TagBadge
                  tone={rule.grant_type === "EXCLUDE_USER" ? "rose" : "slate"}
                >
                  {rule.grant_type === "EXCLUDE_USER" && (
                    <UserX className="mr-1 size-3 shrink-0" />
                  )}
                  {GRANT_LABELS[rule.grant_type]}
                </TagBadge>
                <span className="min-w-0 truncate font-medium text-slate-700 dark:text-slate-200">
                  {describeRule(rule)}
                </span>
              </div>

              <TooltipProvider disableHoverableContent>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Quitar regla"
                      disabled={deleteCalendarVisibilityRule.isPending}
                      className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={() => setDeletingRule(rule)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Quitar regla</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          ))
        )}
      </div>

      <ConfirmDeleteDialog
        open={Boolean(deletingRule)}
        onOpenChange={(open) => !open && setDeletingRule(undefined)}
        title="Quitar regla de visibilidad"
        entityName={
          deletingRule
            ? `${GRANT_LABELS[deletingRule.grant_type]}: ${describeRule(deletingRule)}`
            : undefined
        }
        warning="Esta acción no se puede deshacer."
        confirmLabel="Quitar"
        onConfirm={handleConfirmDelete}
        isPending={deleteCalendarVisibilityRule.isPending}
      />
    </div>
  );
}
