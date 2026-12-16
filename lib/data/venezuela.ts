/**
 * División político-territorial de Venezuela (estados, municipios, parroquias y ciudades).
 *
 * Datos extraídos del paquete `venezuela` v2.0.0 (MIT License, Copyright Jobsamuel Núñez,
 * https://github.com/jobsamuel/venezuela-js) para evitar arrastrar sus dependencias CLI
 * obsoletas (`update-notifier`, `got`, `uuid`, `dot-prop`).
 */

import rawData from "./venezuela.json";

export interface VenezuelaMunicipio {
  municipio: string;
  capital?: string;
  parroquias: string[];
}

export interface VenezuelaEstado {
  iso_31662: string;
  estado: string;
  capital?: string;
  id_estado: number;
  municipios: VenezuelaMunicipio[];
  ciudades?: string[];
}

export const venezuelaEstados: VenezuelaEstado[] = rawData as VenezuelaEstado[];
