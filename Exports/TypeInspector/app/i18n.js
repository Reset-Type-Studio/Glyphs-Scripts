// Idioma de la interfaz: inglés por defecto, castellano opcional.
// Cada texto se escribe en los dos idiomas en el lugar donde se usa: L('English', 'Castellano').
// El idioma sale, en este orden, de la dirección (?lang=es|en, así lo manda el script de Glyphs),
// de lo último que se eligió en la página y, si no hay nada, queda en inglés.
const CLAVE = 'inspector-ajustes';
const valido = (l) => (l === 'es' || l === 'en' ? l : null);
const guardado = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}').lang; } catch { return null; } };
const deLaDireccion = () => { try { return new URLSearchParams(location.search).get('lang'); } catch { return null; } };

let lang = valido(deLaDireccion()) || valido(guardado()) || 'en';
const marcar = () => { if (typeof document !== 'undefined') document.documentElement.lang = lang; };
marcar();

export const idioma = () => lang;
export const L = (en, es) => (lang === 'es' ? es : en);
export function ponerIdioma(l) { lang = valido(l) || 'en'; marcar(); }
// Formato de fechas: en castellano el de Uruguay; en inglés el del navegador si está en inglés.
export const LOC = () => {
  if (lang === 'es') return 'es-UY';
  const n = typeof navigator !== 'undefined' ? navigator.language || '' : '';
  return n.startsWith('en') ? n : 'en-GB';
};
