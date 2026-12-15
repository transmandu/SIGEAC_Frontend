declare module "venezuela" {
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

  const venezuela: {
    pais: VenezuelaEstado[];
  };

  export = venezuela;
}
