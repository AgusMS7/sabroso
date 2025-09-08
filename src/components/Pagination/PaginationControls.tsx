import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { Button } from '../Botones/Button';

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  itemsPerPage: number;
  totalItems: number;
}

export const PaginationControls: React.FC<PaginationControlsProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  itemsPerPage,
  totalItems,
}) => {
  if (totalPages <= 1) {
    return null; // No mostrar controles si hay 1 página o menos
  }

  const handlePrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  // Generar números de página con lógica (ej. mostrar solo algunos)
  // Por simplicidad, mostraremos un rango simple alrededor de la página actual.
  const pageNumbers = [];
  const maxPagesToShow = 5; // Máximo de números de página a mostrar (ej. 1 ... 4 5 6 ... 10)
  const halfPagesToShow = Math.floor(maxPagesToShow / 2);

  let startPage = Math.max(1, currentPage - halfPagesToShow);
  let endPage = Math.min(totalPages, currentPage + halfPagesToShow);

  if (currentPage - halfPagesToShow <= 1) {
    endPage = Math.min(totalPages, maxPagesToShow);
  }
  if (currentPage + halfPagesToShow >= totalPages) {
    startPage = Math.max(1, totalPages - maxPagesToShow + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    pageNumbers.push(i);
  }

  const firstItem = (currentPage - 1) * itemsPerPage + 1;
  const lastItem = Math.min(currentPage * itemsPerPage, totalItems);

  // Validar que los valores sean números válidos
  const safeFirstItem = isNaN(firstItem) ? 0 : firstItem;
  const safeLastItem = isNaN(lastItem) ? 0 : lastItem;
  const safeTotalItems = isNaN(totalItems) ? 0 : totalItems;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between mt-6 pt-4 border-t border-border-dark-subtle text-sm text-text-dark-secondary">
      <div>
        Mostrando <span className="font-semibold text-text-dark-primary">{safeFirstItem}</span>-
        <span className="font-semibold text-text-dark-primary">{safeLastItem}</span> de
        <span className="font-semibold text-text-dark-primary"> {safeTotalItems}</span> resultados
      </div>
      <div className="flex items-center gap-2 mt-3 sm:mt-0">
        {/* Botón Anterior con botón HTML nativo */}
        <button
          onClick={handlePrevious}
          disabled={currentPage === 1}
          className={`px-3 py-1.5 rounded-md transition-colors flex items-center justify-center ${
            currentPage === 1 
              ? 'bg-dark-hover text-text-dark-secondary/50 cursor-not-allowed' 
              : 'bg-dark-hover hover:bg-dark-hover-strong text-text-dark-secondary hover:text-accent-cyan'
          }`}
          title="Página Anterior"
        >
          <FontAwesomeIcon icon={faChevronLeft} />
        </button>

        {startPage > 1 && (
          <>
            <Button 
              type="button"
              callback={() => onPageChange(1)} 
              content="1" 
              className={`px-3 py-1.5 rounded-md text-sm ${
                1 === currentPage 
                  ? 'bg-accent-cyan text-dark-primary' 
                  : 'bg-dark-hover hover:bg-dark-hover-strong text-text-dark-secondary'
              }`} 
            />
            {startPage > 2 && <span className="px-2 text-text-dark-secondary">...</span>}
          </>
        )}

        {pageNumbers.map((number) => (
          <Button
            key={number}
            type="button"
            callback={() => onPageChange(number)}
            content={number.toString()}
            className={`px-3 py-1.5 rounded-md text-sm ${
              number === currentPage 
                ? 'bg-accent-cyan text-dark-primary font-semibold' 
                : 'bg-dark-hover hover:bg-dark-hover-strong text-text-dark-secondary hover:text-accent-cyan'
            }`}
          />
        ))}

        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && <span className="px-2 text-text-dark-secondary">...</span>}
            <Button 
              type="button"
              callback={() => onPageChange(totalPages)} 
              content={totalPages.toString()} 
              className={`px-3 py-1.5 rounded-md text-sm ${
                totalPages === currentPage 
                  ? 'bg-accent-cyan text-dark-primary' 
                  : 'bg-dark-hover hover:bg-dark-hover-strong text-text-dark-secondary'
              }`} 
            />
          </>
        )}

        {/* Botón Siguiente con botón HTML nativo */}
        <button
          onClick={handleNext}
          disabled={currentPage === totalPages}
          className={`px-3 py-1.5 rounded-md transition-colors flex items-center justify-center ${
            currentPage === totalPages 
              ? 'bg-dark-hover text-text-dark-secondary/50 cursor-not-allowed' 
              : 'bg-dark-hover hover:bg-dark-hover-strong text-text-dark-secondary hover:text-accent-cyan'
          }`}
          title="Página Siguiente"
        >
          <FontAwesomeIcon icon={faChevronRight} />
        </button>
      </div>
    </div>
  );
}; 