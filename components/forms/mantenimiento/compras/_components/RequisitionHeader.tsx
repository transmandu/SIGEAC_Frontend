"use client";
import { flattenDepartments } from "@/lib/departments";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormField, FormItem, FormMessage } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { Check, ChevronsUpDown, ClipboardList } from "lucide-react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import type {
  Employee,
  WorkOrder,
  AeronauticalAircraft,
  Department,
  ThirdParty,
} from "@/types";
import type { ExternalEmployee } from "@/hooks/ajustes/convenios/types";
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
import { RequiredIndicator } from "@/components/misc/RequiredIndicator";
import {
  FieldLabel,
  RequisitionSection,
  requisitionTriggerClass,
} from "./RequisitionSection";
import { PriorityChoice } from "./PriorityChoice";
import { fullName } from "@/lib/person-name";
import { useCompanyStore } from "@/stores/CompanyStore";

interface RequisitionHeaderProps {
  form: UseFormReturn<any>;
  employees?: Employee[];
  employeesLoading: boolean;
  filteredEmployees: Employee[];
  employeeSearch: string;
  setEmployeeSearch: (v: string) => void;
  authorizedEmployees?: ExternalEmployee[];
  isAuthorizedEmployeesLoading?: boolean;
  allowAuthorizedEmployees?: boolean;
  workOrders?: WorkOrder[];
  isWorkOrdersLoading?: boolean;
  isWorkOrdersError?: boolean;
  filteredWorkOrders?: WorkOrder[];
  workOrderSearch?: string;
  setWorkOrderSearch?: (v: string) => void;
  aircrafts?: AeronauticalAircraft[];
  isAircraftsLoading?: boolean;
  filteredAircrafts?: AeronauticalAircraft[];
  aircraftSearch?: string;
  setAircraftSearch?: (v: string) => void;
  aircraftPlaceholder?: string;
  aircraftRequired?: boolean;
  workOrderRequired?: boolean;
  showAircraftWorkOrder?: boolean;
  departments?: Department[];
  isDepartmentsLoading?: boolean;
  thirdParties?: ThirdParty[];
  isThirdPartiesLoading?: boolean;
}

