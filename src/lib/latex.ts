/**
 * Small LaTeX → Unicode converter used by the DOCX / PDF pipelines and by the
 * equation chips in the editor. Browser previews use KaTeX for full fidelity.
 * It is deliberately conservative: anything it cannot map is shown verbatim so
 * students can see the raw LaTeX rather than silently losing a symbol.
 */

const SYMBOLS: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε",
  zeta: "ζ", eta: "η", theta: "θ", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ",
  nu: "ν", xi: "ξ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", upsilon: "υ",
  phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π",
  Sigma: "Σ", Upsilon: "Υ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
  times: "×", cdot: "·", div: "÷", pm: "±", mp: "∓", leq: "≤", le: "≤",
  geq: "≥", ge: "≥", neq: "≠", ne: "≠", approx: "≈", equiv: "≡", sim: "∼",
  propto: "∝", infty: "∞", partial: "∂", nabla: "∇", sum: "∑", prod: "∏",
  int: "∫", oint: "∮", sqrt: "√", angle: "∠", degree: "°", circ: "∘",
  rightarrow: "→", to: "→", leftarrow: "←", leftrightarrow: "↔",
  Rightarrow: "⇒", Leftarrow: "⇐", in: "∈", notin: "∉", subset: "⊂",
  cup: "∪", cap: "∩", forall: "∀", exists: "∃", therefore: "∴",
  ldots: "…", dots: "…", cdots: "⋯", prime: "′", ell: "ℓ",
  begin: "", end: "", left: "", right: "", displaystyle: "", limits: "",
  quad: "  ", qquad: "    ", ",": " ", ";": " ", ":": " ", "!": "",
  mathrm: "", mathbf: "", mathit: "", text: "", operatorname: "", boldsymbol: "",
};

const SUP: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶",
  "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻", "=": "⁼", "(": "⁽",
  ")": "⁾", n: "ⁿ", i: "ⁱ", x: "ˣ", T: "ᵀ", "′": "′",
};

const SUB: Record<string, string> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆",
  "7": "₇", "8": "₈", "9": "₉", "+": "₊", "-": "₋", "=": "₌", "(": "₍",
  ")": "₎", a: "ₐ", e: "ₑ", i: "ᵢ", j: "ⱼ", n: "ₙ", o: "ₒ", r: "ᵣ",
  u: "ᵤ", v: "ᵥ", x: "ₓ",
};

function mapScript(text: string, table: Record<string, string>, marker: string): string {
  const mapped = [...text].map((ch) => table[ch] ?? null);
  if (mapped.every((ch) => ch !== null)) return mapped.join("");
  return marker === "^" ? `^(${text})` : `_(${text})`;
}

/** Extract the content of the first balanced brace group starting at `start` (index of `{`). */
function braceGroup(input: string, start: number): { content: string; end: number } | null {
  if (input[start] !== "{") {
    const single = input[start];
    if (single === undefined) return null;
    return { content: single, end: start + 1 };
  }
  let depth = 0;
  for (let i = start; i < input.length; i += 1) {
    if (input[i] === "{") depth += 1;
    else if (input[i] === "}") {
      depth -= 1;
      if (depth === 0) return { content: input.slice(start + 1, i), end: i + 1 };
    }
  }
  return null;
}

export function latexToUnicode(latex: string): string {
  let out = "";
  let i = 0;
  const src = latex.trim();
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\") {
      const match = /^\\([A-Za-z]+|.)/.exec(src.slice(i));
      if (!match) {
        out += ch;
        i += 1;
        continue;
      }
      const name = match[1];
      i += match[0].length;
      if (name === "frac") {
        const num = braceGroup(src, i);
        const den = num ? braceGroup(src, num.end) : null;
        if (num && den) {
          out += `(${latexToUnicode(num.content)})/(${latexToUnicode(den.content)})`;
          i = den.end;
          continue;
        }
      }
      if (name === "sqrt") {
        let j = i;
        let index = "";
        if (src[j] === "[") {
          const close = src.indexOf("]", j);
          if (close > -1) {
            index = latexToUnicode(src.slice(j + 1, close));
            j = close + 1;
          }
        }
        const group = braceGroup(src, j);
        if (group) {
          out += `${index ? `${index}√` : "√"}(${latexToUnicode(group.content)})`;
          i = group.end;
          continue;
        }
      }
      if (name in SYMBOLS) {
        out += SYMBOLS[name];
        // Consume a following argument for formatting commands such as \text{...}
        if (["text", "mathrm", "mathbf", "mathit", "operatorname", "boldsymbol"].includes(name)) {
          const group = braceGroup(src, i);
          if (group) {
            out += latexToUnicode(group.content);
            i = group.end;
          }
        }
        continue;
      }
      out += `\\${name}`;
      continue;
    }
    if (ch === "^" || ch === "_") {
      const group = braceGroup(src, i + 1);
      if (group) {
        out += mapScript(latexToUnicode(group.content), ch === "^" ? SUP : SUB, ch);
        i = group.end;
        continue;
      }
    }
    if (ch === "{" || ch === "}") {
      i += 1;
      continue;
    }
    if (ch === "~") {
      out += " ";
      i += 1;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out.replace(/\s{3,}/g, "  ").trim();
}
