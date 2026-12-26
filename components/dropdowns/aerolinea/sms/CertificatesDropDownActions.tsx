"use client";

import { useState } from "react";
import { Eye, FileCheck2, Pencil, Trash2 } from "lucide-react";

import { useDeleteSMSCertificate } from "@/actions/sms/certificates/actions";
import { CoursesRowActions } from "@/app/[company]/general/cursos/_components/CoursesRowActions";
import { type CertificateColumn } from "@/app/[company]/general/cursos/certificados/columns";
import { ConfirmDeleteDialog } from "@/components/dialogs/shared/ConfirmDeleteDialog";
import { FormDialogContent } from "@/components/dialogs/shared/FormDialogContent";
import { PdfEndpointPreviewDialog } from "@/components/dialogs/shared/PdfEndpointPreviewDialog";
import EditCertificateForm from "@/components/forms/general/EditCertificateForm";
import { Dialog } from "@/components/ui/dialog";
import { useCanManageCourses } from "@/hooks/helpers/useCanManageCourses";
import { fullName } from "@/lib/person-name";

interface CertificatesDropDownActionsProps {
  certificate: CertificateColumn;
  companySlug: string;
}

function encodeBase64Url(value: string): string {
  try {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  } catch {
    return "";
  }
}

const CertificatesDropDownActions = ({
  certificate,
  companySlug,
}: CertificatesDropDownActionsProps) => {
  const canManage = useCanManageCourses();
  const [openDelete, setOpenDelete] = useState(false);
  const [openEdit, setOpenEdit] = useState(false);
  const [openPdf, setOpenPdf] = useState(false);

  const { mutateAsync: deleteCertificate, isPending } =
    useDeleteSMSCertificate();

  const encodedPath = certificate.document
    ? encodeBase64Url(certificate.document)
    : "";

  const serveEndpoint =
    companySlug && encodedPath
      ? `/${companySlug}/sms/certificates/serve/${encodedPath}`
      : "";

  const baseFileName =
    certificate.document
      ?.split("/")
      .pop()
      ?.replace(/\.[^.]+$/, "") ?? `certificado_${certificate.id}`;

  const fileExtension =
    certificate.document?.split(".").pop()?.toLowerCase() ?? "pdf";

  const handleDelete = async () => {
    await deleteCertificate({
      id: certificate.id,
      company: companySlug,
    });
    setOpenDelete(false);
  };

  return (
    <>
      <div data-tour="cert-actions">
        <CoursesRowActions
          label={`Acciones del certificado ${certificate.course?.name ?? ""}`}
          actions={[
            {
              label: "Ver archivo",
              icon: Eye,
              tone: "blue",
              hidden: !serveEndpoint,
              onSelect: () => setOpenPdf(true),
            },
            {
              label: "Editar certificado",
              icon: Pencil,
              tone: "blue",
              hidden: !canManage,
              onSelect: () => setOpenEdit(true),
            },
            {
              label: "Eliminar certificado",
              icon: Trash2,
              tone: "red",
              hidden: !canManage,
              onSelect: () => setOpenDelete(true),
            },
          ]}
        />
      </div>

      {canManage && (
        <>
          <Dialog open={openEdit} onOpenChange={setOpenEdit}>
            <FormDialogContent
              icon={FileCheck2}
              title="Editar certificado"
              description="Actualice los datos o reemplace el archivo del certificado."
              className="sm:max-w-lg"
            >
              {openEdit && (
                <EditCertificateForm
                  certificate={certificate}
                  onClose={() => setOpenEdit(false)}
                />
              )}
            </FormDialogContent>
          </Dialog>

          <ConfirmDeleteDialog
            open={openDelete}
            onOpenChange={setOpenDelete}
            title="Eliminar certificado"
            entityName={`${certificate.course?.name ?? "Certificado"} — ${
              certificate.employee ? fullName(certificate.employee) : ""
            }`}
            warning="Esta acción es irreversible y eliminará el archivo asociado."
            isPending={isPending}
            onConfirm={handleDelete}
          />
        </>
      )}

      {serveEndpoint && (
        <PdfEndpointPreviewDialog
          open={openPdf}
          onOpenChange={setOpenPdf}
          endpoint={serveEndpoint}
          fileName={baseFileName}
          fileExtension={fileExtension}
          title="Vista previa del certificado"
          description="Revise el certificado antes de descargarlo."
        />
      )}
    </>
  );
};

export default CertificatesDropDownActions;
