"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AlertTriangle, BookOpen, Building, Target } from "lucide-react";

import { CustomCard } from "@/components/cards/CustomCard";
import { PolicyCard } from "@/components/cards/PolicyCard";
import { StrategyCard } from "@/components/cards/StrategyCard";
import ActionPlanDialog from "@/components/dialogs/aerolinea/sms/ActionPlanDialog";
import FeaturesDialog from "@/components/dialogs/aerolinea/sms/FeaturedDialog";
import { SMSConceptsDialog } from "@/components/dialogs/aerolinea/sms/SMSConceptsDialog";
import { ImageGalleryDialog } from "@/components/dialogs/general/ImageGalleryDialog";
import { MissionVision } from "@/components/misc/MissionVision";
import {
  SegmentedTabs,
  SegmentedTabsContent,
  SegmentedTabsList,
  SegmentedTabsTrigger,
} from "@/components/misc/SegmentedTabs";
import { TagBadge } from "@/components/misc/TagBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  emergencyPlans,
  policyCardsData,
  policyImages,
  smsConcepts,
} from "@/lib/constants/sms-data";
import { cn } from "@/lib/utils";

interface SurveyNumbersShape {
  SMS_SURVEY?: string;
  SMS_QUIZ?: string;
}

interface SMSTabsProps {
  company: string;
  surveyNumbers?: SurveyNumbersShape;
  mode?: "authenticated" | "public";
}

