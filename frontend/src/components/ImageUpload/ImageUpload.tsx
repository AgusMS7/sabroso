import React, { useState, useRef, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUpload, faTrash, faImage } from '@fortawesome/free-solid-svg-icons';
import { notify } from '../Toast/ToastAlert'; // Asumiendo que tienes un sistema de notificaciones

interface ImageUploadProps {
  onImageSelected: (file: File | null) => void;
  onRemoveImage?: () => void; // Para lógica más compleja de eliminación si es necesario
  currentImageUrl?: string | null;
  idPrefix?: string; // Para asegurar IDs únicos si hay múltiples instancias
  label?: string;
  aspectRatio?: string; // e.g., "16/9", "1/1"
  maxFileSizeMB?: number;
}

const ImageUpload: React.FC<ImageUploadProps> = ({
  onImageSelected,
  onRemoveImage,
  currentImageUrl,
  idPrefix = 'img-upload',
  label = 'Imagen',
  aspectRatio = 'auto', // CSS aspect-ratio property. 'auto' or e.g. '1 / 1' for square, '16 / 9' for wide
  maxFileSizeMB = 5, // Max file size in MB
}) => {
  const [preview, setPreview] = useState<string | null>(currentImageUrl || null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Actualizar preview si currentImageUrl cambia externamente
    setPreview(currentImageUrl || null);
  }, [currentImageUrl]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > maxFileSizeMB * 1024 * 1024) {
        const errorMsg = `El archivo es demasiado grande. Máximo: ${maxFileSizeMB}MB.`;
        setError(errorMsg);
        notify(errorMsg, 'error');
        if (fileInputRef.current) fileInputRef.current.value = ''; // Resetear input
        onImageSelected(null); // Notificar que no hay imagen válida
        setPreview(currentImageUrl || null); // Revertir al preview anterior o ninguno
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      onImageSelected(file);
    } else {
      // Si no se selecciona archivo (ej. se cancela el diálogo), no cambiar el preview actual si ya existe
      if (!preview) {
         onImageSelected(null); // Solo si no había preview
      }
    }
  };

  const handleRemoveImage = () => {
    setError(null);
    setPreview(null);
    onImageSelected(null);
    if (onRemoveImage) {
      onRemoveImage();
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''; // Resetear el input de archivo
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full">
      {label && <label htmlFor={`${idPrefix}-input`} className="block text-sm font-medium text-text-dark-secondary mb-1">{label}</label>}
      <div 
        className={`relative group w-full border-2 border-dashed border-border-dark-subtle rounded-lg p-4 flex flex-col items-center justify-center text-center transition-colors hover:border-accent-cyan cursor-pointer`}
        style={{ aspectRatio: aspectRatio !== 'auto' ? aspectRatio.replace('/', ' / ') : 'auto' }} 
        onClick={preview ? undefined : triggerFileInput} // Permitir click para seleccionar solo si no hay preview
      >
        <input
          type="file"
          id={`${idPrefix}-input`}
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/png, image/jpeg, image/gif, image/webp"
          className="hidden"
        />
        {preview ? (
          <>
            <img 
              src={preview} 
              alt="Previsualización" 
              className="max-h-64 w-auto object-contain rounded-md shadow-sm group-hover:opacity-80 transition-opacity" 
              style={{ aspectRatio: aspectRatio !== 'auto' ? aspectRatio.replace('/', ' / ') : 'auto' }}
            />
            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex flex-col items-center justify-center transition-all duration-300 rounded-lg">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex gap-3">
                    <button
                        type="button"
                        onClick={triggerFileInput} // Botón para cambiar imagen
                        className="mt-2 px-3 py-1.5 bg-dark-primary/80 hover:bg-dark-hover text-text-dark-primary text-xs font-medium rounded-md shadow-lg backdrop-blur-sm flex items-center gap-1.5"
                        title="Cambiar imagen"
                        >
                        <FontAwesomeIcon icon={faUpload} /> Cambiar
                    </button>
                    <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="mt-2 px-3 py-1.5 bg-accent-red/80 hover:bg-accent-red text-white text-xs font-medium rounded-md shadow-lg backdrop-blur-sm flex items-center gap-1.5"
                        title="Eliminar imagen"
                        >
                        <FontAwesomeIcon icon={faTrash} /> Eliminar
                    </button>
                </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center pointer-events-none"> {/* pointer-events-none para que el click pase al div padre */}
            <FontAwesomeIcon icon={faImage} className="text-4xl text-text-dark-secondary/50 mb-2" />
            <p className="text-sm text-text-dark-secondary mb-1">
              Arrastra una imagen aquí o <span className="font-semibold text-accent-cyan">haz clic para seleccionar</span>
            </p>
            <p className="text-xs text-text-dark-secondary/70">PNG, JPG, GIF, WEBP (Máx. {maxFileSizeMB}MB)</p>
          </div>
        )}
      </div>
      {error && <p className="text-xs text-accent-red mt-1.5">{error}</p>}
    </div>
  );
};

export default ImageUpload; 