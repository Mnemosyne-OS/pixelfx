/**
 * strings.ts — everything Pixel FX says, in the languages it says it in.
 *
 * Same contract as Lab Watch: the host broadcasts its language, a key missing
 * from a locale falls back to English key by key, an unknown placeholder stays
 * visible. en / fr / es are written; de / pt / ru / zh read English.
 *
 * What is NOT here, on purpose: the 244 effects' names and descriptions and
 * the words drawn inside some effects (LEVEL UP, COMBO). They are the
 * library's own art, in English, like a picture's title.
 */

export const LANGS = ['en', 'fr', 'es', 'de', 'pt', 'ru', 'zh'] as const;
export type Lang = (typeof LANGS)[number];

const en = {
  'app.title': 'Pixel FX',
  'app.count': '{n} effects',

  'search.placeholder': 'Search an effect',
  'search.clear': 'Clear the search',

  'filter.label': 'Category',
  'filter.all': 'All',
  'filter.favorites': 'Favourites',

  'cat.moves': 'Moves',
  'cat.fire': 'Fire',
  'cat.explosions': 'Explosions',
  'cat.water': 'Water',
  'cat.ice': 'Ice',
  'cat.lightning': 'Lightning',
  'cat.scifi': 'Sci-fi',
  'cat.melee': 'Melee',
  'cat.impacts': 'Impacts',
  'cat.projectiles': 'Projectiles',
  'cat.spawn': 'Spawn and death',
  'cat.arcane': 'Arcane',
  'cat.holy': 'Holy',
  'cat.shadow': 'Shadow',
  'cat.status': 'Status',
  'cat.nature': 'Nature',
  'cat.weather': 'Weather',
  'cat.ui': 'Interface',
  'cat.pickups': 'Pickups',
  'cat.transitions': 'Transitions',
  'cat.critters': 'Critters',

  'palette.label': 'Colours',
  'palette.accent': 'The theme\'s accent',
  'palette.info': 'The theme\'s information colour',
  'palette.success': 'The theme\'s success colour',
  'palette.warning': 'The theme\'s warning colour',
  'palette.danger': 'The theme\'s alert colour',
  'palette.original': 'The effect\'s own colours',

  'speed.label': 'Speed',
  'tool.flip': 'Mirror',
  'tool.pauseAll': 'Pause every effect',
  'tool.playAll': 'Play every effect',
  'tool.credits': 'Credits and licence',
  'bulk.title': 'Save the {n} effects shown as PNG sheets, for the other apps (MascotStudio)',
  'bulk.running': 'Saving the sheets · {done} / {total}',
  'bulk.stop': 'Stop',
  'bulk.done': '{saved} sheets saved · {kept} already there · {skipped} skipped',
  'bulk.stopped': 'Stopped · {saved} sheets saved · {kept} already there · {skipped} skipped',
  'size.label': 'Tile size',
  'size.s': 'Small tiles',
  'size.m': 'Medium tiles',
  'size.l': 'Large tiles',

  'tile.open': 'Open {name}',
  'tile.loop': 'Loop',
  'tile.seconds': '{s} s',
  'fav.add': 'Keep in favourites',
  'fav.remove': 'Remove from favourites',
  'fav.loading': 'Reading the favourites…',
  'fav.restored': 'Favourites restored from Mnemosyne OS: nothing was lost',
  'fav.localOnly': 'Favourites kept in this window only: {error}',
  'fav.dismiss': 'Understood',
  'error.retry': 'Retry',

  'empty.title': 'No effect matches',
  'empty.favorites': 'No favourite yet: the star on a tile keeps it here',
  'empty.reset': 'Show all',

  'view.close': 'Close',
  'view.play': 'Play',
  'view.pause': 'Pause',
  'view.restart': 'Play again from the start',
  'view.actor': 'Show the character',
  'view.loop': 'Loop',
  'view.once': 'One-shot',
  'view.acted': 'Acted by a character',
  'view.facts': '{seconds} s · {frames} frames at {fps} fps · {w} × {h} px',

  'export.button': 'PNG sheet',
  'export.title': 'Save every frame on one PNG, in the colours on screen',
  'export.busy': 'Saving…',
  'export.done': 'Sheet saved · {cols} × {rows} · {n} frames',
  'export.downloaded': 'Sheet downloaded · {cols} × {rows} · {n} frames',
  'export.reveal': 'Show in folder',
  'export.failed': 'Not saved: {error}',
  'export.openFailed': 'Not shown: {error}',
  'export.denied': "Not saved: Mnemosyne OS was not allowed to write the app's files",
  'export.timeout': 'No answer from Mnemosyne OS: look in the app folder before trying again',
  'export.tooLarge': 'Not saved: the sheet is over 50 MB',
  'export.tooMany': 'Not saved: 20 sheets of this effect already carry this name',
  'export.folderRefused': 'Not saved: the app folder is outside the personal folder ({error})',
  'export.noFolder': 'No app folder yet: the setup of Mnemosyne OS has to be finished first',

  'credits.title': 'Credits',
  'credits.effects': 'Effects and engine',
  'credits.effectsBy': 'pixelfx, by Patch',
  'credits.adapted': 'Adapted in part from',
  'credits.duprez': 'The pixel art effects of Sprite Fusion, by Hugo Duprez · {n} files',
  'credits.hollow': 'How Hollow Crown acts its skills (wind-up, freeze on contact, target), by rehan-remade · {n} file',
  'credits.copied': 'Copied unchanged from commit {commit} ({date}) · {n} files',
  'credits.left': 'Left out: the Patch Pixel typeface (all rights reserved)',
  'credits.licence': 'MIT License',
  'credits.source': 'Source',
};

