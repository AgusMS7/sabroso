import React from 'react';
// import './EbCard.css'; // Ya no es necesario si todos los estilos están en Tailwind

interface EbCardProps {
  imagenUrl?: string;
  titulo: string;
  descripcion: string;
  precio?: string; // Podría ser string para formatear con moneda, o number
  accion?: React.ReactNode; // Para pasar un EbButton u otro elemento interactivo
  className?: string;
}

const EbCard: React.FC<EbCardProps> = ({
  imagenUrl,
  titulo,
  descripcion,
  precio,
  accion,
  className,
}) => {
  return (
    <div
      className={`bg-dark-surface rounded-card shadow-card-dark overflow-hidden flex flex-col transition-all duration-300 ease-in-out hover:-translate-y-1 hover:shadow-xl ${className || ''}`}
    >
      {imagenUrl && (
        <img src={imagenUrl} alt={titulo} className="w-full h-52 object-cover" /> // h-52 es 13rem o 208px, similar a los 200px originales. Ajusta si es necesario.
      )}
      <div className="p-container-x flex flex-col flex-grow">
        <h3 className="font-display text-2xl text-text-dark-primary mb-2">{titulo}</h3>
        <p className="font-sans text-sm text-text-dark-secondary mb-4 flex-grow">{descripcion}</p>
        {precio && <p className="font-sans text-xl font-bold text-accent-cyan mb-4 text-right">{precio}</p>}
        {accion && <div className="mt-auto self-end pb-4 pr-4">{accion}</div>}
      </div>
    </div>
  );
};

export default EbCard; 