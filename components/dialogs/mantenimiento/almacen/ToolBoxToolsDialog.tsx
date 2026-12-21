"use client";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { ToolArticle } from "@/types";
import {
  INDIVIDUAL_STATUS_LABEL,
  type ToolBoxIndividual,
  type ToolHolder,
} from "@/types/general-article-individual";
import { useCompanyTimezone } from "@/hooks/general/useCompanyTimezone";
import { formatInstant } from "@/lib/date";
import { statusDisplay } from "@/lib/warehouse/statuses";
import Image from "next/image";
import { Button } from "@/components/ui/button";

interface DialogProps {
  tools?: {
    article: ToolArticle;
    serial: string;
    holder?: ToolHolder | null;
  }[];
  /** Herramientas de ferretería identificadas que guarda la caja. */
  individuals?: ToolBoxIndividual[];
  name: string;
}

function HolderDetails({
  holder,
  timeZone,
}: {
  holder?: ToolHolder | null;
  timeZone: string;
}) {
  if (!holder) return null;

  const when = holder.date
    ? formatInstant(holder.date, timeZone, "dateTime")
    : null;

  return (
    <div className="mt-1 rounded-md border bg-muted/40 px-2.5 py-1.5 text-center text-xs text-muted-foreground">
      {holder.who && (
        <p>
          Entregada a:{" "}
          <span className="font-medium text-foreground">{holder.who}</span>
          {holder.destination && ` · ${holder.destination}`}
        </p>
      )}
      {!holder.who && holder.destination && (
        <p>
          Destino:{" "}
          <span className="font-medium text-foreground">
            {holder.destination}
          </span>
        </p>
      )}
      {(when || holder.request_number) && (
        <p className="tabular-nums">
          {when && <>Desde: {when}</>}
          {when && holder.request_number && " · "}
          {holder.request_number && (
            <>
              Despacho:{" "}
              <span className="font-medium text-foreground">
                {holder.request_number}
              </span>
            </>
          )}
        </p>
      )}
    </div>
  );
}

const ToolBoxToolsDialog = ({ tools, individuals, name }: DialogProps) => {
  const timeZone = useCompanyTimezone();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Ver Herramientas</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-hidden">
        <div className="mx-auto flex max-h-[calc(90dvh-3rem)] min-h-0 w-full max-w-md flex-col">
          <DialogHeader className="flex shrink-0 flex-row justify-between items-center">
            <div className="flex flex-col gap-1">
              <DialogTitle>Herramientas para: {name}</DialogTitle>
              <DialogDescription>
                Aquí puede ver las herramientas para:{" "}
                <span className="italic font-bold">
                  {name.toLocaleLowerCase()}
                </span>
                .
              </DialogDescription>
            </div>
            <Image
              src={"/LOGO_TRD.png"}
              className="w-17.5 h-17.5"
              width={70}
              height={70}
              alt="logo"
            />
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <div className="flex flex-col gap-2">
              {tools?.map((tool, index) => (
                <div
                  key={tool.article.id ?? `${tool.serial}-${index}`}
                  className="flex flex-col items-center"
                >
                  <h1 className="text-lg font-bold">
                    {tool.article.batches?.name}
                  </h1>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <p className="text-muted-foreground italic cursor-pointer hover:text-black">
                          PN: {tool.article.part_number} - {tool.article.serial}
                          {tool.article.status &&
                            tool.article.status.toUpperCase() !== "INTOOLBOX" &&
                            ` · ${statusDisplay(tool.article.status.toUpperCase())}`}
                        </p>
                      </TooltipTrigger>
                      <TooltipContent>
                        {tool.article.image ? (
                          <Image
                            src={`${process.env.NEXT_PUBLIC_STORAGE_BASE_URL}/${tool.article.image}`}
                            alt="Imagen de articulo"
                            width={100}
                            height={100}
                          />
                        ) : (
                          <p className="text-muted-foreground text-sm italic">
                            No hay imagen disponible...
                          </p>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  {tool.article.status?.toUpperCase() !== "INTOOLBOX" && (
                    <HolderDetails holder={tool.holder} timeZone={timeZone} />
                  )}
                </div>
              ))}
            </div>
            {individuals && individuals.length > 0 && (
              <div className="mt-3 flex flex-col gap-2 border-t pt-3">
                <p className="text-center text-sm font-semibold">
                  Herramientas de ferretería
                </p>
                {individuals.map((piece) => (
                  <div key={piece.id} className="flex flex-col items-center">
                    <p className="text-sm font-medium">
                      {piece.general_article?.description}
                    </p>
                    <p className="text-muted-foreground italic">
                      {piece.identifier}
                      {piece.status !== "INTOOLBOX" &&
                        ` · ${INDIVIDUAL_STATUS_LABEL[piece.status]}`}
                    </p>
                    {piece.status !== "INTOOLBOX" && (
                      <HolderDetails
                        holder={piece.holder}
                        timeZone={timeZone}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter className="shrink-0 pt-3">
            <DialogClose asChild>
              <Button variant="outline">Cerrar</Button>
            </DialogClose>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ToolBoxToolsDialog;
