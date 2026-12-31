/**
 * Strips common lightweight TypeScript annotations (type aliases, interfaces,
 * variable/parameter type annotations, return types, and `as Type` assertions)
 * so pasted TypeScript scene scripts can execute safely inside the isolated
 * browser sandbox without pulling a compiler into the bundle.
 */
export function stripBasicTypeScriptSyntax(source: string): string {
  let code = source.replace(/\r\n/g, '\n');

  // Remove standalone interface blocks: `interface Foo { ... }`
  code = code.replace(/^\s*(?:export\s+)?interface\s+[A-Za-z_$][\w$]*\s*\{[\s\S]*?^\s*\}/gm, '');

  // Remove standalone single-line type aliases: `type Foo = ...;`
  code = code.replace(/^\s*(?:export\s+)?type\s+[A-Za-z_$][\w$]*\s*=\s*[^;\n]+;?/gm, '');

  // Strip `const/let/var name: Type =`
  code = code.replace(
    /\b(const|let|var)\s+([A-Za-z_$][\w$]*)\s*:\s*[A-Za-z_$][\w$<>\[\]\s|&,'"]*(?=\s*=)/g,
    '$1 $2',
  );

  // Strip simple `as Type` assertions
  code = code.replace(/\s+as\s+(?:const|[A-Za-z_$][\w$<>\[\]|&]*)/g, '');

  // Strip function parameter type annotations inside `(a: string, b: number)`
  code = code.replace(
    /\(([^()\n]*)\)(\s*:\s*[A-Za-z_$][\w$<>\[\]|&\s]*)?(\s*=>|\s*\{)/g,
    (_full, params: string, _ret: string | undefined, tail: string) => {
      const cleanedParams = params.replace(
        /([A-Za-z_$][\w$]*)\s*\??\s*:\s*[A-Za-z_$][\w$<>\[\]|&\s]*/g,
        '$1',
      );
      return `(${cleanedParams})${tail}`;
    },
  );

  return code;
}
