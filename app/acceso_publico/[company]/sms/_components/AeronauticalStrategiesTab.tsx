"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookText,
  ClipboardCheck,
  Newspaper,
  Trophy,
  Users,
} from "lucide-react";

import { StrategyCard } from "@/components/cards/StrategyCard";
import FeaturesDialog from "@/components/dialogs/aerolinea/sms/FeaturedDialog";
import { SMSConceptsDialog } from "@/components/dialogs/aerolinea/sms/SMSConceptsDialog";
import { TagBadge } from "@/components/misc/TagBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface SurveyNumbersShape {
  SMS_SURVEY?: string;
  SMS_QUIZ?: string;
}

interface AeronauticalStrategiesTabProps {
  company: string;
  mode?: "authenticated" | "public";
  isConceptOpen: boolean;
  setIsConceptOpen: (open: boolean) => void;
  smsConcepts: {
    title: string;
    concept: string;
  }[];
  responsibilities: {
    image: string;
    title: string;
    items: string[];
  }[];
  surveyNumbers?: SurveyNumbersShape;
}

const AeronauticalStrategiesTab = ({
  company,
  mode = "public",
  isConceptOpen,
  setIsConceptOpen,
  smsConcepts,
  responsibilities,
  surveyNumbers,
}: AeronauticalStrategiesTabProps) => {
  const router = useRouter();

  const bulletinsHref =
    mode === "authenticated"
      ? `/${company}/general/reporte/comunicados`
      : `/acceso_publico/${company}/sms/comunicados`;

  const buildSurveyHref = (surveyNumber: string) =>
    mode === "authenticated"
      ? `/${company}/general/reporte/encuesta/${surveyNumber}`
      : `/acceso_publico/${company}/sms/encuesta/${surveyNumber}`;

  const surveyNumber = surveyNumbers?.SMS_SURVEY;
  const quizNumber = surveyNumbers?.SMS_QUIZ;

  const strategies = [
    {
      title: "Glosario de términos",
      description:
        "Consulte el glosario esencial para comprender el lenguaje operativo y preventivo del sistema.",
      icon: <BookText className="size-5 text-amber-600 dark:text-amber-400" />,
      onClick: () => setIsConceptOpen(true),
      disabled: false,
      isDialog: false,
      className: "sm:col-span-1",
    },
    {
      title: "Responsabilidades SMS",
      description:
        "Conozca las funciones clave del personal para sostener una operación segura.",
      icon: <Users className="size-5 text-amber-600 dark:text-amber-400" />,
      disabled: false,
      isDialog: true,
      className: "sm:col-span-1",
    },
    {
      title: "Encuestas SMS",
      description: surveyNumber
        ? "Evalúe sus conocimientos y la madurez de la cultura de seguridad."
        : "Actualmente no hay una encuesta SMS configurada.",
      icon: (
        <ClipboardCheck className="size-5 text-amber-600 dark:text-amber-400" />
      ),
      onClick: surveyNumber
        ? () => router.push(buildSurveyHref(surveyNumber))
        : undefined,
      disabled: !surveyNumber,
      isDialog: false,
      className: "sm:col-span-1",
    },
    {
      title: "Trivia SMS",
      description: quizNumber
        ? "Ponga a prueba sus conocimientos clave sobre prevención y respuesta."
        : "Actualmente no hay una trivia SMS configurada.",
      icon: <Trophy className="size-5 text-amber-600 dark:text-amber-400" />,
      onClick: quizNumber
        ? () => router.push(buildSurveyHref(quizNumber))
        : undefined,
      disabled: !quizNumber,
      isDialog: false,
      className: "sm:col-span-1",
    },
    {
      title: "Boletines SMS",
      description:
        "Acceda a boletines, avisos y comunicaciones preventivas relevantes para toda la organización.",
      icon: <Newspaper className="size-5 text-amber-600 dark:text-amber-400" />,
      onClick: () => router.push(bulletinsHref),
      disabled: false,
      isDialog: false,
      className: "sm:col-span-2",
    },
  ];

  return (
    <>
      <Card className="min-h-75 rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <span className="mr-1 h-6 w-1.5 rounded-sm bg-yellow-500" />
            Estrategias de seguridad operacional
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {strategies.map((item) => {
              const cardInner = (
                <>
                  <StrategyCard
                    title={
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="rounded-lg bg-amber-500/10 p-2 transition-colors group-hover:bg-amber-500/15">
                          {item.icon}
                        </div>
                        <span>{item.title}</span>
                        {item.disabled && (
                          <TagBadge tone="slate">No disponible</TagBadge>
                        )}
                      </div>
                    }
                    description={item.description}
                    className="h-full border-none bg-transparent shadow-none"
                  />
                  {!item.disabled && (
                    <ArrowRight className="absolute bottom-4 right-4 size-4 -translate-x-1 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                  )}
                </>
              );

              if (item.isDialog) {
                return (
                  <FeaturesDialog
                    key={item.title}
                    features={responsibilities}
                  >
                    <div
                      className={cn(
                        "group relative flex h-full cursor-pointer flex-col rounded-xl border border-border/60 border-l-4 border-l-yellow-500 bg-background p-1 text-left transition-all hover:shadow-sm",
                        item.className,
                      )}
                    >
                      {cardInner}
                    </div>
                  </FeaturesDialog>
                );
              }

              return (
                <button
                  key={item.title}
                  type="button"
                  disabled={item.disabled}
                  onClick={item.onClick}
                  className={cn(
                    "group relative flex flex-col rounded-xl border border-border/60 border-l-4 border-l-yellow-500 bg-background p-1 text-left transition-all",
                    item.disabled
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer hover:shadow-sm",
                    item.className,
                  )}
                >
                  {cardInner}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <SMSConceptsDialog
        concepts={smsConcepts}
        title="Glosario de términos SMS"
        description="Definiciones esenciales para comprender el Sistema de Gestión de Seguridad."
        open={isConceptOpen}
        onOpenChange={setIsConceptOpen}
      />
    </>
  );
};

export default AeronauticalStrategiesTab;
