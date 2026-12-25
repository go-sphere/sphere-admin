/** One entry of a select, a combobox, a radio group or a list of checkboxes. */
export interface Option<T extends string | number = string> {
  value: T;
  label: string;
  /** A second line, where the control has room for one. */
  description?: string;
  disabled?: boolean;
}
