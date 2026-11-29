/**
 * Appends a trimmed text field to multipart form data.
 * `includeEmpty`: on update an empty value is still sent so clearing a field actually clears it.
 */
export const appendTextField = (
  formData: FormData,
  key: string,
  value: string | null | undefined,
  includeEmpty = false,
) => {
  const trimmed = value?.trim() ?? "";
  if (trimmed || includeEmpty) formData.append(key, trimmed);
};
