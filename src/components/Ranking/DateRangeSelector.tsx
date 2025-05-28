import React from 'react';
import DatePicker, { registerLocale } from 'react-datepicker';
import es from 'date-fns/locale/es';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendarDays } from '@fortawesome/free-solid-svg-icons';
import 'react-datepicker/dist/react-datepicker.css';
import '../../components/Formularios/DatePickerStyles.css';

registerLocale('es', es);

interface DateRangeSelectorProps {
  startDate: Date | null;
  endDate: Date | null;
  onChange: (dates: [Date | null, Date | null]) => void;
  loading?: boolean;
}

export const DateRangeSelector: React.FC<DateRangeSelectorProps> = ({
  startDate,
  endDate,
  onChange,
  loading = false
}) => {
  const setQuickFilter = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    onChange([start, end]);
  };

  return (
    <div>
      <label htmlFor="date-range-picker" className="block text-sm font-semibold text-text-dark-secondary mb-1.5">
        Seleccione Rango de Fechas <FontAwesomeIcon icon={faCalendarDays} className="ml-1"/>
      </label>
      <DatePicker
        selectsRange={true}
        startDate={startDate}
        endDate={endDate}
        onChange={onChange}
        isClearable={true}
        dateFormat="dd/MM/yyyy"
        locale="es"
        placeholderText="Desde - Hasta"
        className="w-full px-4 py-2.5 bg-dark-input text-text-dark-primary border border-border-dark-text-input rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-accent-cyan transition-colors duration-300 shadow-sm"
        calendarClassName="cyberchic-datepicker"
        wrapperClassName="w-full"
        disabled={loading}
      />
      
      {/* Filtros rápidos */}
      <div className="flex flex-wrap gap-2 mt-3">
        <button
          onClick={() => setQuickFilter(7)}
          disabled={loading}
          className="px-3 py-1 text-xs bg-dark-hover hover:bg-accent-cyan hover:text-dark-primary text-text-dark-secondary rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Últimos 7 días
        </button>
        <button
          onClick={() => setQuickFilter(30)}
          disabled={loading}
          className="px-3 py-1 text-xs bg-dark-hover hover:bg-accent-cyan hover:text-dark-primary text-text-dark-secondary rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Últimos 30 días
        </button>
        <button
          onClick={() => setQuickFilter(90)}
          disabled={loading}
          className="px-3 py-1 text-xs bg-dark-hover hover:bg-accent-cyan hover:text-dark-primary text-text-dark-secondary rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Últimos 3 meses
        </button>
        <button
          onClick={() => setQuickFilter(365)}
          disabled={loading}
          className="px-3 py-1 text-xs bg-dark-hover hover:bg-accent-cyan hover:text-dark-primary text-text-dark-secondary rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Último año
        </button>
      </div>
    </div>
  );
};
