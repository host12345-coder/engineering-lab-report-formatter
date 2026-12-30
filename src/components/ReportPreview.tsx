"use client";

import katex from "katex";
import type { CSSProperties } from "react";
import type { DocumentItem, DocumentModel } from "@/lib/doc-model";
import { inlineToHtml } from "@/lib/markdown";
import { pageCss, titleCase } from "@/lib/styles";
import { tokenize, TOKEN_COLORS } from "@/lib/highlight";

function Equation({ latex }: { latex: string }) {
  let html = "";
  let failed = false;
  try {
    html = katex.renderToString(latex, { throwOnError: true, displayMode: true });
  } catch {
    failed = true;
  }
  if (failed) {
    return <span className="rounded bg-amber-50 px-2 py-1 font-mono text-[11px] text-amber-700">{latex}</span>;
  }
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

function CodeListing({ code, language }: { code: string; language: string }) {
  const lines = code.split("\n");
  return (
    <pre className="doc-code">
      <code>
        {lines.map((line, lineIndex) => (
          <div key={lineIndex} className="table-row">
            <span className="table-cell select-none pr-3 text-right text-[0.72em] text-slate-500">{lineIndex + 1}</span>
            <span className="table-cell whitespace-pre">
              {tokenize(line || " ", language).map((token, i) => (
                <span key={i} style={{ color: TOKEN_COLORS[token.type] }}>
                  {token.text}
                </span>
              ))}
            </span>
          </div>
        ))}
      </code>
    </pre>
  );
}

export function ReportPreview({
  model,
  showFrame = true,
  compact = false,
}: {
  model: DocumentModel;
  showFrame?: boolean;
  compact?: boolean;
}) {
  const { spec, report } = model;
  const sheetStyle: CSSProperties = {
    ...(showFrame ? pageCss(spec) : {}),
    fontFamily: spec.bodyFont,
    fontSize: `${compact ? Math.max(spec.bodySizePt - 1, 9) : spec.bodySizePt}pt`,
    lineHeight: spec.lineSpacing,
    textAlign: spec.alignment,
    paddingTop: showFrame ? undefined : 0,
  };

  const headingStyle: CSSProperties = {
    fontFamily: spec.headingFont,
    fontSize: `${spec.headingSizePt.h1}pt`,
    fontWeight: 700,
    textAlign: spec.key === "ACM" ? "left" : "center",
    fontVariant: spec.key === "IEEE" ? "small-caps" : "normal",
    marginTop: "1.2em",
    marginBottom: "0.35em",
  };

  const paragraphClass = spec.alignment === "justify" ? "text-justify" : "text-left";

  return (
    <div className={showFrame ? "doc-sheet" : ""} style={sheetStyle}>
      {spec.runningHead && showFrame && (
        <div className="doc-running-head">
          <span>{report.title.slice(0, 52)}</span>
          <span>1</span>
        </div>
      )}

      <h1
        className="doc-title"
        style={{
          fontSize: `${spec.titleSizePt}pt`,
          fontFamily: spec.key === "ACM" ? spec.headingFont : spec.bodyFont,
          fontWeight: 700,
        }}
      >
        {spec.key === "APA" ? titleCase(report.title) : report.title}
      </h1>

      {(report.studentName || report.studentId) && (
        <p className="doc-meta" style={{ fontSize: "0.95em" }}>
          {[report.studentName, report.studentId && `Roll ${report.studentId}`].filter(Boolean).join(" · ")}
        </p>
      )}
      <p className="doc-meta" style={{ fontSize: "0.82em", color: "#4b5563" }}>
        {[report.department, report.institution].filter(Boolean).join(" · ")}
      </p>
      <p className="doc-meta" style={{ fontSize: "0.82em", color: "#4b5563" }}>
        {[report.course, report.subject, report.experimentNumber && `Experiment ${report.experimentNumber}`, report.experimentDate]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {report.instructor && (
        <p className="doc-meta" style={{ fontSize: "0.82em", color: "#4b5563" }}>
          Instructor: {report.instructor}
        </p>
      )}

      {report.abstract.trim() && (
        <p className={`doc-abstract ${paragraphClass}`}>
          <strong style={{ fontStyle: spec.key === "IEEE" ? "italic" : "normal" }}>
            {spec.abstractLabel}
            {spec.key === "IEEE" ? "—" : ":"}
          </strong>{" "}
          {report.abstract}
        </p>
      )}
      {report.keywords.trim() && (
        <p style={{ marginBottom: "0.8em" }}>
          <em>
            <strong>{spec.keywordLabel}:</strong>
          </em>{" "}
          {report.keywords}
        </p>
      )}

      {model.sections.map((section, index) => (
        <section key={`${section.id}-${index}`}>
          <h2 className="doc-heading" style={headingStyle}>
            {section.label ? `${section.label} ` : ""}
            {spec.headingCase === "upper" ? section.heading.toUpperCase() : spec.key === "APA" ? titleCase(section.heading) : section.heading}
          </h2>
          {section.items.map((item, itemIndex) => (
            <Item key={itemIndex} item={item} paragraphClass={paragraphClass} specKey={spec.key} />
          ))}
        </section>
      ))}

      {model.references.length > 0 && (
        <section>
          <h2 className="doc-heading" style={headingStyle}>
            {spec.referenceLabel}
          </h2>
          {model.references.map((reference, index) => (
            <p
              key={index}
              className={`doc-reference ${spec.referenceNumbered ? "hanging" : "hanging"}`}
              style={{ fontSize: spec.key === "APA" ? "0.95em" : "0.88em", textAlign: "left" }}
            >
              {spec.referenceNumbered ? `[${index + 1}]` : null}
              <span>{reference.text}</span>
            </p>
          ))}
        </section>
      )}

      {showFrame && <div className="doc-page-number">1</div>}
    </div>
  );
}

function Item({
  item,
  paragraphClass,
  specKey,
}: {
  item: DocumentItem;
  paragraphClass: string;
  specKey: DocumentModel["style"];
}) {
  switch (item.type) {
    case "paragraph":
      return (
        <p
          className={`mb-2 ${paragraphClass}`}
          style={{ marginBottom: specKey === "APA" ? "0.7em" : "0.55em" }}
          dangerouslySetInnerHTML={{ __html: inlineToHtml(item.text) }}
        />
      );
    case "subheading":
      return <h3 className="doc-subheading">{item.text}</h3>;
    case "bullets":
      return (
        <ul className="mb-3 list-disc space-y-1 pl-6" style={{ textAlign: "left" }}>
          {item.items.map((entry, index) => (
            <li key={index} dangerouslySetInnerHTML={{ __html: inlineToHtml(entry) }} />
          ))}
        </ul>
      );
    case "numbers":
      return (
        <ol className="mb-3 list-decimal space-y-1 pl-6" style={{ textAlign: "left" }}>
          {item.items.map((entry, index) => (
            <li key={index} dangerouslySetInnerHTML={{ __html: inlineToHtml(entry) }} />
          ))}
        </ol>
      );
    case "equation":
      return (
        <div className="doc-equation">
          <span className="eq-body">
            <Equation latex={item.latex} />
          </span>
          <span className="eq-number">({item.number})</span>
        </div>
      );
    case "code":
      return (
        <div style={{ margin: "0.6rem 0" }}>
          <p
            className="doc-caption"
            style={{ fontSize: "0.85em", fontWeight: specKey === "IEEE" ? 400 : 600, fontStyle: specKey === "IEEE" ? "italic" : "normal", textAlign: specKey === "IEEE" ? "center" : "left" }}
          >
            {specKey === "IEEE" ? `Listing ${item.number}. ${item.caption}` : specKey === "ACM" ? `Listing ${item.number}: ${item.caption}` : `Code Listing ${item.number}`}
          </p>
          <CodeListing code={item.code} language={item.language} />
          {specKey === "APA" && <p style={{ fontSize: "0.85em", fontStyle: "italic" }}>{item.caption}</p>}
        </div>
      );
    case "figure":
      return (
        <figure className="doc-figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.dataUrl}
            alt={item.alt}
            style={{ width: `${item.width}%`, border: "1px solid #e5e7eb", borderRadius: 4 }}
          />
          <figcaption className="doc-caption" style={{ fontSize: "0.85em", textAlign: "center" }}>
            {specKey === "APA" ? (
              <>
                <strong>{item.caption.split("\n")[0]}</strong>
                <br />
                <em>{item.caption.split("\n").slice(1).join(" ")}</em>
              </>
            ) : (
              item.caption
            )}
          </figcaption>
        </figure>
      );
    case "table":
      return (
        <table className="doc-table">
          <caption
            style={{
              fontWeight: specKey === "IEEE" ? 400 : 700,
              fontVariant: specKey === "IEEE" ? "small-caps" : "normal",
              textAlign: specKey === "ACM" ? "left" : "center",
              fontStyle: specKey === "APA" ? "italic" : "normal",
            }}
          >
            {item.caption}
          </caption>
          <thead>
            <tr>
              {item.columns.map((column, index) => (
                <th key={index}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {item.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {item.columns.map((_, cellIndex) => (
                  <td key={cellIndex}>{row[cellIndex] ?? ""}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    default:
      return null;
  }
}
