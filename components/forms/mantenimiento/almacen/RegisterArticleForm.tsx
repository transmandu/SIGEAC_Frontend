"use client";

import { useMemo } from "react";
import { AlertTriangle, Info, Lock } from "lucide-react";

import { useResettingState } from "@/hooks/useResettingState";

import { ArticleCategoryPicker } from "./articulos/ArticleCategoryPicker";
import {
  AERONAUTICAL_CATEGORIES,
  CATEGORY_LABELS,
  buildConvertedInitialData,
  computeCategoryChangeLosses,
  getConsumableSplitInfo,
} from "./articulos/category-change";
import ConsumableArticleForm from "./articulos/ConsumableArticleForm";
import PartComponentArticleForm from "./articulos/PartComponentArticleForm";
import ToolArticleForm from "./articulos/ToolArticleForm";

// El tipo vive con los formularios que lo consumen; aquí solo se
// reexporta para no romper a quien lo importaba desde este módulo.
import type { EditingArticle } from "./articulos/types";
export type { EditingArticle };

interface IRegisterArticleProps {
  isEditing?: boolean;
  initialData?: EditingArticle;
  category?: string;
  /** Al editar: reemplaza la redirección post-guardado (útil dentro de diálogos). */
  onEditSuccess?: () => void;
  /**
   * Reemplaza el retroceso en el historial del botón Cancelar. Dentro de un
   * diálogo hay que pasar su cierre: no hay página que abandonar, y retroceder
   * saca al usuario de su módulo.
   */
  onCancel?: () => void;
  /**
   * Rótulo del botón de guardado. El formulario se reutiliza desde flujos que
   * no son "ingresar al almacén" (corregir un artículo en cuarentena, editar
   * uno en tránsito), donde el texto por defecto describe algo que no ocurre.
   */
  submitLabel?: string;
  /**
   * Oculta el bloque de acciones del formulario y notifica su estado. Lo usan
   * los flujos que lo embeben en un diálogo y montan el botón en el footer,
   * fuera del área que se desplaza; el submit se dispara por `requestSubmit()`.
   */
  onStateChange?: (state: { busy: boolean; canSave: boolean }) => void;
  /**
   * Pide confirmar en una vista previa antes de guardar. Solo lo activa la
   * edición formal del artículo (gestión de inventario); los flujos que
   * corrigen un aspecto puntual ya traen su propia confirmación.
   */
  showPreview?: boolean;
}

/**
 * Elige el formulario según la categoría del artículo que se edita.
 *
 * Solo sirve a la edición: la creación entra por recepción administrativa. El
 * título lo pone el contexto que lo monta —página o diálogo—, que es quien sabe
 * si el usuario está corrigiendo una cuarentena o un artículo en tránsito.
 */
