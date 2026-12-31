export interface SourceLineRange {
  line: number;
  start: number;
  end: number;
}

export function getSourceLineRange(source: string, requestedLine: number): SourceLineRange {
  const lineStarts = [0];
  for (const match of source.matchAll(/\r\n|\n|\r/g)) {
    if (match.index !== undefined) {
      lineStarts.push(match.index + match[0].length);
    }
  }

  const line = Math.max(1, Math.min(lineStarts.length, Math.trunc(Number.isFinite(requestedLine) ? requestedLine : 1)));
  const start = lineStarts[line - 1];
  const nextBreak = source.slice(start).search(/\r\n|\n|\r/);
  return {
    line,
    start,
    end: nextBreak < 0 ? source.length : start + nextBreak,
  };
}
