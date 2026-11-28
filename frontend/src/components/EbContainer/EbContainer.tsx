import React from 'react';
// import './EbContainer.css'; // Ya no es necesario si todos los estilos están en Tailwind

interface EbContainerProps {
  children: React.ReactNode;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
  narrow?: boolean;
  noPaddingX?: boolean;
  noPaddingY?: boolean;
}

const EbContainer: React.FC<EbContainerProps> = ({
  children,
  className,
  as: Tag = 'div',
  narrow,
  noPaddingX,
  noPaddingY,
}) => {
  let baseClasses = 'w-full mx-auto';
  if (!noPaddingX) {
    baseClasses += ' px-container-x';
  }
  if (!noPaddingY) {
    baseClasses += ' py-container-y';
  }
  if (narrow) {
    baseClasses += ' max-w-screen-lg'; // Tailwind para ~1024px. screen-xl para ~1280px
  } else {
    baseClasses += ' max-w-screen-xl'; // Tailwind para ~1280px
  }

  return (
    <Tag className={`${baseClasses} ${className || ''}`}>
      {children}
    </Tag>
  );
};

export default EbContainer; 