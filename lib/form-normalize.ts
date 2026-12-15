/**
 * Al perder foco, transforma el valor de un campo de React Hook Form a
 * mayúsculas si la base de datos persiste ese atributo en mayúsculas.
 */
export function uppercaseOnBlur(field: {
  value?: unknown;
  onChange: (value: string) => void;
  onBlur: () => void;
}) {
  return () => {
    const current = typeof field.value === "string" ? field.value : "";
    const next = current.toUpperCase();
    if (next !== current) {
      field.onChange(next);
    }
    field.onBlur();
  };
}
