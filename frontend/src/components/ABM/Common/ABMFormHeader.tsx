import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faFloppyDisk } from '@fortawesome/free-solid-svg-icons';
import { Button } from '../../Botones/Button';
import { useState } from 'react';
import { ConfirmationModal } from '../../Modal/ConfirmationModal';

interface ABMFormHeaderProps {
  title: string;
  backPath?: string;
  onSave?: () => void;
  saving?: boolean;
  icon?: any;
  hideRight?: boolean;
  // If true, show confirmation when pressing back (e.g. unsaved changes)
  confirmOnBack?: boolean;
  // If true, show confirmation when pressing save
  confirmOnSave?: boolean;
  // Optional custom back handler (used when detail is embedded in a parent view)
  onBack?: () => void;
  // Optional custom right content (e.g., icon action)
  rightContent?: JSX.Element;
}

export const ABMFormHeader = ({ title, backPath, onSave, saving = false, icon, hideRight = false, confirmOnBack = false, confirmOnSave = false, onBack, rightContent }: ABMFormHeaderProps) => {
  const navigate = useNavigate();
  const [showBackConfirm, setShowBackConfirm] = useState(false);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);

  const handleBack = () => {
    if (onBack) onBack();
    else if (backPath) navigate(backPath);
    else navigate(-1);
  };

  const handleBackClick = () => {
    if (confirmOnBack) setShowBackConfirm(true);
    else handleBack();
  };

  const handleSaveClick = () => {
    if (confirmOnSave) setShowSaveConfirm(true);
    else onSave?.();
  };

  return (
    <>
      <div className="bg-dark-surface border border-border-dark-subtle rounded-2xl shadow-card-dark p-0 mb-6 md:mb-8">
        <div className="grid grid-cols-[auto,1fr,auto] items-stretch gap-0">
          <div className="row-span-1 flex items-stretch justify-center pr-0">
            <Button
              type="button"
              content={<FontAwesomeIcon icon={faChevronLeft} />}
              callback={handleBackClick}
              className="h-full w-12 sm:w-12 md:w-14 rounded-l-2xl bg-dark-primary text-text-dark-secondary hover:bg-dark-primary/70 hover:text-accent-cyan border-r border-border-dark-subtle flex items-center justify-center"
              title="Volver"
            />
          </div>
          <div className="min-w-0 px-4 md:px-5 py-3 md:py-3 flex items-center gap-2">
            {icon && <FontAwesomeIcon icon={icon} className="text-2xl text-accent-cyan" />}
            <h1 className="truncate text-xl md:text-2xl font-display font-bold text-text-dark-primary">{title}</h1>
          </div>
          {!hideRight && (
            <div className="row-span-1 flex items-stretch justify-center pl-0">
              {rightContent ? (
                rightContent
              ) : (
                <Button
                  type="button"
                  content={saving ? (
                    <span className="inline-block h-5 w-5 rounded-full border-2 border-accent-cyan border-t-transparent animate-spin" />
                  ) : (
                    <FontAwesomeIcon icon={faFloppyDisk} />
                  )}
                  callback={handleSaveClick}
                  className="h-full w-12 sm:w-12 md:w-14 rounded-r-2xl bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover border-l border-border-dark-subtle flex items-center justify-center"
                  title="Guardar"
                />
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmationModal
        open={showBackConfirm}
        onClose={() => setShowBackConfirm(false)}
        callback={() => handleBack()}
        contentText={'¿Volver y descartar cambios?'}
        confirmationText={'Volver'}
        aditionalInfo={'Se descartarán los cambios no guardados.'}
        variant={'warning'}
        cancelText={"Seguir editando"}
      />

      <ConfirmationModal
        open={showSaveConfirm}
        onClose={() => setShowSaveConfirm(false)}
        callback={() => onSave?.()}
        contentText={'Confirmar actualización'}
        confirmationText={'Actualizar'}
        aditionalInfo={'¿Deseas actualizar este registro con los cambios realizados?'}
        variant={'default'}
      />
    </>
  );
};
