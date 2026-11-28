export const parseUnidadDeMedida = (cadena: string) => {
  return cadena.toLowerCase() === 'unidaddemedida' ? 'Unidad de Medida' : cadena;
};
export const addSpaceBeforeUppercase = (text: string) => {
  return text.replace(/([A-Z])/g, ' $1');
};

export const parseDate = (date: Date) => {
  // Formato ISO simplificado YYYY-MM-DD que es compatible con la mayoría de APIs
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0'); // Los meses en JS son 0-indexed
  const day = String(date.getDate()).padStart(2, '0');
  
  return `${year}-${month}-${day}`;
};