const RegisterArticleForm = ({
  isEditing = false,
  initialData,
  onEditSuccess,
  onCancel,
  submitLabel,
  onStateChange,
  showPreview,
}: IRegisterArticleProps) => {
  const originalCategory =
    initialData?.batch?.category?.toUpperCase() ?? "COMPONENT";

  const [selectedCategory, setSelectedCategory] = useResettingState(
    () => originalCategory,
    [initialData?.id, originalCategory],
  );

  const categoryChange = initialData?.category_change;
  const showCategoryPicker = Boolean(
    isEditing && initialData && categoryChange?.can_manage,
  );
  const isCategoryChanging =
    showCategoryPicker &&
    Boolean(categoryChange?.allowed) &&
    selectedCategory !== originalCategory;

  const convertedInitialData = useMemo(() => {
    if (!initialData || !isCategoryChanging) return initialData;
    return buildConvertedInitialData(
      initialData,
      originalCategory,
      selectedCategory,
    );
  }, [initialData, isCategoryChanging, originalCategory, selectedCategory]);

  const lostFields = useMemo(() => {
    if (!initialData || !isCategoryChanging) return [];
    return computeCategoryChangeLosses(
      initialData,
      originalCategory,
      selectedCategory,
    );
  }, [initialData, isCategoryChanging, originalCategory, selectedCategory]);

  const splitInfo = useMemo(() => {
    if (!initialData || !isCategoryChanging) {
      return { isFractional: false, rawQuantity: 1, splitCount: 1 };
    }
    return getConsumableSplitInfo(
      initialData,
      originalCategory,
      selectedCategory,
    );
  }, [initialData, isCategoryChanging, originalCategory, selectedCategory]);

  const splitBlockedReason =
    isCategoryChanging && !splitInfo.isFractional && splitInfo.splitCount > 1
      ? (categoryChange?.split_blocked_reason ?? null)
      : null;

  const isSplitBlocked = Boolean(splitBlockedReason);

  const sharedBatchCount = categoryChange?.batch_other_articles_count ?? 0;

  const activeCategory = isCategoryChanging
    ? selectedCategory
    : originalCategory;

  const shared = {
    isEditing,
    initialData: convertedInitialData,
    onEditSuccess,
    onCancel,
    submitLabel,
    onStateChange,
    showPreview,
    targetCategory: isCategoryChanging ? selectedCategory : undefined,
    requiredSerialCount:
      isCategoryChanging &&
      !splitInfo.isFractional &&
      !isSplitBlocked &&
      splitInfo.splitCount > 1
        ? splitInfo.splitCount
        : undefined,
    categoryChangeBlocked:
      isCategoryChanging && (splitInfo.isFractional || isSplitBlocked),
  };

  const formKey = `${initialData?.id ?? "new"}-${activeCategory}`;

  const renderForm = () => {
    if (activeCategory === "CONSUMABLE") {
      return <ConsumableArticleForm key={formKey} {...shared} />;
    }
    if (activeCategory === "TOOL") {
      return <ToolArticleForm key={formKey} {...shared} />;
    }

    return (
      <PartComponentArticleForm
        key={formKey}
        category={activeCategory === "PART" ? "PART" : "COMPONENT"}
        {...shared}
      />
    );
  };

  if (!showCategoryPicker) {
    return renderForm();
  }

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <ArticleCategoryPicker
          value={activeCategory}
          onChange={setSelectedCategory}
          options={AERONAUTICAL_CATEGORIES}
          disabled={!categoryChange?.allowed}
          label="Tipo de artículo"
        />

        {!categoryChange?.allowed && categoryChange?.blocked_reason && (
          <div className="flex items-start gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{categoryChange.blocked_reason}</span>
          </div>
        )}

        {isCategoryChanging && splitInfo.isFractional && (
          <div className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Este consumible tiene una cantidad fraccionaria (
              {splitInfo.rawQuantity}). Ajuste primero la cantidad a un número
              entero antes de cambiarlo a{" "}
              {CATEGORY_LABELS[selectedCategory] ?? selectedCategory}.
            </span>
          </div>
        )}

        {isCategoryChanging && splitBlockedReason && (
          <div className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{splitBlockedReason}</span>
          </div>
        )}

        {isCategoryChanging &&
          !splitInfo.isFractional &&
          !isSplitBlocked &&
          splitInfo.splitCount > 1 && (
            <div className="flex items-start gap-2.5 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3.5 py-2.5 text-xs text-blue-900 dark:text-blue-200">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <span>
                Este consumible tiene{" "}
                <strong>{splitInfo.splitCount} unidades</strong>. Al guardar se
                dividirá en {splitInfo.splitCount} artículos individuales y debe
                ingresar{" "}
                <strong>{splitInfo.splitCount} seriales distintos</strong> (uno
                por cada unidad). Luego podrá editar cada artículo por separado
                si difieren en otros datos.
              </span>
            </div>
          )}

        {isCategoryChanging && lostFields.length > 0 && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1">
              <p className="font-medium">
                Al guardar el cambio de{" "}
                {CATEGORY_LABELS[originalCategory] ?? originalCategory} a{" "}
                {CATEGORY_LABELS[selectedCategory] ?? selectedCategory}, se
                eliminarán los siguientes datos exclusivos del tipo anterior:
              </p>
              <p className="text-amber-800/90 dark:text-amber-200/90">
                {lostFields.join(", ")}.
              </p>
            </div>
          </div>
        )}

        {isCategoryChanging && sharedBatchCount > 0 && (
          <div className="flex items-start gap-2.5 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3.5 py-2.5 text-xs text-blue-900 dark:text-blue-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <span>
              El renglón actual («{initialData?.batch?.name}») tiene{" "}
              {sharedBatchCount === 1
                ? "1 otro artículo"
                : `${sharedBatchCount} otros artículos`}{" "}
              en {CATEGORY_LABELS[originalCategory] ?? originalCategory}. Al
              guardar se creará o reutilizará un renglón con el mismo nombre en{" "}
              {CATEGORY_LABELS[selectedCategory] ?? selectedCategory} sin
              afectar a los demás artículos.
            </span>
          </div>
        )}
      </div>

      {renderForm()}
    </div>
  );
};

export default RegisterArticleForm;
