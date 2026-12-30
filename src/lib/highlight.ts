/**
 * Dependency-free syntax highlighter used by the editor, the document preview,
 * and both export pipelines (DOCX runs and PDF colour spans).
 */

export type TokenType =
  | "plain"
  | "keyword"
  | "string"
  | "comment"
  | "number"
  | "function"
  | "type"
  | "operator"
  | "tag"
  | "attr"
  | "property";

export type Token = { text: string; type: TokenType };

type Rule = { type: TokenType; pattern: RegExp };

const C_KEYWORDS =
  "auto|break|case|char|const|continue|default|do|double|else|enum|extern|float|for|goto|if|inline|int|long|register|return|short|signed|sizeof|static|struct|switch|typedef|union|unsigned|void|volatile|while|class|public|private|protected|virtual|override|namespace|template|try|catch|throw|new|delete|using|operator|friend|this|nullptr|true|false|constexpr|bool|string|std";
const CS_KEYWORDS =
  "abstract|as|base|bool|break|byte|case|catch|char|checked|class|const|continue|decimal|default|delegate|do|double|else|enum|event|explicit|extern|false|finally|fixed|float|for|foreach|goto|if|implicit|in|int|interface|internal|is|lock|long|namespace|new|null|object|operator|out|override|params|private|protected|public|readonly|ref|return|sbyte|sealed|short|sizeof|stackalloc|static|string|struct|switch|this|throw|true|try|typeof|uint|ulong|unchecked|unsafe|ushort|using|var|virtual|void|volatile|while|async|await";
const PY_KEYWORDS =
  "and|as|assert|async|await|break|class|continue|def|del|elif|else|except|False|finally|for|from|global|if|import|in|is|lambda|None|nonlocal|not|or|pass|raise|return|True|try|while|with|yield|print|self|range|len|int|float|str|list|dict|set|tuple|open|enumerate|zip";
const JAVA_KEYWORDS =
  "abstract|assert|boolean|break|byte|case|catch|char|class|const|continue|default|do|double|else|enum|extends|final|finally|float|for|goto|if|implements|import|instanceof|int|interface|long|native|new|package|private|protected|public|return|short|static|strictfp|super|switch|synchronized|this|throw|throws|transient|try|void|volatile|while|true|false|null|var|String|System|out|println";
const JS_KEYWORDS =
  "async|await|break|case|catch|class|const|continue|debugger|default|delete|do|else|export|extends|finally|for|from|function|if|import|in|instanceof|let|new|of|return|static|super|switch|this|throw|try|typeof|var|void|while|with|yield|true|false|null|undefined|interface|type|enum|implements";
const SQL_KEYWORDS =
  "SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|ALTER|DROP|JOIN|LEFT|RIGHT|INNER|OUTER|ON|GROUP|BY|ORDER|HAVING|LIMIT|OFFSET|AS|AND|OR|NOT|NULL|PRIMARY|KEY|FOREIGN|REFERENCES|DISTINCT|UNION|ALL|COUNT|SUM|AVG|MIN|MAX|CASE|WHEN|THEN|ELSE|END|DEFAULT|INDEX|VIEW|WITH|BETWEEN|LIKE|IN|EXISTS";

export const CODE_LANGUAGES = [
  { value: "c", label: "C" },
  { value: "cpp", label: "C++" },
  { value: "csharp", label: "C#" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "javascript", label: "JavaScript" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "sql", label: "SQL" },
  { value: "plaintext", label: "Plain text" },
] as const;

export function languageLabel(value: string): string {
  return CODE_LANGUAGES.find((l) => l.value === value)?.label ?? "Code";
}

