"use client";

import { CalendarClock, CopyCheck, FileText, Folder, Tags, X } from "lucide-react";
import { fieldClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { OptionCombobox } from "@/components/forms/general/OptionCombobox";
import {
  PanelSection,
  PanelStaticLabel,
  SwitchRow,
} from "@/components/forms/PanelSection";
import { DateField } from "@/components/misc/DateField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { SelectOption, UploadItem } from "./upload-types";

export interface UploadItemFieldsSharedProps {
  saving: boolean;
  defaultDepartmentId: string;
  departmentLocked: boolean;
  departmentOptions: SelectOption[];
  departmentsPending: boolean;
  categoryOptions: SelectOption[];
  categoriesPending: boolean;
  foldersCount: number;
  folderOptions: SelectOption[];
  onPatch: (id: string, patch: Partial<UploadItem>) => void;
  onApplyClassificationToOthers: (source: UploadItem) => void;
}

interface UploadItemFieldsProps extends UploadItemFieldsSharedProps {
  item: UploadItem;
  inAccordion: boolean;
}

export function UploadItemFields({
  item,
  inAccordion,
  saving,
  defaultDepartmentId,
  departmentLocked,
  departmentOptions,
  departmentsPending,
  categoryOptions,
  categoriesPending,
  foldersCount,
  folderOptions,
  onPatch,
  onApplyClassificationToOthers,
}: UploadItemFieldsProps) {
  const locked = saving || item.status === "done";
  const selectedDept = item.chosenDepartmentId ?? defaultDepartmentId;
  const hasCategory = item.creatingCategory
    ? item.newCategoryName.trim() !== ""
    : item.categoryId !== "";

  return (
    <div className="space-y-4">
      <PanelSection icon={FileText} title="Datos del documento" compact>
        <div className="space-y-4">
          <div data-tour={!inAccordion ? "biblioteca-upload-name" : undefined}>
            <PanelStaticLabel>Nombre del documento *</PanelStaticLabel>
            <Input
              value={item.title}
              onChange={(event) => {
                const value = event.target.value;
                onPatch(item.id, {
                  title: value,
                  titleTouched: value.trim() !== "",
                });
              }}
              placeholder="Ej. Manual de mantenimiento 2026"
              maxLength={255}
              disabled={locked}
              className={fieldClass}
            />
          </div>

          <div
            data-tour={!inAccordion ? "biblioteca-upload-version" : undefined}
          >
            <PanelStaticLabel>Etiqueta de versión</PanelStaticLabel>
            <Input
              value={item.versionLabel}
              onChange={(event) =>
                onPatch(item.id, { versionLabel: event.target.value })
              }
              placeholder="Ej. Rev A, Borrador, Final"
              maxLength={100}
              disabled={locked}
              className={fieldClass}
            />
          </div>
        </div>
      </PanelSection>

      <PanelSection
        icon={Tags}
        title="Clasificación"
        compact
        action={
          inAccordion && !locked && hasCategory ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onApplyClassificationToOthers(item)}
              className="h-7 gap-1 px-2 text-xs text-primary hover:text-primary"
            >
              <CopyCheck className="size-3.5" />
              Aplicar a todos
            </Button>
          ) : undefined
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div data-tour={!inAccordion ? "biblioteca-upload-depto" : undefined}>
            <PanelStaticLabel>Departamento *</PanelStaticLabel>
            <OptionCombobox
              value={selectedDept}
              onChange={(val) => onPatch(item.id, { chosenDepartmentId: val })}
              options={departmentOptions}
              placeholder="Seleccione..."
              loading={departmentsPending}
              disabled={departmentLocked || locked}
            />
          </div>

          <div
            data-tour={!inAccordion ? "biblioteca-upload-categoria" : undefined}
          >
            <PanelStaticLabel>Categoría *</PanelStaticLabel>
            {item.creatingCategory ? (
              <div className="space-y-1.5">
                <Input
                  value={item.newCategoryName}
                  onChange={(event) =>
                    onPatch(item.id, {
                      newCategoryName: event.target.value,
                    })
                  }
                  placeholder="Nombre de la categoría"
                  maxLength={100}
                  autoFocus
                  disabled={locked}
                  className={fieldClass}
                />
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  disabled={locked}
                  className="h-auto p-0 text-[13px]"
                  onClick={() => onPatch(item.id, { creatingCategory: false })}
                >
                  Elegir una existente
                </Button>
              </div>
            ) : (
              <OptionCombobox
                value={item.categoryId}
                onChange={(val) => onPatch(item.id, { categoryId: val })}
                options={categoryOptions}
                placeholder="Seleccione..."
                searchPlaceholder="Buscar categoría..."
                loading={categoriesPending}
                createLabel="Nueva categoría"
                onCreate={() => onPatch(item.id, { creatingCategory: true })}
                disabled={locked}
              />
            )}
          </div>
        </div>

        {(foldersCount > 0 || item.relativeFolder !== "") && (
          <div
            className="mt-4 space-y-2"
            data-tour={!inAccordion ? "biblioteca-upload-carpeta" : undefined}
          >
            {foldersCount > 0 && (
              <div>
                <PanelStaticLabel>
                  {item.relativeFolder ? "Carpeta base" : "Carpeta destino"}
                </PanelStaticLabel>
                <OptionCombobox
                  value={item.folderPath}
                  onChange={(val) => onPatch(item.id, { folderPath: val })}
                  options={folderOptions}
                  searchPlaceholder="Buscar carpeta..."
                  disabled={locked}
                />
              </div>
            )}

            {item.relativeFolder !== "" && (
              <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
                <div className="flex min-w-0 items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Folder className="size-3.5 shrink-0 text-primary" />
                  <span className="truncate">
                    Subcarpeta:{" "}
                    <span className="font-medium">
                      {item.relativeFolder.replace(/\//g, " / ")}
                    </span>
                  </span>
                </div>
                {!locked && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() =>
                          onPatch(item.id, { relativeFolder: "" })
                        }
                        aria-label="Quitar subcarpeta automática"
                        className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <X className="size-3.5" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      Guardar directo en la carpeta base sin subcarpeta
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>
            )}
          </div>
        )}
      </PanelSection>

      <PanelSection icon={CalendarClock} title="Vigencia" compact>
        <div
          className="space-y-4"
          data-tour={!inAccordion ? "biblioteca-upload-vigencia" : undefined}
        >
          <SwitchRow
            id={`library-upload-expiry-${item.id}`}
            checked={item.hasExpiry}
            onCheckedChange={(checked) =>
              onPatch(item.id, {
                hasExpiry: checked,
                expirationDate: checked ? item.expirationDate : "",
              })
            }
            label="El documento vence"
            description="Si no vence, queda registrado como permanente."
            disabled={locked}
          />

          {item.hasExpiry && (
            <div>
              <PanelStaticLabel>Fecha de vencimiento *</PanelStaticLabel>
              <DateField
                value={item.expirationDate}
                onChange={(val) => onPatch(item.id, { expirationDate: val })}
                disabled={locked}
              />
            </div>
          )}
        </div>
      </PanelSection>
    </div>
  );
}