export const AirlineSMSTabs = ({
  company,
  surveyNumbers,
  mode = "public",
}: SMSTabsProps) => {
  const router = useRouter();
  const [isConceptOpen, setIsConceptOpen] = useState(false);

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

  const smsResponsibilities = [
    {
      image: `${process.env.NEXT_PUBLIC_STORAGE_BASE_URL}images/sms/risk_icon.png`,
      title: "Responsabilidades SMS Dueños de Proceso",
      items: [
        "Mitigar los riesgos identificados.",
        "Participar en los simulacros de emergencias.",
        "Participar en las actividades de SMS.",
        "Conocer y aplicar las políticas vigentes.",
      ],
    },
    {
      image: `${process.env.NEXT_PUBLIC_STORAGE_BASE_URL}images/sms/caution.png`,
      title: "Responsabilidades SMS Resto del Personal",
      items: [
        "Identificar peligros y reportarlos oportunamente.",
        "Participar en los simulacros de emergencias.",
        "Participar en las actividades de SMS.",
        "Conocer y cumplir las políticas vigentes.",
      ],
    },
  ];

  return (
    <SegmentedTabs defaultValue="politicas" className="w-full">
      <SegmentedTabsList>
        <SegmentedTabsTrigger value="politicas">
          <BookOpen className="size-4 shrink-0" />
          <span>Políticas</span>
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value="empresa">
          <Building className="size-4 shrink-0" />
          <span>Empresa</span>
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value="estrategias">
          <Target className="size-4 shrink-0" />
          <span>Estrategias</span>
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value="plan-respuesta">
          <AlertTriangle className="size-4 shrink-0" />
          <span>Plan de respuesta</span>
        </SegmentedTabsTrigger>
      </SegmentedTabsList>

      {/* CONTENIDO PARA POLÍTICAS */}
      <SegmentedTabsContent value="politicas" className="mt-6 space-y-4">
        <Card className="min-h-75 rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60 sm:min-h-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
              Políticas del Sistema de Gestión de Seguridad
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm sm:text-base">
            <div className="flex items-center justify-center">
              <ImageGalleryDialog
                images={policyImages}
                trigger={
                  <Button
                    variant="link"
                    className="h-auto p-1 text-sm text-blue-600 transition-colors hover:text-blue-800 hover:no-underline dark:text-blue-400 dark:hover:text-blue-300 sm:text-base"
                  >
                    Ver políticas completas
                  </Button>
                }
              />
            </div>
            <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2">
              {policyCardsData.map((policy, index) => (
                <div key={index} className="h-full">
                  <PolicyCard
                    index={index}
                    icon={policy.icon}
                    title=""
                    description={policy.description}
                    className="h-full"
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </SegmentedTabsContent>

      {/* CONTENIDO PARA NUESTRA EMPRESA */}
      <SegmentedTabsContent value="empresa" className="mt-6 space-y-4">
        <Card className="min-h-75 rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60 sm:min-h-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
              Nuestra empresa
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm sm:text-base">
            <MissionVision />
            <div className="border-t border-border/60 pt-4">
              <div className="flex justify-center">
                <Image
                  src={`${process.env.NEXT_PUBLIC_STORAGE_BASE_URL}images/sms/sms_airplane_page.png`}
                  alt="Nuestra empresa - instalaciones y equipo"
                  width={600}
                  height={400}
                  className="h-auto max-h-64 max-w-full rounded-xl object-cover shadow-xs"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </SegmentedTabsContent>

      {/* CONTENIDO PARA ESTRATEGIAS */}
      <SegmentedTabsContent value="estrategias" className="mt-6 space-y-4">
        <Card className="min-h-75 rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60 sm:min-h-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
              Estrategias de Seguridad Operacional
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm sm:text-base">
            <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2">
              {/* Términos SMS */}
              <button
                type="button"
                className="flex cursor-pointer flex-col border-l-4 border-l-blue-500 pl-4 text-left"
                onClick={() => setIsConceptOpen(true)}
              >
                <StrategyCard
                  title="Términos SMS"
                  description="Consulte el glosario de conceptos relacionados con el SMS."
                  className="h-full transition-colors hover:border-blue-400/50"
                />
              </button>

              <SMSConceptsDialog
                concepts={smsConcepts}
                title="Glosario de Términos SMS"
                description="Definiciones esenciales para comprender el Sistema de Gestión de Seguridad."
                open={isConceptOpen}
                onOpenChange={setIsConceptOpen}
              />

              {/* Responsabilidades SMS */}
              <FeaturesDialog features={smsResponsibilities}>
                <div className="flex h-full flex-col border-l-4 border-l-blue-500 pl-4 text-left">
                  <StrategyCard
                    title="Responsabilidades SMS"
                    description="Conozca las responsabilidades del personal en materia de SMS."
                    className="h-full cursor-pointer transition-colors hover:border-blue-400/50"
                  />
                </div>
              </FeaturesDialog>

              {/* Encuestas SMS */}
              <button
                type="button"
                disabled={!surveyNumber}
                onClick={
                  surveyNumber
                    ? () => router.push(buildSurveyHref(surveyNumber))
                    : undefined
                }
                className={cn(
                  "flex w-full flex-col border-l-4 border-l-blue-500 pl-4 text-left",
                  surveyNumber
                    ? "cursor-pointer"
                    : "cursor-not-allowed opacity-60",
                )}
              >
                <StrategyCard
                  title={
                    <span className="flex flex-wrap items-center gap-2">
                      <span>Encuestas SMS</span>
                      {!surveyNumber && (
                        <TagBadge tone="slate">No disponible</TagBadge>
                      )}
                    </span>
                  }
                  description={
                    surveyNumber
                      ? "Evalúe sus conocimientos en materia de SMS."
                      : "Actualmente no hay una encuesta SMS configurada."
                  }
                  className={cn(
                    "h-full transition-colors",
                    surveyNumber && "hover:border-blue-400/50",
                  )}
                />
              </button>

              {/* Trivia SMS */}
              <button
                type="button"
                disabled={!quizNumber}
                onClick={
                  quizNumber
                    ? () => router.push(buildSurveyHref(quizNumber))
                    : undefined
                }
                className={cn(
                  "flex w-full flex-col border-l-4 border-l-blue-500 pl-4 text-left",
                  quizNumber
                    ? "cursor-pointer"
                    : "cursor-not-allowed opacity-60",
                )}
              >
                <StrategyCard
                  title={
                    <span className="flex flex-wrap items-center gap-2">
                      <span>Trivia SMS</span>
                      {!quizNumber && (
                        <TagBadge tone="slate">No disponible</TagBadge>
                      )}
                    </span>
                  }
                  description={
                    quizNumber
                      ? "Ponga a prueba sus conocimientos en materia de SMS."
                      : "Actualmente no hay una trivia SMS configurada."
                  }
                  className={cn(
                    "h-full transition-colors",
                    quizNumber && "hover:border-blue-400/50",
                  )}
                />
              </button>

              {/* Comunicados SMS */}
              <button
                type="button"
                className="flex cursor-pointer flex-col border-l-4 border-l-blue-500 pl-4 text-left sm:col-span-2"
                onClick={() => router.push(bulletinsHref)}
              >
                <StrategyCard
                  title="Comunicados SMS"
                  description="Consulte los boletines y comunicados preventivos de SMS."
                  className="h-full transition-colors hover:border-blue-400/50"
                />
              </button>
            </div>
          </CardContent>
        </Card>
      </SegmentedTabsContent>

      {/* CONTENIDO PARA PLAN DE RESPUESTA */}
      <SegmentedTabsContent value="plan-respuesta" className="mt-6 space-y-4">
        <Card className="min-h-75 rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/60 dark:bg-slate-900/60 sm:min-h-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base sm:text-xl">
              Plan de respuesta ante la emergencia de {company.toUpperCase()}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm sm:text-base">
            <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {emergencyPlans.map((plan, index) => (
                <div key={index} className="flex items-stretch">
                  <ActionPlanDialog
                    title={`${plan.cardData?.stepsTitle}`}
                    actionSteps={plan.actionSteps}
                  >
                    <CustomCard
                      imageUrl={plan.cardData.imageUrl}
                      imageAlt={plan.cardData.imageAlt}
                      title={plan.cardData.title}
                      description={plan.cardData.description}
                      actionLink={plan.cardData.actionLink}
                    />
                  </ActionPlanDialog>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </SegmentedTabsContent>
    </SegmentedTabs>
  );
};
