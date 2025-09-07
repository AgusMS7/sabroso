import { useState, useEffect } from 'react';
import { notify } from '../Toast/ToastAlert';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes, faExclamationTriangle } from '@fortawesome/free-solid-svg-icons';
import { Button as EbButton } from '../Botones/Button';
import { createPortal } from 'react-dom';

interface ConfirmationModalProps {
  triggerButtonContent?: string | JSX.Element;
  triggerButtonClassName?: string;
  callback: () => void | Promise<void>;
  contentText: string;
  confirmationText: string;
  aditionalInfo?: string | JSX.Element;
  alertText?: string;
  confirmButtonClassName?: string;
  cancelButtonClassName?: string;
  cancelText?: string;
  hideCancel?: boolean;
  open?: boolean;
  onClose?: () => void;
  variant?: 'default' | 'warning' | 'danger';
}

export const ConfirmationModal = ({
  triggerButtonContent,
  triggerButtonClassName,
  callback,
  contentText,
  confirmationText,
  aditionalInfo,
  alertText,
  confirmButtonClassName,
  cancelButtonClassName,
  cancelText,
  hideCancel = false,
  open,
  onClose,
  variant = 'default',
}: ConfirmationModalProps) => {
  const [internalVisible, setInternalVisible] = useState<boolean>(false);
  const visible = typeof open === 'boolean' ? open : internalVisible;
  const close = () => {
    if (onClose) onClose();
    else setInternalVisible(false);
  };

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [visible]);

  return (
    <>
      {typeof open !== 'boolean' && triggerButtonContent && (
        <EbButton
          callback={() => setInternalVisible(true)}
          content={triggerButtonContent}
          type="button"
          className={triggerButtonClassName || 'bg-accent-magenta hover:bg-accent-magenta-hover text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out'}
        />
      )}
      {visible && createPortal(
        <div
          className="fixed inset-0 z-[9999] overflow-y-auto bg-dark-primary/70 backdrop-blur-md flex items-center justify-center transition-opacity p-4"
          aria-labelledby="modal-title"
          role="dialog"
          aria-modal={true}
          onClick={() => close()}
        >
          <div
            className={`relative w-full max-w-lg transform flex flex-col gap-6 overflow-hidden rounded-xl bg-dark-surface p-6 sm:p-8 text-left shadow-card-dark transition-all ${variant === 'warning' ? 'border-l-4 border-amber-400/50' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              {variant === 'warning' && (
                <div className="flex-shrink-0 mt-1">
                  <FontAwesomeIcon icon={faExclamationTriangle} className="text-amber-400 text-2xl" />
                </div>
              )}
              <h2 id="modal-title" className="flex-grow text-2xl font-display text-text-dark-primary">
                {contentText}
              </h2>
              <EbButton
                callback={() => close()}
                content={<FontAwesomeIcon icon={faTimes} />}
                type="button"
                className="text-text-dark-secondary hover:text-accent-cyan p-1 -m-1 rounded-md transition-colors"
                title="Cerrar"
              />
            </div>
            {aditionalInfo && <div className="text-text-dark-secondary text-sm">
              {typeof aditionalInfo === 'string' ? <p>{aditionalInfo}</p> : aditionalInfo}
            </div>}
            <div className="flex flex-col sm:flex-row gap-4 justify-end pt-4 border-t border-border-dark-subtle">
              {!hideCancel && (
                <EbButton
                  callback={() => close()}
                  content={cancelText || 'Cancelar'}
                  type="button"
                  className={cancelButtonClassName || 'bg-dark-primary hover:bg-dark-primary/70 text-text-dark-secondary font-medium py-2.5 px-5 rounded-lg transition-colors w-full sm:w-auto'}
                />
              )}
              <EbButton
                callback={() => {
                  callback();
                  close();
                  if (alertText) notify(alertText, 'info');
                }}
                content={confirmationText}
                type="button"
                className={confirmButtonClassName || (variant === 'warning' ? 'bg-amber-400 hover:bg-amber-500 text-dark-primary font-semibold py-2.5 px-5 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out w-full sm:w-auto' : 'bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2.5 px-5 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out w-full sm:w-auto')}
              />
            </div>
          </div>
        </div>, document.body)
      }
    </>
  );
};
