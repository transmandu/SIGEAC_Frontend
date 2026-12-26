"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useCompanyStore } from "@/stores/CompanyStore";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertOctagon,
  ClipboardCheck,
  ClipboardX,
  Trash2,
  FileCheck2,
  FileDown,
  FileUp,
  PackagePlus,
} from "lucide-react";
import QuoteDropdownDialogs from "@/components/dialogs/mantenimiento/compras/QuoteDropdownDialogs";
import type { Quote } from "@/types/purchase";
import DownloadQuotePdfDialog from "@/components/dialogs/mantenimiento/compras/DownloadQuotePdfDialog";
import SignedQuoteDocumentDialog from "@/components/dialogs/mantenimiento/compras/SignedQuoteDocumentDialog";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import PurchaseOrderLinkButton from "@/components/dropdowns/mantenimiento/compras/PurchaseOrderLinkButton";
import CreateComplementaryQuoteDialog from "./CreateComplementaryQuoteDialog";

/* =========================
   STYLES
========================= */

const iconBase =
  "size-[20px] transition-all duration-200 ease-out group-hover:scale-110";

const itemBase =
  "group relative flex items-center justify-center size-11 rounded-xl transition-all duration-200 " +
  "hover:bg-muted/60 hover:shadow-xs active:scale-95 " +
  "border border-transparent hover:border-border/40";

const toolbar =
  "flex items-center gap-1.5 px-2 py-1 rounded-xl " +
  "bg-muted/30 border border-border/40 shadow-xs backdrop-blur-md " +
  "flex-wrap sm:flex-nowrap";

export default function QuoteActions({
  quote,
  onSuccessUpdate,
}: {
  quote: Quote;
  onSuccessUpdate?: () => Promise<any>;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const { selectedCompany } = useCompanyStore();

  const [openApprove, setOpenApprove] = useState(false);
  const [openReject, setOpenReject] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [openCascadeDelete, setOpenCascadeDelete] = useState(false);
  const [openPdf, setOpenPdf] = useState(false);
  const [openSigned, setOpenSigned] = useState(false);
  const [openComplementary, setOpenComplementary] = useState(false);
  const timeZone = useCompanyTimezone();

  const status = quote.status;

  const isApproved = status === "APPROVED";
  const isRejected = status === "REJECTED";
  const isPending = status === "PENDING";

  const canAct = isPending;
  const canDelete = !isApproved;
  const isSuperUser = (user?.roles?.map((role) => role.name) || []).includes(
    "SUPERUSER",
  );

  // Cotización complementaria: solo sobre una original APROBADA con
  // artículos generales cotizados. Registra la diferencia entre lo comprado
  // realmente y lo amparado, sin editar los documentos ya pagados.
  const canCreateComplementary =
    isApproved &&
    !quote.parent_quote_order &&
    (quote.general_article_quote_order ?? []).some((i) => !i.is_not_quoted);

  const shouldFetchPO = isApproved && !!selectedCompany?.slug && !!quote.id;

  if (!selectedCompany) return null;

  return (
    <TooltipProvider delayDuration={120}>
      <div className={toolbar}>
        {/* APPROVE */}
        {canAct && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpenApprove(true)}
                className={`${itemBase} text-emerald-600 dark:text-emerald-400`}
              >
                <ClipboardCheck className={iconBase} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Aprobar cotización</TooltipContent>
          </Tooltip>
        )}

        {/* REJECT */}
        {canAct && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpenReject(true)}
                className={`${itemBase} text-orange-600 dark:text-orange-400`}
              >
                <ClipboardX className={iconBase} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Rechazar cotización</TooltipContent>
          </Tooltip>
        )}

        {/* FORMATO PARA FIRMA */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setOpenPdf(true)}
              className={`${itemBase} text-blue-600 dark:text-blue-400`}
            >
              <FileDown className={iconBase} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">Descargar formato</TooltipContent>
        </Tooltip>

        {/* DOCUMENTO FIRMADO */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setOpenSigned(true)}
              className={`${itemBase} ${quote.signed_document ? "text-emerald-600 dark:text-emerald-400" : "text-slate-600 dark:text-slate-400"}`}
            >
              {quote.signed_document ? (
                <FileCheck2 className={iconBase} />
              ) : (
                <FileUp className={iconBase} />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            {quote.signed_document
              ? "Ver / reemplazar documento firmado"
              : "Cargar documento firmado"}
          </TooltipContent>
        </Tooltip>

        {/* DELETE */}
        {canDelete && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpenDelete(true)}
                className={`${itemBase} text-red-600 dark:text-red-400`}
              >
                <Trash2 className={iconBase} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Eliminar cotización</TooltipContent>
          </Tooltip>
        )}

        {/* COMPLEMENTARY QUOTE */}
        {canCreateComplementary && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpenComplementary(true)}
                className={`${itemBase} text-violet-600 dark:text-violet-400`}
              >
                <PackagePlus className={iconBase} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              Crear cotización complementaria (diferencia comprada aún no
              registrada)
            </TooltipContent>
          </Tooltip>
        )}

        {/* CASCADE DELETE (SUPERUSER) */}
        {isSuperUser && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpenCascadeDelete(true)}
                className={`${itemBase} text-red-700 dark:text-red-400`}
              >
                <AlertOctagon className={iconBase} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Eliminar en cascada (SuperUser)</TooltipContent>
          </Tooltip>
        )}

        {/* PO LINK */}
        {isApproved && selectedCompany?.slug && (
          <PurchaseOrderLinkButton
            company={selectedCompany.slug}
            quoteId={quote.id}
            enabled={shouldFetchPO}
            className={itemBase}
            iconClassName={iconBase}
          />
        )}

        {/* DIALOGS */}
        <DownloadQuotePdfDialog
          quote={quote}
          open={openPdf}
          onOpenChange={setOpenPdf}
        />
        <SignedQuoteDocumentDialog
          quote={quote}
          open={openSigned}
          onOpenChange={setOpenSigned}
          timeZone={timeZone}
        />

        <QuoteDropdownDialogs
          quote={quote}
          openApprove={openApprove}
          setOpenApprove={setOpenApprove}
          openReject={openReject}
          setOpenReject={setOpenReject}
          openDelete={openDelete}
          setOpenDelete={setOpenDelete}
          openCascadeDelete={openCascadeDelete}
          setOpenCascadeDelete={setOpenCascadeDelete}
          onSuccessUpdate={onSuccessUpdate}
          onSuccessDelete={() => {
            router.push(
              `/${selectedCompany.slug}/compras/cotizaciones_generales`,
            );
            router.refresh();
          }}
        />

        <CreateComplementaryQuoteDialog
          key={openComplementary ? "open" : "closed"}
          quote={quote}
          company={selectedCompany.slug}
          open={openComplementary}
          onOpenChange={setOpenComplementary}
          onSuccess={onSuccessUpdate}
        />
      </div>
    </TooltipProvider>
  );
}
