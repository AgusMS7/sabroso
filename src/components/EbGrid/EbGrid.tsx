import React from 'react';
// import './EbGrid.css'; // Ya no es necesario

interface EbGridProps {
  children: React.ReactNode;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
  // Las props `cols` y `gap` se eliminan en favor de clases de Tailwind directas
  // para mayor flexibilidad y consistencia con el ecosistema Tailwind.
  // Ejemplo de uso: <EbGrid className="grid-cols-3 gap-4">...</EbGrid>
}

const EbGrid: React.FC<EbGridProps> = ({ children, className, as: Tag = 'div' }) => {
  // La clase base `grid` se aplicará aquí o se espera que esté en `className`.
  // Es más idiomático de Tailwind incluirla directamente en `className`.
  const combinedClassName = `grid ${className || ''}`.trim();

  return (
    <Tag className={combinedClassName}>
      {children}
    </Tag>
  );
};

export default EbGrid; 