import React, { useMemo } from 'react';
import katex from 'katex';
import {
  looksLikeFormulaBlock,
  normalizeAlgebraToLatex,
} from '../utils/relationalAlgebra';

interface MathFormulaProps {
  latex: string;
  displayMode?: boolean;
  boxed?: boolean;
  className?: string;
}

/**
 * Safe KaTeX formula renderer (trust: false) designed for dark & light surfaces.
 * Automatically normalizes Unicode relational algebra symbols (π, σ, ⋈, ∨, ∧) to KaTeX.
 */
export const MathFormula: React.FC<MathFormulaProps> = ({
  latex,
  displayMode = true,
  boxed = false,
  className = '',
}) => {
  const html = useMemo(() => {
    const normalized = normalizeAlgebraToLatex(latex, boxed);
    if (!normalized) return '';
    try {
      return katex.renderToString(normalized, {
        displayMode,
        throwOnError: false,
        strict: false,
        trust: false,
        output: 'html',
      });
    } catch {
      return '';
    }
  }, [latex, displayMode, boxed]);

  if (!html) {
    return (
      <span dir="ltr" className={`font-mono text-xs ${className}`}>
        {latex}
      </span>
    );
  }

  return (
    <span
      dir="ltr"
      className={`ra-katex ${displayMode ? 'block overflow-x-auto max-w-full py-1' : 'inline-block align-middle'} ${className}`}
      // KaTeX renderToString output with trust: false is sanitized math markup.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

interface MixedMathTextProps {
  text: string;
  className?: string;
  formulaClassName?: string;
}

const MATH_TOKEN_REGEX =
  /(\\\[[\s\S]*?\\\]|\$\$[\s\S]*?\$\$|\\boxed\{[\s\S]*?\}|\$[^$\n]+\$)/g;

/**
 * Renders French/Arabic prose seamlessly mixed with inline or block KaTeX math expressions.
 * Also handles strings that are a bare relational algebra expression (no delimiters).
 */
export const MixedMathText: React.FC<MixedMathTextProps> = ({
  text,
  className = '',
  formulaClassName = '',
}) => {
  if (!text) return null;

  const hasExplicitDelimiters = MATH_TOKEN_REGEX.test(text);
  MATH_TOKEN_REGEX.lastIndex = 0;

  if (!hasExplicitDelimiters) {
    if (looksLikeFormulaBlock(text)) {
      return (
        <MathFormula
          latex={text}
          displayMode
          boxed={/^\\boxed/.test(text.trim())}
          className={formulaClassName}
        />
      );
    }
    return <span className={className}>{text}</span>;
  }

  const parts = text.split(MATH_TOKEN_REGEX);
  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith('\\[') && part.endsWith('\\]')) {
          return (
            <MathFormula
              key={idx}
              latex={part.slice(2, -2)}
              displayMode
              className={`my-2 ${formulaClassName}`}
            />
          );
        }
        if (part.startsWith('$$') && part.endsWith('$$')) {
          return (
            <MathFormula
              key={idx}
              latex={part.slice(2, -2)}
              displayMode
              className={`my-2 ${formulaClassName}`}
            />
          );
        }
        if (part.startsWith('\\boxed{') && part.endsWith('}')) {
          return (
            <MathFormula
              key={idx}
              latex={part}
              displayMode
              className={`my-2 ${formulaClassName}`}
            />
          );
        }
        if (part.startsWith('$') && part.endsWith('$')) {
          return (
            <MathFormula
              key={idx}
              latex={part.slice(1, -1)}
              displayMode={false}
              className={`mx-1 ${formulaClassName}`}
            />
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
};