export type Key = keyof typeof en;
export type Translate = (key: Key, vars?: Record<string, string | number>) => string;
type Dict = Partial<Record<Key, string>>;

const fr: Dict = {
  'app.title': 'Pixel FX',
  'app.count': '{n} effets',

  'search.placeholder': 'Chercher un effet',
  'search.clear': 'Effacer la recherche',

  'filter.label': 'Catégorie',
  'filter.all': 'Tous',
  'filter.favorites': 'Favoris',

  'cat.moves': 'Attaques',
  'cat.fire': 'Feu',
  'cat.explosions': 'Explosions',
  'cat.water': 'Eau',
  'cat.ice': 'Glace',
  'cat.lightning': 'Foudre',
  'cat.scifi': 'Science-fiction',
  'cat.melee': 'Corps à corps',
  'cat.impacts': 'Impacts',
  'cat.projectiles': 'Projectiles',
  'cat.spawn': 'Apparition et mort',
  'cat.arcane': 'Arcanes',
  'cat.holy': 'Sacré',
  'cat.shadow': 'Ombre',
  'cat.status': 'États',
  'cat.nature': 'Nature',
  'cat.weather': 'Météo',
  'cat.ui': 'Interface',
  'cat.pickups': 'Objets à ramasser',
  'cat.transitions': 'Transitions',
  'cat.critters': 'Bestioles',

  'palette.label': 'Couleurs',
  'palette.accent': 'L\'accent du thème',
  'palette.info': 'La couleur d\'information du thème',
  'palette.success': 'La couleur de réussite du thème',
  'palette.warning': 'La couleur d\'avertissement du thème',
  'palette.danger': 'La couleur d\'alerte du thème',
  'palette.original': 'Les couleurs de l\'effet',

  'speed.label': 'Vitesse',
  'tool.flip': 'Miroir',
  'tool.pauseAll': 'Tout mettre en pause',
  'tool.playAll': 'Tout lire',
  'tool.credits': 'Crédits et licence',
  'bulk.title': 'Enregistrer les {n} effets affichés en planches PNG, pour les autres apps (MascotStudio)',
  'bulk.running': 'Enregistrement des planches · {done} / {total}',
  'bulk.stop': 'Arrêter',
  'bulk.done': '{saved} planches enregistrées · {kept} déjà là · {skipped} sautées',
  'bulk.stopped': 'Arrêté · {saved} planches enregistrées · {kept} déjà là · {skipped} sautées',
  'size.label': 'Taille des tuiles',
  'size.s': 'Petites tuiles',
  'size.m': 'Tuiles moyennes',
  'size.l': 'Grandes tuiles',

  'tile.open': 'Ouvrir {name}',
  'tile.loop': 'Boucle',
  'tile.seconds': '{s} s',
  'fav.add': 'Garder en favori',
  'fav.remove': 'Retirer des favoris',
  'fav.loading': 'Lecture des favoris…',
  'fav.restored': 'Favoris restaurés depuis Mnemosyne OS : rien n\'était perdu',
  'fav.localOnly': 'Favoris gardés dans cette fenêtre seulement : {error}',
  'fav.dismiss': 'Compris',
  'error.retry': 'Réessayer',

  'empty.title': 'Aucun effet ne correspond',
  'empty.favorites': 'Pas encore de favori : l\'étoile d\'une tuile le garde ici',
  'empty.reset': 'Tout afficher',

  'view.close': 'Fermer',
  'view.play': 'Lire',
  'view.pause': 'Pause',
  'view.restart': 'Rejouer depuis le début',
  'view.actor': 'Montrer le personnage',
  'view.loop': 'Boucle',
  'view.once': 'Une fois',
  'view.acted': 'Joué par un personnage',
  'view.facts': '{seconds} s · {frames} images à {fps} i/s · {w} × {h} px',

  'export.button': 'Planche PNG',
  'export.title': 'Enregistrer chaque image sur un PNG, dans les couleurs à l\'écran',
  'export.busy': 'Enregistrement…',
  'export.done': 'Planche enregistrée · {cols} × {rows} · {n} images',
  'export.downloaded': 'Planche téléchargée · {cols} × {rows} · {n} images',
  'export.reveal': 'Montrer dans le dossier',
  'export.failed': 'Pas enregistrée : {error}',
  'export.openFailed': 'Pas montrée : {error}',
  'export.denied': "Pas enregistrée : Mnemosyne OS n'a pas reçu l'autorisation d'écrire les fichiers de l'app",
  'export.timeout': "Pas de réponse de Mnemosyne OS : regarder dans le dossier de l'app avant de réessayer",
  'export.tooLarge': 'Pas enregistrée : la planche dépasse 50 Mo',
  'export.tooMany': 'Pas enregistrée : 20 planches de cet effet portent déjà ce nom',
  'export.folderRefused': "Pas enregistrée : le dossier de l'app est hors du dossier personnel ({error})",
  'export.noFolder': 'Pas encore de dossier d\'app : la configuration de Mnemosyne OS doit d\'abord être terminée',

  'credits.title': 'Crédits',
  'credits.effects': 'Effets et moteur',
  'credits.effectsBy': 'pixelfx, par Patch',
  'credits.adapted': 'Adapté en partie de',
  'credits.duprez': 'Les effets pixel art de Sprite Fusion, par Hugo Duprez · {n} fichiers',
  'credits.hollow': 'La façon dont Hollow Crown joue ses attaques (élan, arrêt au contact, cible), par rehan-remade · {n} fichier',
  'credits.copied': 'Copié sans modification depuis le commit {commit} ({date}) · {n} fichiers',
  'credits.left': 'Laissée dehors : la police Patch Pixel (tous droits réservés)',
  'credits.licence': 'Licence MIT',
  'credits.source': 'Source',
};

