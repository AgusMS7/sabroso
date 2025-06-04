/**
 * Convierte un objeto JavaScript a FormData para su envío a través de multipart/form-data
 * @param obj - El objeto a convertir
 * @param form - FormData opcional para reutilizar
 * @param namespace - Namespace opcional para campos anidados
 * @returns FormData listo para envío
 */
export function objectToFormData(obj: any, form?: FormData, namespace?: string): FormData {
  const fd = form || new FormData();
  let formKey: string;

  for (const property in obj) {
    if (obj.hasOwnProperty(property) && obj[property] !== undefined && obj[property] !== null) {
      formKey = namespace ? `${namespace}[${property}]` : property;

      if (obj[property] instanceof Date) {
        fd.append(formKey, obj[property].toISOString());
      } else if (obj[property] instanceof File) {
        fd.append(formKey, obj[property]);
      } else if (obj[property] instanceof Blob) {
        fd.append(formKey, obj[property]);
      } else if (typeof obj[property] === 'object' && !(obj[property] instanceof File) && !(obj[property] instanceof Blob)) {
        if (Array.isArray(obj[property])) {
          obj[property].forEach((item: any, index: number) => {
            if (typeof item === 'object' && !(item instanceof File) && !(item instanceof Blob)) {
              objectToFormData(item, fd, `${formKey}[${index}]`);
            } else {
              fd.append(`${formKey}[${index}]`, item);
            }
          });
        } else {
          objectToFormData(obj[property], fd, formKey);
        }
      } else {
        fd.append(formKey, obj[property]);
      }
    }
  }

  return fd;
}
