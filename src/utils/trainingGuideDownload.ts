import trainingGuideMarkdown from '../../TRAINING_WORKFLOW_GUIDE.md?raw';
import { triggerFileDownload } from './databaseBackup';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInline(raw: string): string {
  let out = escapeHtml(raw);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return out;
}

export function markdownToPrintableDocHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const html: string[] = [];
  let inCode = false;
  let codeLines: string[] = [];
  let inList: 'ul' | 'ol' | null = null;
  let inTable = false;

  const closeList = () => {
    if (inList) {
      html.push(`</${inList}>`);
      inList = null;
    }
  };
  const closeTable = () => {
    if (inTable) {
      html.push('</tbody></table>');
      inTable = false;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.trim().startsWith('```')) {
      closeList();
      closeTable();
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        html.push(`<pre>${escapeHtml(codeLines.join('\n'))}</pre>`);
        inCode = false;
        codeLines = [];
      }
      continue;
    }
    if (inCode) {
      codeLines.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      closeList();
      closeTable();
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      closeList();
      closeTable();
      html.push('<hr />');
      continue;
    }

    // Markdown table
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      closeList();
      const cells = trimmed
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) {
        continue;
      }
      if (!inTable) {
        const nextLine = (lines[i + 1] || '').trim();
        const isHeader = nextLine.startsWith('|') && /---/.test(nextLine);
        html.push('<table>');
        if (isHeader) {
          html.push(
            `<thead><tr>${cells.map((c) => `<th>${formatInline(c)}</th>`).join('')}</tr></thead><tbody>`
          );
        } else {
          html.push(
            `<tbody><tr>${cells.map((c) => `<td>${formatInline(c)}</td>`).join('')}</tr>`
          );
        }
        inTable = true;
      } else {
        html.push(`<tr>${cells.map((c) => `<td>${formatInline(c)}</td>`).join('')}</tr>`);
      }
      continue;
    } else {
      closeTable();
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      closeList();
      const level = headingMatch[1].length;
      html.push(`<h${level}>${formatInline(headingMatch[2])}</h${level}>`);
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      closeList();
      html.push(`<blockquote>${formatInline(trimmed.replace(/^>\s?/, ''))}</blockquote>`);
      continue;
    }

    // Checklist or unordered list
    const ulMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (ulMatch) {
      if (inList === 'ol') closeList();
      if (!inList) {
        html.push('<ul>');
        inList = 'ul';
      }
      const itemText = ulMatch[1].replace(/^\[ \]\s*/, '☐ ').replace(/^\[x\]\s*/i, '☑ ');
      html.push(`<li>${formatInline(itemText)}</li>`);
      continue;
    }

    // Ordered list
    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (inList === 'ul') closeList();
      if (!inList) {
        html.push('<ol>');
        inList = 'ol';
      }
      html.push(`<li>${formatInline(olMatch[1])}</li>`);
      continue;
    }

    closeList();
    html.push(`<p>${formatInline(trimmed)}</p>`);
  }

  closeList();
  closeTable();

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>Assist CRM 4 Travellers — Module-Wise Training &amp; Workflow Guide</title>
  <style>
    body { font-family: Calibri, Arial, sans-serif; color: #1b2228; line-height: 1.5; max-width: 820px; margin: 24px auto; padding: 0 20px; font-size: 11pt; }
    h1 { font-size: 20pt; color: #122620; border-bottom: 2px solid #d97706; padding-bottom: 6px; margin-top: 0; }
    h2 { font-size: 15pt; color: #122620; margin-top: 22px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    h3 { font-size: 12.5pt; color: #b45309; margin-top: 16px; }
    h4 { font-size: 11pt; color: #1f2937; margin-top: 12px; }
    p { margin: 6px 0; }
    ul, ol { margin: 6px 0 10px 22px; padding: 0; }
    li { margin: 3px 0; }
    blockquote { border-left: 3px solid #d97706; background: #fffbeb; padding: 8px 12px; margin: 10px 0; color: #374151; }
    code { font-family: Consolas, monospace; background: #f3f4f6; padding: 1px 4px; border-radius: 3px; font-size: 9.5pt; }
    pre { font-family: Consolas, monospace; background: #111827; color: #f9fafb; padding: 12px; border-radius: 6px; font-size: 9pt; white-space: pre-wrap; }
    table { border-collapse: collapse; width: 100%; margin: 10px 0 14px; font-size: 10pt; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; font-weight: bold; }
    hr { border: 0; border-top: 1px solid #e2e8f0; margin: 18px 0; }
  </style>
</head>
<body>
${html.join('\n')}
</body>
</html>`;
}

export function downloadTrainingGuideMarkdown(): void {
  triggerFileDownload(
    'Assist-CRM-Training-Workflow-Guide.md',
    trainingGuideMarkdown,
    'text/markdown;charset=utf-8'
  );
}

export function downloadTrainingGuideWordDoc(): void {
  const docHtml = markdownToPrintableDocHtml(trainingGuideMarkdown);
  triggerFileDownload(
    'Assist-CRM-Training-Workflow-Guide.doc',
    docHtml,
    'application/msword;charset=utf-8'
  );
}
