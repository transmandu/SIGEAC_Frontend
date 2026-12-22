import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import ArticleDocumentsDialog from "@/components/misc/ArticleDocumentsDialog";
import { Button } from "@/components/ui/button";
import type { CheckingScope } from "@/hooks/mantenimiento/almacen/inventario/useCheckingArticles";
import { useCompanyStore } from "@/stores/CompanyStore";
import {
  BadgeCheck,
  FileText,
  MoreHorizontal,
  SquarePen,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApproveArticlesDialog } from "./ApproveArticlesDialog";
import { RejectArticleDialog } from "./RejectArticleDialog";

const CheckingArticleDropdownActions = ({
  id,
  partNumber,
  scope,
  canApprove,
  hasDocumentation,
}: {
  id: number;
  partNumber: string;
  scope: CheckingScope;
  /** Un artículo ya aprobado por ingeniería no se vuelve a aprobar. */
  canApprove: boolean;
  /** Si el artículo declara o tiene documentación consignada, se ofrece verla. */
  hasDocumentation?: boolean;
}) => {
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [documentsOpen, setDocumentsOpen] = useState(false);
  const router = useRouter();
  const { selectedCompany } = useCompanyStore();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Abrir menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            className="cursor-pointer gap-2"
            onClick={() =>
              router.push(
                `/${selectedCompany?.slug}/ingenieria/confirmar_inventario/editar_articulo/${id}`,
              )
            }
          >
            <SquarePen className="size-4" />
            Editar
          </DropdownMenuItem>
          {hasDocumentation && (
            <DropdownMenuItem
              className="cursor-pointer gap-2"
              onSelect={() => setDocumentsOpen(true)}
            >
              <FileText className="size-4" />
              Ver documentación
            </DropdownMenuItem>
          )}
          {canApprove && (
            <DropdownMenuItem
              className="cursor-pointer gap-2"
              onClick={() => setApproveOpen(true)}
            >
              <BadgeCheck className="size-4 text-green-600/80" />
              Aprobar
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="cursor-pointer gap-2 text-red-600 focus:text-red-600"
            onClick={() => setRejectOpen(true)}
          >
            <Trash2 className="size-4" />
            Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {hasDocumentation && (
        <ArticleDocumentsDialog
          articleId={id}
          partNumber={partNumber}
          open={documentsOpen}
          onOpenChange={setDocumentsOpen}
        />
      )}
      <ApproveArticlesDialog
        open={approveOpen}
        onOpenChange={setApproveOpen}
        ids={[id]}
        scope={scope}
      />
      <RejectArticleDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        articleId={id}
        partNumber={partNumber}
      />
    </>
  );
};

export default CheckingArticleDropdownActions;
