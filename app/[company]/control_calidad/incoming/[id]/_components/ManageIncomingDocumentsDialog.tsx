"use client";

import {
  buildDocumentSelectionFromArticle,
  isDocumentSelectionDirty,
  useUploadArticleDocuments,
  type ArticleDocumentSelection,
} from "@/actions/mantenimiento/almacen/inventario/articulos/actions";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { ArticleFormShell } from "@/components/forms/mantenimiento/almacen/articulos/ArticleFormShell";
import { hintClass } from "@/components/forms/mantenimiento/almacen/_components/form-theme";
import { PanelSection } from "@/components/forms/PanelSection";
import ArticleDocumentsSelector from "@/components/misc/ArticleDocumentsSelector";
import { Dialog } from "@/components/ui/dialog";
import { useCompanyStore } from "@/stores/CompanyStore";
import type { ArticleDocumentRequirementSummary } from "@/types";
import { FileText, FolderOpen, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

/**
 * Documentos del artículo desde la inspección: agregar los que se esperan,
 * consignar un archivo o la constancia física, y reemplazar uno ya cargado.
 *
 * No quita lo que ya está registrado: un documento exigido lo declaró otra
 * área (compras o almacén) y Control de Calidad lo completa o lo reemplaza,
 * no lo borra.
 */
export function ManageIncomingDocumentsDialog({
  article,
  open,
  onOpenChange,
}: {
  article: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <FormDialogContent
        icon={FolderOpen}
        tone="amber"
        title="Documentos del artículo"
        description="Agregue los documentos que se esperan, adjunte archivos o reemplace los que ya están cargados."
        className="sm:max-w-xl"
      >
        {open && (
          <ManageIncomingDocumentsForm
            article={article}
            onClose={() => onOpenChange(false)}
          />
        )}
      </FormDialogContent>
    </Dialog>
  );
}

function ManageIncomingDocumentsForm({
  article,
  onClose,
}: {
  article: any;
  onClose: () => void;
}) {
  const { selectedCompany } = useCompanyStore();
  const { uploadArticleDocuments } = useUploadArticleDocuments();

  const requirements: ArticleDocumentRequirementSummary[] =
    article?.document_requirements ?? [];

  // Se fijan al abrir: si la ficha se refresca mientras se elige un archivo,
  // lo que se compara y lo que no se puede quitar sigue siendo lo mismo.
  const [initial] = useState(() => buildDocumentSelectionFromArticle(article));
  const [lockedTypeIds] = useState(() =>
    requirements
      .map((req) => req.document_type?.id)
      .filter((id): id is number => typeof id === "number"),
  );
  const [documents, setDocuments] =
    useState<ArticleDocumentSelection[]>(initial);

  const busy = uploadArticleDocuments.isPending;
  const dirty = isDocumentSelectionDirty(documents, initial);

  // Reemplazar sin elegir con qué dejaría el guardado sin efecto.
  const incompleteReplacement = documents.some(
    (doc) => doc.replaceDocumentId && !doc.file && !doc.isPhysical,
  );

  const canSave = dirty && !incompleteReplacement && !busy;

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (!selectedCompany?.slug || !canSave) return;

    try {
      await uploadArticleDocuments.mutateAsync({
        company: selectedCompany.slug,
        articleId: Number(article.id),
        documents,
      });
    } catch {
      // El hook ya avisó del error; el diálogo se queda abierto para reintentar.
      return;
    }

    toast.success("¡Documentos guardados!", {
      description: "La documentación del artículo quedó actualizada.",
    });
    onClose();
  };

  return (
    <ArticleFormShell
      busy={busy}
      canSave={canSave}
      isEditing
      submitLabel="Guardar documentos"
      submitIcon={<Upload />}
      onCancel={onClose}
      onSubmit={onSubmit}
    >
      <PanelSection
        icon={FileText}
        title="Documentación"
        hint="Los que ya están registrados no se pueden quitar desde aquí."
      >
        <ArticleDocumentsSelector
          value={documents}
          onChange={setDocuments}
          disabled={busy}
          consignedRequirements={requirements}
          lockedTypeIds={lockedTypeIds}
        />
        {incompleteReplacement && (
          <p className={`${hintClass} mt-3 text-destructive`}>
            Elija el archivo que reemplazará al documento actual, o cancele el
            reemplazo.
          </p>
        )}
      </PanelSection>
    </ArticleFormShell>
  );
}
