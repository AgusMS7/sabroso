import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTools, faTimes } from '@fortawesome/free-solid-svg-icons';

interface DevModeBannerProps {
  onDismiss?: () => void;
}

export const DevModeBanner: React.FC<DevModeBannerProps> = ({ onDismiss }) => {
  return (
    <div className="flex items-center justify-between bg-yellow-600 px-4 py-3 text-white">
      <div className="flex items-center gap-3">
        <FontAwesomeIcon icon={faTools} className="text-yellow-200" />
        <div>
          <span className="font-semibold">Modo Desarrollo</span>
          <span className="ml-2 text-yellow-100">
            Auth0 no disponible - usando autenticación simulada
          </span>
        </div>
      </div>
      {onDismiss && (
        <button onClick={onDismiss} className="text-yellow-200 transition-colors hover:text-white">
          <FontAwesomeIcon icon={faTimes} />
        </button>
      )}
    </div>
  );
};