export function RequisitionHeader({
  form,
  employees,
  employeesLoading,
  filteredEmployees,
  employeeSearch,
  setEmployeeSearch,
  authorizedEmployees,
  isAuthorizedEmployeesLoading = false,
  allowAuthorizedEmployees = false,
  workOrders,
  isWorkOrdersLoading,
  isWorkOrdersError,
  filteredWorkOrders,
  workOrderSearch,
  setWorkOrderSearch,
  aircrafts,
  isAircraftsLoading,
  filteredAircrafts,
  aircraftSearch,
  setAircraftSearch,
  aircraftPlaceholder = "Opcional...",
  aircraftRequired = false,
  workOrderRequired = false,
  showAircraftWorkOrder = true,
  departments,
  isDepartmentsLoading,
  thirdParties,
  isThirdPartiesLoading,
}: RequisitionHeaderProps) {
  const { selectedStation } = useCompanyStore();
  const [requesterOpen, setRequesterOpen] = useState(false);
  const [includeOtherStations, setIncludeOtherStations] = useState(false);
  const [aircraftOpen, setAircraftOpen] = useState(false);
  const [workOrderInputOpen, setWorkOrderInputOpen] = useState(false);
  const [departmentOpen, setDepartmentOpen] = useState(false);
  const [thirdPartyOpen, setThirdPartyOpen] = useState(false);

  const watchedAuthorizedEmployeeId = useWatch({
    control: form.control,
    name: "requested_by_authorized_employee_id",
  });
  const freeTextWorkOrder: string | undefined = useWatch({
    control: form.control,
    name: "work_order",
  });

  // Una sola búsqueda para los dos grupos del selector de solicitante: el
  // buscador de empleados propios (`employeeSearch`) también filtra a los de
  // otras empresas.
  const filteredAuthorizedEmployees = (authorizedEmployees ?? []).filter(
    (emp) => {
      const query = employeeSearch.toLowerCase().trim();
      if (!query) return true;
      return `${emp.employee_name} ${emp.dni_employee} ${emp.from_company_name}`
        .toLowerCase()
        .includes(query);
    },
  );

  // Los departamentos llegan como árbol (con `descendants` anidados); se
  // aplanan para poder elegir cualquiera, no solo los de primer nivel.
  const allDepartments = departments ? flattenDepartments(departments) : [];

  return (
    <RequisitionSection
      icon={ClipboardList}
      title="Datos de la requisición"
      description="Quién solicita, con qué prioridad y para qué aeronave."
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Requester - Searchable Select (regular or authorized employee) */}
        <FormField
          control={form.control}
          name="requested_by"
          render={({ field }) => {
            const authorizedEmployeeId = allowAuthorizedEmployees
              ? watchedAuthorizedEmployeeId
              : undefined;
            const selectedEmployee = !authorizedEmployeeId
              ? employees?.find((e) => `${e.dni}` === field.value)
              : undefined;
            const selectedAuthorizedEmployee = authorizedEmployeeId
              ? authorizedEmployees?.find(
                  (a) => `${a.id}` === authorizedEmployeeId,
                )
              : undefined;

            const selectEmployee = (dni: string) => {
              form.setValue("requested_by", dni);
              if (allowAuthorizedEmployees) {
                form.setValue("requested_by_authorized_employee_id", undefined);
              }
              setEmployeeSearch("");
              setRequesterOpen(false);
            };

            const selectAuthorizedEmployee = (
              authorizedEmployee: ExternalEmployee,
            ) => {
              form.setValue("requested_by", authorizedEmployee.dni_employee);
              form.setValue(
                "requested_by_authorized_employee_id",
                `${authorizedEmployee.id}`,
              );
              setEmployeeSearch("");
              setRequesterOpen(false);
            };

            // Un solo selector —propios y de otras empresas— y una sola búsqueda.
            // Sus ids pueden coincidir (viven en tablas distintas), por eso el
            // valor de cada fila externa lleva el prefijo `ext-`.
            const showExternal =
              allowAuthorizedEmployees &&
              filteredAuthorizedEmployees.length > 0;

            // Empresas en orden alfabético y, dentro de cada una, por nombre.
            const externalByCompany = (() => {
              const byCompany = new Map<string, ExternalEmployee[]>();

              [...filteredAuthorizedEmployees]
                .sort((a, b) =>
                  a.employee_name.localeCompare(b.employee_name, "es"),
                )
                .forEach((emp) => {
                  const people = byCompany.get(emp.from_company_name) ?? [];
                  people.push(emp);
                  byCompany.set(emp.from_company_name, people);
                });

              return [...byCompany.entries()].sort(([a], [b]) =>
                a.localeCompare(b, "es"),
              );
            })();

            const stationKey = selectedStation ? String(selectedStation) : null;
            const getEmployeeLocationId = (employee: Employee) => {
              const id = employee.location_id ?? employee.location?.id;
              return id != null ? String(id) : null;
            };
            const hasOtherStations =
              stationKey !== null &&
              (employees ?? []).some((e) => {
                const loc = getEmployeeLocationId(e);
                return loc !== null && loc !== stationKey;
              });
            const visibleEmployees =
              stationKey && !includeOtherStations
                ? filteredEmployees.filter(
                    (e) => getEmployeeLocationId(e) === stationKey,
                  )
                : filteredEmployees;

            const requesterList = (
              <Command shouldFilter={false}>
                <CommandInput
                  placeholder="Busque un empleado..."
                  value={employeeSearch}
                  onValueChange={setEmployeeSearch}
                />
                <CommandList>
                  <CommandEmpty className="text-sm p-2 text-center">
                    {isAuthorizedEmployeesLoading
                      ? "Cargando..."
                      : employeeSearch
                        ? "No se ha encontrado ningún empleado."
                        : "Escriba para buscar..."}
                  </CommandEmpty>

                  {visibleEmployees.length > 0 && (
                    <CommandGroup
                      heading={
                        allowAuthorizedEmployees ? "Empleados" : undefined
                      }
                    >
                      {visibleEmployees.map((employee) => {
                        const locId = getEmployeeLocationId(employee);
                        const isOtherStation =
                          stationKey !== null &&
                          locId !== null &&
                          locId !== stationKey;
                        const stationTag = employee.location?.cod_iata;
                        return (
                          <CommandItem
                            value={`${employee.dni} ${fullName(employee)}`}
                            key={employee.id}
                            onSelect={() => selectEmployee(`${employee.dni}`)}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4 shrink-0",
                                `${employee.dni}` === field.value &&
                                  !authorizedEmployeeId
                                  ? "opacity-100"
                                  : "opacity-0",
                              )}
                            />
                            <span className="min-w-0 flex-1 truncate">
                              {fullName(employee)}
                            </span>
                            {isOtherStation && stationTag && (
                              <span className="ml-2 shrink-0 rounded border px-1.5 py-0.2 text-[10px] font-medium text-muted-foreground">
                                {stationTag}
                              </span>
                            )}
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  )}

                  {/* Una sección por empresa: el nombre del empleado ocupa toda
                      la fila y la empresa se dice una sola vez, en el título. */}
                  {showExternal &&
                    externalByCompany.map(([company, people]) => (
                      <CommandGroup key={company} heading={company}>
                        {people.map((authorizedEmployee) => (
                          <CommandItem
                            value={`ext-${authorizedEmployee.id} ${authorizedEmployee.employee_name}`}
                            key={authorizedEmployee.id}
                            onSelect={() =>
                              selectAuthorizedEmployee(authorizedEmployee)
                            }
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4 shrink-0",
                                `${authorizedEmployee.id}` ===
                                  authorizedEmployeeId
                                  ? "opacity-100"
                                  : "opacity-0",
                              )}
                            />
                            <span className="min-w-0 flex-1 wrap-anywhere">
                              {authorizedEmployee.employee_name}
                            </span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    ))}
                </CommandList>
                {hasOtherStations && (
                  <div className="border-t p-1.5">
                    <button
                      type="button"
                      onClick={() => setIncludeOtherStations((prev) => !prev)}
                      className="flex w-full items-center justify-center rounded-sm px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      {includeOtherStations
                        ? "Mostrar solo personal de esta sede"
                        : "Incluir personal de otras sedes"}
                    </button>
                  </div>
                )}
              </Command>
            );

            return (
              <FormItem className="w-full">
                <FieldLabel preventClick>
                  Solicitante <RequiredIndicator />
                </FieldLabel>
                <Popover
                  open={requesterOpen}
                  onOpenChange={(open) => {
                    setRequesterOpen(open);
                    if (!open) {
                      setEmployeeSearch("");
                      setIncludeOtherStations(false);
                    }
                  }}
                >
                  <PopoverTrigger asChild>
                    <Button
                      disabled={employeesLoading}
                      variant="outline"
                      role="combobox"
                      aria-expanded={requesterOpen}
                      className={cn(
                        requisitionTriggerClass,
                        !field.value && "text-muted-foreground",
                      )}
                    >
                      {selectedEmployee ? (
                        <span className="min-w-0 truncate">
                          {fullName(selectedEmployee)}
                        </span>
                      ) : selectedAuthorizedEmployee ? (
                        <span className="min-w-0 truncate">
                          {selectedAuthorizedEmployee.employee_name}
                          <span className="text-muted-foreground">
                            {" "}
                            · {selectedAuthorizedEmployee.from_company_name}
                          </span>
                        </span>
                      ) : (
                        <span className="min-w-0 truncate">
                          Seleccione al solicitante...
                        </span>
                      )}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    className="overflow-hidden p-0"
                    matchTriggerWidth
                  >
                    {requesterList}
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            );
          }}
        />

        {/* Priority - Searchable Select */}
        <FormField
          control={form.control}
          name="priority"
          render={({ field }) => (
            <FormItem className="w-full">
              <FieldLabel preventClick>
                Prioridad <RequiredIndicator />
              </FieldLabel>
              <PriorityChoice
                label="Prioridad de la requisición"
                value={field.value}
                onChange={(value) => form.setValue("priority", value)}
              />
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Aircraft - Searchable Select */}
        {showAircraftWorkOrder && (
          <FormField
            control={form.control}
            name="aircraft_id"
            render={({ field }) => {
              const selectedAircraft = aircrafts?.find(
                (a) => a.id.toString() === field.value,
              );
              return (
                <FormItem className="w-full">
                  <FieldLabel preventClick>
                    Aeronave <RequiredIndicator show={aircraftRequired} />
                  </FieldLabel>
                  <Popover
                    open={aircraftOpen}
                    onOpenChange={(open) => {
                      setAircraftOpen(open);
                      if (!open) setAircraftSearch?.("");
                    }}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        disabled={isAircraftsLoading}
                        variant="outline"
                        role="combobox"
                        aria-expanded={aircraftOpen}
                        className={cn(
                          requisitionTriggerClass,
                          !field.value && "text-muted-foreground",
                        )}
                      >
                        <span className="truncate">
                          {selectedAircraft
                            ? selectedAircraft.acronym
                            : aircraftPlaceholder}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="overflow-hidden p-0"
                      matchTriggerWidth
                    >
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder="Busque una aeronave..."
                          value={aircraftSearch}
                          onValueChange={setAircraftSearch}
                        />
                        <CommandList>
                          <CommandEmpty className="text-sm p-2 text-center text-muted-foreground">
                            {aircraftSearch
                              ? "No se ha encontrado ninguna aeronave."
                              : "Escriba para buscar..."}
                          </CommandEmpty>
                          <CommandGroup>
                            {filteredAircrafts?.map((aircraft) => (
                              <CommandItem
                                value={`${aircraft.id} ${aircraft.acronym}`}
                                key={aircraft.id}
                                onSelect={(currentValue: string) => {
                                  const id = currentValue.split(" ")[0];
                                  form.setValue("aircraft_id", id);
                                  setAircraftSearch?.("");
                                  setAircraftOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    aircraft.id.toString() === field.value
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                {aircraft.acronym}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
        )}

        {/* Work Order - Searchable Select that also accepts free text */}
        {showAircraftWorkOrder && (
          <FormField
            control={form.control}
            name="work_order_id"
            render={({ field }) => {
              const selectedWO = workOrders?.find(
                (wo) => wo.id.toString() === field.value,
              );
              const trimmedSearch = (workOrderSearch ?? "").trim();

              const selectWorkOrder = (wo: WorkOrder) => {
                form.setValue("work_order_id", wo.id.toString());
                form.setValue("work_order", undefined);
                form.clearErrors("work_order_id");
                setWorkOrderSearch?.("");
                setWorkOrderInputOpen(false);
              };

              // A diferencia del selector de aeronave, una orden que aún no está
              // registrada se puede dejar como texto libre (igual que en despacho).
              const selectFreeText = (value: string) => {
                form.setValue("work_order_id", undefined);
                form.setValue("work_order", value);
                form.clearErrors("work_order_id");
                setWorkOrderSearch?.("");
                setWorkOrderInputOpen(false);
              };

              return (
                <FormItem className="w-full">
                  <FieldLabel preventClick>
                    Ord. de Trabajo{" "}
                    <RequiredIndicator show={workOrderRequired} />
                  </FieldLabel>
                  <Popover
                    open={workOrderInputOpen}
                    onOpenChange={setWorkOrderInputOpen}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        disabled={isWorkOrdersLoading}
                        variant="outline"
                        role="combobox"
                        className={cn(
                          requisitionTriggerClass,
                          !selectedWO &&
                            !freeTextWorkOrder &&
                            "text-muted-foreground",
                        )}
                      >
                        <span className="truncate">
                          {selectedWO?.order_number ??
                            freeTextWorkOrder ??
                            "Opcional..."}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="overflow-hidden p-0"
                      matchTriggerWidth
                    >
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder="Busque una orden de trabajo..."
                          value={workOrderSearch}
                          onValueChange={(v) => setWorkOrderSearch?.(v)}
                        />
                        <CommandList>
                          <CommandEmpty className="text-sm p-2 text-center text-muted-foreground">
                            {isWorkOrdersLoading
                              ? "Cargando..."
                              : isWorkOrdersError
                                ? "No se pudieron cargar las órdenes de trabajo."
                                : trimmedSearch
                                  ? "No coincide con ninguna orden registrada."
                                  : "Escriba para buscar..."}
                          </CommandEmpty>
                          {/* Lets the typed value be kept verbatim when no order matches it. */}
                          {trimmedSearch &&
                            !workOrders?.some(
                              (wo) =>
                                wo.order_number.toLowerCase() ===
                                trimmedSearch.toLowerCase(),
                            ) && (
                              <CommandGroup>
                                <CommandItem
                                  value={`free-text ${trimmedSearch}`}
                                  onSelect={() => selectFreeText(trimmedSearch)}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      freeTextWorkOrder === trimmedSearch
                                        ? "opacity-100"
                                        : "opacity-0",
                                    )}
                                  />
                                  &quot;{trimmedSearch}&quot;
                                </CommandItem>
                              </CommandGroup>
                            )}
                          <CommandGroup>
                            {filteredWorkOrders?.map((wo) => (
                              <CommandItem
                                value={`${wo.id} ${wo.order_number}`}
                                key={wo.id}
                                onSelect={() => selectWorkOrder(wo)}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    wo.id.toString() === field.value
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                {wo.order_number}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
        )}

        {/* Department - Searchable Select */}
        {!showAircraftWorkOrder && (
          <FormField
            control={form.control}
            name="department_id"
            render={({ field }) => {
              const selectedDepartment = allDepartments.find(
                (d) => d.id.toString() === field.value,
              );
              return (
                <FormItem className="w-full">
                  <FieldLabel preventClick>Departamento</FieldLabel>
                  <Popover
                    open={departmentOpen}
                    onOpenChange={setDepartmentOpen}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        disabled={isDepartmentsLoading}
                        variant="outline"
                        role="combobox"
                        aria-expanded={departmentOpen}
                        className={cn(
                          requisitionTriggerClass,
                          !field.value && "text-muted-foreground",
                        )}
                      >
                        <span className="truncate">
                          {selectedDepartment
                            ? selectedDepartment.name
                            : "Opcional..."}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="overflow-hidden p-0"
                      matchTriggerWidth
                    >
                      <Command>
                        <CommandInput placeholder="Busque un departamento..." />
                        <CommandList>
                          <CommandEmpty className="text-sm p-2 text-center text-muted-foreground">
                            No se ha encontrado ningún departamento.
                          </CommandEmpty>
                          {field.value && (
                            <CommandGroup>
                              <CommandItem
                                value="clear"
                                onSelect={() => {
                                  form.setValue("department_id", undefined);
                                  setDepartmentOpen(false);
                                }}
                              >
                                Sin departamento
                              </CommandItem>
                            </CommandGroup>
                          )}
                          <CommandGroup>
                            {allDepartments.map((department) => (
                              <CommandItem
                                value={`${department.id} ${department.name}`}
                                key={department.id}
                                onSelect={(currentValue: string) => {
                                  const id = currentValue.split(" ")[0];
                                  form.setValue("department_id", id);
                                  setDepartmentOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    department.id.toString() === field.value
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                {department.name}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
        )}

        {/* Third Party - Searchable Select */}
        {!showAircraftWorkOrder && (
          <FormField
            control={form.control}
            name="third_party_id"
            render={({ field }) => {
              const selectedThirdParty = thirdParties?.find(
                (t) => t.id.toString() === field.value,
              );
              return (
                <FormItem className="w-full">
                  <FieldLabel preventClick>Tercero</FieldLabel>
                  <Popover
                    open={thirdPartyOpen}
                    onOpenChange={setThirdPartyOpen}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        disabled={isThirdPartiesLoading}
                        variant="outline"
                        role="combobox"
                        aria-expanded={thirdPartyOpen}
                        className={cn(
                          requisitionTriggerClass,
                          !field.value && "text-muted-foreground",
                        )}
                      >
                        <span className="truncate">
                          {selectedThirdParty
                            ? selectedThirdParty.name
                            : "Opcional..."}
                        </span>
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="overflow-hidden p-0"
                      matchTriggerWidth
                    >
                      <Command>
                        <CommandInput placeholder="Busque un tercero..." />
                        <CommandList>
                          <CommandEmpty className="text-sm p-2 text-center text-muted-foreground">
                            No se ha encontrado ningún tercero.
                          </CommandEmpty>
                          {field.value && (
                            <CommandGroup>
                              <CommandItem
                                value="clear"
                                onSelect={() => {
                                  form.setValue("third_party_id", undefined);
                                  setThirdPartyOpen(false);
                                }}
                              >
                                Sin tercero
                              </CommandItem>
                            </CommandGroup>
                          )}
                          <CommandGroup>
                            {thirdParties?.map((thirdParty) => (
                              <CommandItem
                                value={`${thirdParty.id} ${thirdParty.name}`}
                                key={thirdParty.id}
                                onSelect={(currentValue: string) => {
                                  const id = currentValue.split(" ")[0];
                                  form.setValue("third_party_id", id);
                                  setThirdPartyOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    thirdParty.id.toString() === field.value
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                {thirdParty.name}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
        )}
      </div>
    </RequisitionSection>
  );
}
