import { Base } from '../../API/BaseAPIInterface';
import { Button } from '../Botones/Button';
import { useState } from 'react';
import { notify } from '../Toast/ToastAlert';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes } from '@fortawesome/free-solid-svg-icons';

interface ConfirmationModalProps {
  triggerButtonContent: string | JSX.Element;
  triggerButtonClassName?: string;
  callback: () => void | Promise<void>;
  contentText: string;
  confirmationText: string;
  aditionalInfo?: string | JSX.Element;
  alertText?: string;
  confirmButtonClassName?: string;
  cancelButtonClassName?: string;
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
}: ConfirmationModalProps) => {
  const [visible, toggleVisible] = useState<boolean>(false);

  return (
    <>
      <Button
        callback={() => toggleVisible(true)}
        content={triggerButtonContent}
        type="button"
        className={triggerButtonClassName || 'bg-accent-magenta hover:bg-accent-magenta-hover text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out'}
      />
      {visible && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-dark-primary/80 backdrop-blur-md flex items-center justify-center transition-opacity p-4"
          aria-labelledby="modal-title"
          role="dialog"
          aria-modal={true}
          onClick={() => toggleVisible(false)} // Close on overlay click
        >
          <div
            className="relative w-full max-w-lg transform flex flex-col gap-6 overflow-hidden rounded-xl bg-dark-surface p-6 sm:p-8 text-left shadow-card-dark transition-all"
            onClick={(e) => e.stopPropagation()} // Prevent close on modal content click
          >
            <div className="flex justify-between items-start gap-4">
              <h2 id="modal-title" className="flex-grow text-2xl font-display text-text-dark-primary">
                {contentText}
              </h2>
              <Button
                callback={() => toggleVisible(false)}
                content={<FontAwesomeIcon icon={faTimes} />} // Usa el icono X
                type="button"
                className="text-text-dark-secondary hover:text-accent-cyan p-1 -m-1 rounded-md transition-colors"
                title="Cerrar"
              />
            </div>
            {aditionalInfo && <div className="text-text-dark-secondary text-sm">
              {typeof aditionalInfo === 'string' ? <p>{aditionalInfo}</p> : aditionalInfo}
            </div>}
            <div className="flex flex-col sm:flex-row gap-4 justify-end pt-4 border-t border-border-dark-subtle">
              <Button
                callback={() => toggleVisible(false)}
                content="Cancelar"
                type="button"
                className={cancelButtonClassName || 'bg-dark-primary hover:bg-dark-primary/70 text-text-dark-secondary font-medium py-2.5 px-5 rounded-lg transition-colors w-full sm:w-auto'}
              />
              <Button
                callback={() => {
                  callback();
                  toggleVisible(false);
                  if (alertText) notify(alertText, 'info');
                }}
                content={confirmationText}
                type="button"
                className={confirmButtonClassName || 'bg-accent-cyan hover:bg-accent-cyan-hover text-dark-primary font-semibold py-2.5 px-5 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 ease-in-out w-full sm:w-auto'}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