const es: Dict = {
  'app.title': 'Pixel FX',
  'app.count': '{n} efectos',

  'search.placeholder': 'Buscar un efecto',
  'search.clear': 'Borrar la búsqueda',

  'filter.label': 'Categoría',
  'filter.all': 'Todos',
  'filter.favorites': 'Favoritos',

  'cat.moves': 'Ataques',
  'cat.fire': 'Fuego',
  'cat.explosions': 'Explosiones',
  'cat.water': 'Agua',
  'cat.ice': 'Hielo',
  'cat.lightning': 'Rayos',
  'cat.scifi': 'Ciencia ficción',
  'cat.melee': 'Cuerpo a cuerpo',
  'cat.impacts': 'Impactos',
  'cat.projectiles': 'Proyectiles',
  'cat.spawn': 'Aparición y muerte',
  'cat.arcane': 'Arcano',
  'cat.holy': 'Sagrado',
  'cat.shadow': 'Sombra',
  'cat.status': 'Estados',
  'cat.nature': 'Naturaleza',
  'cat.weather': 'Clima',
  'cat.ui': 'Interfaz',
  'cat.pickups': 'Objetos',
  'cat.transitions': 'Transiciones',
  'cat.critters': 'Bichos',

  'palette.label': 'Colores',
  'palette.accent': 'El acento del tema',
  'palette.info': 'El color de información del tema',
  'palette.success': 'El color de éxito del tema',
  'palette.warning': 'El color de aviso del tema',
  'palette.danger': 'El color de alerta del tema',
  'palette.original': 'Los colores del efecto',

  'speed.label': 'Velocidad',
  'tool.flip': 'Espejo',
  'tool.pauseAll': 'Pausar todos los efectos',
  'tool.playAll': 'Reproducir todos los efectos',
  'tool.credits': 'Créditos y licencia',
  'bulk.title': 'Guardar los {n} efectos mostrados como hojas PNG, para las otras apps (MascotStudio)',
  'bulk.running': 'Guardando las hojas · {done} / {total}',
  'bulk.stop': 'Detener',
  'bulk.done': '{saved} hojas guardadas · {kept} ya estaban · {skipped} omitidas',
  'bulk.stopped': 'Detenido · {saved} hojas guardadas · {kept} ya estaban · {skipped} omitidas',
  'size.label': 'Tamaño de las fichas',
  'size.s': 'Fichas pequeñas',
  'size.m': 'Fichas medianas',
  'size.l': 'Fichas grandes',

  'tile.open': 'Abrir {name}',
  'tile.loop': 'Bucle',
  'tile.seconds': '{s} s',
  'fav.add': 'Guardar en favoritos',
  'fav.remove': 'Quitar de favoritos',
  'fav.loading': 'Leyendo los favoritos…',
  'fav.restored': 'Favoritos restaurados desde Mnemosyne OS: no se perdió nada',
  'fav.localOnly': 'Favoritos guardados solo en esta ventana: {error}',
  'fav.dismiss': 'Entendido',
  'error.retry': 'Reintentar',

  'empty.title': 'Ningún efecto coincide',
  'empty.favorites': 'Aún no hay favoritos: la estrella de una ficha lo guarda aquí',
  'empty.reset': 'Mostrar todo',

  'view.close': 'Cerrar',
  'view.play': 'Reproducir',
  'view.pause': 'Pausa',
  'view.restart': 'Volver a empezar',
  'view.actor': 'Mostrar el personaje',
  'view.loop': 'Bucle',
  'view.once': 'Una vez',
  'view.acted': 'Representado por un personaje',
  'view.facts': '{seconds} s · {frames} fotogramas a {fps} fps · {w} × {h} px',

  'export.button': 'Hoja PNG',
  'export.title': 'Guardar cada fotograma en un PNG, con los colores de la pantalla',
  'export.busy': 'Guardando…',
  'export.done': 'Hoja guardada · {cols} × {rows} · {n} fotogramas',
  'export.downloaded': 'Hoja descargada · {cols} × {rows} · {n} fotogramas',
  'export.reveal': 'Mostrar en la carpeta',
  'export.failed': 'No guardada: {error}',
  'export.openFailed': 'No mostrada: {error}',
  'export.denied': 'No guardada: Mnemosyne OS no recibió permiso para escribir los archivos de la app',
  'export.timeout': 'Sin respuesta de Mnemosyne OS: mirar en la carpeta de la app antes de reintentar',
  'export.tooLarge': 'No guardada: la hoja supera los 50 MB',
  'export.tooMany': 'No guardada: ya hay 20 hojas de este efecto con este nombre',
  'export.folderRefused': 'No guardada: la carpeta de la app está fuera de la carpeta personal ({error})',
  'export.noFolder': 'Todavía no hay carpeta de la app: primero hay que terminar la configuración de Mnemosyne OS',

  'credits.title': 'Créditos',
  'credits.effects': 'Efectos y motor',
  'credits.effectsBy': 'pixelfx, de Patch',
  'credits.adapted': 'Adaptado en parte de',
  'credits.duprez': 'Los efectos pixel art de Sprite Fusion, de Hugo Duprez · {n} archivos',
  'credits.hollow': 'Cómo Hollow Crown representa sus ataques (impulso, parada al contacto, objetivo), de rehan-remade · {n} archivo',
  'credits.copied': 'Copiado sin cambios desde el commit {commit} ({date}) · {n} archivos',
  'credits.left': 'Fuera: la tipografía Patch Pixel (todos los derechos reservados)',
  'credits.licence': 'Licencia MIT',
  'credits.source': 'Fuente',
};