function rulesFor(language: string): Rule[] {
  const slComment = { type: "comment" as TokenType, pattern: /\/\/[^\n]*/y };
  const blockComment = { type: "comment" as TokenType, pattern: /\/\*[\s\S]*?\*\//y };
  const dqString = { type: "string" as TokenType, pattern: /"(?:[^"\\\n]|\\.)*"?/y };
  const sqString = { type: "string" as TokenType, pattern: /'(?:[^'\\\n]|\\.)*'?/y };
  const number = { type: "number" as TokenType, pattern: /\b(?:0[xX][0-9a-fA-F]+|\d+\.?\d*(?:[eE][+-]?\d+)?)[fFlLuU]?\b/y };

  switch (language) {
    case "python":
      return [
        { type: "comment", pattern: /#[^\n]*/y },
        { type: "string", pattern: /"""[\s\S]*?"""/y },
        { type: "string", pattern: /'''[\s\S]*?'''/y },
        { type: "string", pattern: /f?"(?:[^"\\\n]|\\.)*"?/y },
        { type: "string", pattern: /f?'(?:[^'\\\n]|\\.)*'?/y },
        { type: "keyword", pattern: new RegExp(`\\b(?:${PY_KEYWORDS})\\b`, "y") },
        number,
        { type: "function", pattern: /\b[A-Za-z_]\w*(?=\s*\()/y },
      ];
    case "sql":
      return [
        { type: "comment", pattern: /--[^\n]*/y },
        { type: "comment", pattern: /\/\*[\s\S]*?\*\//y },
        { type: "string", pattern: /'(?:[^'\\]|\\.)*'?/y },
        { type: "keyword", pattern: new RegExp(`\\b(?:${SQL_KEYWORDS})\\b`, "iy") },
        number,
        { type: "type", pattern: /\b(?:VARCHAR|INT|INTEGER|TEXT|DATE|TIMESTAMP|BOOLEAN|SERIAL|DECIMAL|CHAR|FLOAT|DOUBLE|JSONB?)\b/y },
      ];
    case "html":
      return [
        { type: "comment", pattern: /<!--[\s\S]*?-->/y },
        { type: "tag", pattern: /<\/?[A-Za-z][\w:-]*/y },
        { type: "string", pattern: /"(?:[^"\\]|\\.)*"?/y },
        { type: "attr", pattern: /\s+[a-zA-Z_:][\w:.-]*(?==)/y },
        { type: "tag", pattern: /\/?>/y },
      ];
    case "css":
      return [
        { type: "comment", pattern: /\/\*[\s\S]*?\*\//y },
        { type: "string", pattern: /"(?:[^"\\]|\\.)*"?/y },
        { type: "property", pattern: /[-a-zA-Z]+(?=\s*:)/y },
        { type: "number", pattern: /#[0-9a-fA-F]{3,8}\b/y },
        { type: "type", pattern: /[.#][-a-zA-Z_][\w-]*|@[a-zA-Z-]+/y },
        { type: "operator", pattern: /[{}:;]/y },
      ];
    case "javascript":
      return [
        slComment,
        blockComment,
        { type: "string", pattern: /`(?:[^`\\]|\\.)*`?/y },
        dqString,
        sqString,
        { type: "keyword", pattern: new RegExp(`\\b(?:${JS_KEYWORDS})\\b`, "y") },
        number,
        { type: "function", pattern: /\b[A-Za-z_$][\w$]*(?=\s*\()/y },
      ];
    case "csharp":
      return [
        slComment,
        blockComment,
        dqString,
        sqString,
        { type: "keyword", pattern: new RegExp(`\\b(?:${CS_KEYWORDS})\\b`, "y") },
        number,
        { type: "type", pattern: /\b[A-Z][A-Za-z0-9_]*\b/y },
        { type: "function", pattern: /\b[A-Za-z_]\w*(?=\s*\()/y },
      ];
    case "java":
      return [
        slComment,
        blockComment,
        dqString,
        sqString,
        { type: "keyword", pattern: new RegExp(`\\b(?:${JAVA_KEYWORDS})\\b`, "y") },
        number,
        { type: "type", pattern: /\b[A-Z][A-Za-z0-9_]*\b/y },
        { type: "function", pattern: /\b[A-Za-z_]\w*(?=\s*\()/y },
      ];
    case "cpp":
    case "c":
    default:
      return [
        slComment,
        blockComment,
        { type: "string", pattern: /#\s*\w+/y },
        dqString,
        sqString,
        { type: "keyword", pattern: new RegExp(`\\b(?:${C_KEYWORDS})\\b`, "y") },
        number,
        { type: "type", pattern: /\b[A-Z][A-Za-z0-9_]*\b/y },
        { type: "function", pattern: /\b[A-Za-z_]\w*(?=\s*\()/y },
      ];
  }
}

export function tokenize(code: string, language: string): Token[] {
  const rules = rulesFor(language);
  const tokens: Token[] = [];
  let index = 0;
  let plain = "";
  const flushPlain = () => {
    if (plain) {
      tokens.push({ text: plain, type: "plain" });
      plain = "";
    }
  };
  while (index < code.length) {
    let matched = false;
    for (const rule of rules) {
      rule.pattern.lastIndex = index;
      const m = rule.pattern.exec(code);
      if (m && m[0].length > 0) {
        flushPlain();
        tokens.push({ text: m[0], type: rule.type });
        index += m[0].length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      plain += code[index];
      index += 1;
    }
  }
  flushPlain();
  return tokens;
}

export const TOKEN_COLORS: Record<TokenType, string> = {
  plain: "#cbd5e1",
  keyword: "#93c5fd",
  string: "#86efac",
  comment: "#64748b",
  number: "#fcd34d",
  function: "#c4b5fd",
  type: "#7dd3fc",
  operator: "#fca5a5",
  tag: "#f9a8d4",
  attr: "#fdba74",
  property: "#67e8f9",
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function highlightToHtml(code: string, language: string): string {
  return tokenize(code, language)
    .map((t) => `<span style="color:${TOKEN_COLORS[t.type]}">${escapeHtml(t.text)}</span>`)
    .join("");
}

export function normalizeIndent(code: string): string {
  return code
    .replace(/\r\n/g, "\n")
    .replace(/\t/g, "    ")
    .replace(/ +$/gm, "")
    .replace(/^\n+|\n+$/g, "");
}
