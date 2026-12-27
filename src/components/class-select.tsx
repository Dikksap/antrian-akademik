export function ClassSelect({
  classes,
  defaultValue,
  required,
}: {
  classes: { name: string }[];
  defaultValue?: string | null;
  required?: boolean;
}) {
  return (
    <select name="kelas" defaultValue={defaultValue ?? ""} required={required}>
      <option value="">Pilih kelas</option>
      {classes.map(({ name }) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </select>
  );
}
