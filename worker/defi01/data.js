// The backend's data files, shared with the Python server so both read the same lexicons.
import lexiques from "../../src/challenges/defi-01/musee/backend/data/lexiques.json";
import sophismesFile from "../../src/challenges/defi-01/musee/backend/data/sophismes.json";
import schemaGreffier from "../../src/challenges/defi-01/musee/backend/data/schema_greffier.json";
import model from "./model.json";

export const LEXIQUES = lexiques;
export const SOPHISMES = sophismesFile.sophismes;
export const SCHEMA_GREFFIER = schemaGreffier;
export const MODEL = model;
