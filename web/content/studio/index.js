import { sqliStudio } from './01-sqli';
import { inputValidationStudio } from './02-input-validation';
import { authorizationStudio } from './06-authorization';

/**
 * Interactive studio content is keyed by the same slug used in web/content/labs.js.
 * Labs whose phase has not arrived yet keep the static lesson shell; the studio is
 * added here only when its live endpoint and teaching content are both ready.
 */
export const STUDIOS = Object.freeze({
  sqli: sqliStudio,
  'input-validation': inputValidationStudio,
  authorization: authorizationStudio,
});

export function getStudio(slug) {
  return STUDIOS[slug] ?? null;
}
