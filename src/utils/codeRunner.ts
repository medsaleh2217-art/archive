import initSqlJs, { type SqlJsStatic } from 'sql.js';
import sqlWasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import skulptUrl from 'skulpt/dist/skulpt.min.js?url';
import skulptStdlibUrl from 'skulpt/dist/skulpt-stdlib.js?url';

export type SandboxLanguage = 'python' | 'sql' | 'javascript';

export interface SqlResultTable {
  columns: string[];
  values: Array<Array<string | number | null | Uint8Array>>;
}

export interface CodeExecutionResult {
  language: SandboxLanguage;
  ok: boolean;
  stdout: string;
  tables: SqlResultTable[];
  error: string | null;
  durationMs: number;
}

interface SkulptGlobal {
  configure: (opts: {
    output?: (text: string) => void;
    read?: (filename: string) => string;
    __future__?: Record<string, boolean>;
    execLimit?: number;
  }) => void;
  importMainWithBody: (
    name: string,
    dumpJS: boolean,
    body: string,
    canSuspend?: boolean
  ) => unknown;
  misceval: {
    asyncToPromise: <T>(fn: () => T) => Promise<T>;
  };
  builtinFiles?: {
    files: Record<string, string>;
  };
  python3?: Record<string, boolean>;
  execLimit?: number;
  __future__?: Record<string, boolean>;
}

let skulptLoadPromise: Promise<SkulptGlobal> | null = null;
let sqlJsLoadPromise: Promise<SqlJsStatic> | null = null;

function loadClassicScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-sandbox-src="${src}"]`) as HTMLScriptElement | null;
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.dataset.sandboxSrc = src;
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve();
    };
    script.onerror = () => reject(new Error(`Failed to load runtime script: ${src}`));
    document.head.appendChild(script);
  });
}

async function getSkulpt(): Promise<SkulptGlobal> {
  const win = window as unknown as { Sk?: SkulptGlobal };
  if (win.Sk && win.Sk.builtinFiles?.files) {
    return win.Sk;
  }
  if (!skulptLoadPromise) {
    skulptLoadPromise = (async () => {
      await loadClassicScript(skulptUrl);
      await loadClassicScript(skulptStdlibUrl);
      const loaded = (window as unknown as { Sk?: SkulptGlobal }).Sk;
      if (!loaded) {
        throw new Error('Skulpt Python runtime did not initialize.');
      }
      return loaded;
    })();
  }
  return skulptLoadPromise;
}

async function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsLoadPromise) {
    sqlJsLoadPromise = initSqlJs({
      locateFile: () => sqlWasmUrl,
    });
  }
  return sqlJsLoadPromise;
}

export const ACADEMIC_SQL_SEED = `
CREATE TABLE IF NOT EXISTS modules (
  code TEXT PRIMARY KEY,
  titre TEXT NOT NULL,
  credits REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS etudiants (
  id INTEGER PRIMARY KEY,
  nom TEXT NOT NULL,
  groupe TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notes (
  etudiant_id INTEGER,
  module_code TEXT,
  note REAL,
  FOREIGN KEY (etudiant_id) REFERENCES etudiants(id),
  FOREIGN KEY (module_code) REFERENCES modules(code)
);
INSERT OR IGNORE INTO modules VALUES
  ('C14L231', 'Architecture & Unix', 3.0),
  ('C14L232', 'Python & JavaSE', 4.0),
  ('C14L233', 'Bases de Données SQL', 3.5);
INSERT OR IGNORE INTO etudiants VALUES
  (1, 'Amira', 'G1'),
  (2, 'Youssef', 'G1'),
  (3, 'Salma', 'G2');
INSERT OR IGNORE INTO notes VALUES
  (1, 'C14L232', 16.5),
  (1, 'C14L233', 15.0),
  (2, 'C14L232', 12.0),
  (2, 'C14L233', 14.5),
  (3, 'C14L233', 17.0);
`;

export const SANDBOX_TEMPLATES: Record<SandboxLanguage, string> = {
  python: `# Exemple DA2I : Récursivité et listes
def somme_carres(n):
    if n <= 0:
        return 0
    return n * n + somme_carres(n - 1)

valeurs = [somme_carres(i) for i in range(1, 6)]
print("Sommes :", valeurs)
print("Total :", sum(range(1, 6)))`,
  sql: `-- Tables disponibles : etudiants, modules, notes (ou créez les vôtres)
SELECT e.nom, e.groupe, m.titre, n.note
FROM etudiants e
JOIN notes n ON e.id = n.etudiant_id
JOIN modules m ON m.code = n.module_code
ORDER BY n.note DESC;`,
  javascript: `// Exemple JavaScript : Tableaux & fonctions fléchées
const notes = [14.5, 16, 12.5, 18];
const moyenne = notes.reduce((acc, x) => acc + x, 0) / notes.length;
console.log("Notes :", notes.join(", "));
console.log("Moyenne :", moyenne.toFixed(2));`,
};

export function detectSandboxLanguage(hints: {
  moduleLang?: string;
  fileName?: string;
  blockLang?: string;
}): SandboxLanguage {
  const combined = `${hints.blockLang ?? ''} ${hints.fileName ?? ''} ${hints.moduleLang ?? ''}`.toLowerCase();
  if (/\bsql\b|\.sql\b/.test(combined)) return 'sql';
  if (/\bjavascript\b|\bjs\b|\.js\b|\.ts\b/.test(combined)) return 'javascript';
  return 'python';
}

export async function runPythonCode(code: string): Promise<CodeExecutionResult> {
  const started = performance.now();
  const outputLines: string[] = [];

  try {
    const Sk = await getSkulpt();
    Sk.configure({
      output: (text: string) => {
        outputLines.push(text);
      },
      read: (filename: string) => {
        const files = Sk.builtinFiles?.files;
        if (!files || !(filename in files)) {
          throw new Error(`Module non trouvé : '${filename}'`);
        }
        return files[filename];
      },
      __future__: Sk.python3 ?? {},
      execLimit: 4000,
    });

    await Sk.misceval.asyncToPromise(() =>
      Sk.importMainWithBody('<stdin>', false, code, true)
    );

    return {
      language: 'python',
      ok: true,
      stdout: outputLines.join('').trimEnd(),
      tables: [],
      error: null,
      durationMs: Math.round(performance.now() - started),
    };
  } catch (err) {
    const message =
      err && typeof err === 'object' && 'toString' in err
        ? String(err.toString())
        : err instanceof Error
        ? err.message
        : 'Erreur Python inconnue';
    return {
      language: 'python',
      ok: false,
      stdout: outputLines.join('').trimEnd(),
      tables: [],
      error: message,
      durationMs: Math.round(performance.now() - started),
    };
  }
}

export async function runSqlCode(code: string): Promise<CodeExecutionResult> {
  const started = performance.now();
  try {
    const SQL = await getSqlJs();
    const db = new SQL.Database();
    try {
      db.exec(ACADEMIC_SQL_SEED);
      const rawResults = db.exec(code);
      const tables: SqlResultTable[] = rawResults.map((res) => ({
        columns: res.columns,
        values: res.values,
      }));
      return {
        language: 'sql',
        ok: true,
        stdout:
          tables.length === 0
            ? 'Requête exécutée avec succès (aucune ligne retournée).'
            : `${tables.length} résultat(s) affiché(s).`,
        tables,
        error: null,
        durationMs: Math.round(performance.now() - started),
      };
    } finally {
      db.close();
    }
  } catch (err) {
    return {
      language: 'sql',
      ok: false,
      stdout: '',
      tables: [],
      error: err instanceof Error ? err.message : String(err),
      durationMs: Math.round(performance.now() - started),
    };
  }
}

export async function runJavaScriptCode(code: string): Promise<CodeExecutionResult> {
  const started = performance.now();
  const logs: string[] = [];
  const sandboxConsole = {
    log: (...args: unknown[]) => {
      logs.push(args.map((arg) => (typeof arg === 'object' ? JSON.stringify(arg) : String(arg))).join(' '));
    },
    warn: (...args: unknown[]) => {
      logs.push('[warn] ' + args.map(String).join(' '));
    },
    error: (...args: unknown[]) => {
      logs.push('[error] ' + args.map(String).join(' '));
    },
  };

  try {
    const fn = new Function('console', `"use strict";\n${code}`);
    const returnVal = fn(sandboxConsole);
    if (returnVal !== undefined) {
      logs.push(String(returnVal));
    }
    return {
      language: 'javascript',
      ok: true,
      stdout: logs.join('\n').trimEnd(),
      tables: [],
      error: null,
      durationMs: Math.round(performance.now() - started),
    };
  } catch (err) {
    return {
      language: 'javascript',
      ok: false,
      stdout: logs.join('\n').trimEnd(),
      tables: [],
      error: err instanceof Error ? err.message : String(err),
      durationMs: Math.round(performance.now() - started),
    };
  }
}

export async function executeSandboxCode(
  language: SandboxLanguage,
  code: string
): Promise<CodeExecutionResult> {
  if (language === 'sql') return runSqlCode(code);
  if (language === 'javascript') return runJavaScriptCode(code);
  return runPythonCode(code);
}