const DICTS: Record<Lang, Dict> = { en, fr, es, de: {}, pt: {}, ru: {}, zh: {} };

/** The written languages, for the parity test. */
export const WRITTEN = { en, fr, es } as const;

export function isLang(x: unknown): x is Lang {
  return typeof x === 'string' && (LANGS as readonly string[]).includes(x);
}

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  const s = DICTS[lang][key] ?? en[key];
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** A host refusal in words; a code without words of its own shows as it is, after them. */
export function exportRefusal(t: Translate, code: string): string {
  if (code === 'NO_VAULT_ROOT') return t('export.noFolder');
  // The bridge's refusal of an ungranted permission (usePluginBridge).
  if (code.startsWith('Unauthorized')) return t('export.denied');
  // The SDK's own deadline: the file may still have been written.
  if (/did not reply|timed out/i.test(code)) return t('export.timeout');
  if (code === 'TOO_LARGE') return t('export.tooLarge');
  // Every one of the NAME_TRIES names was taken.
  if (code === 'EXISTS') return t('export.tooMany');
  if (code === 'PATH_OUTSIDE_HOME' || code === 'NOT_AN_APP_FOLDER' || code === 'BAD_FOLDER') return t('export.folderRefused', { error: code });
  return t('export.failed', { error: code });
}
