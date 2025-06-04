import React from 'react';

interface EbButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  btnType?: 'primary' | 'secondary' | 'hero' | 'ghost';
  children: React.ReactNode;
}

const EbButton: React.FC<EbButtonProps> = ({ btnType = 'primary', children, className, ...props }) => {
  const baseClasses = "px-6 py-3 rounded-md font-sans font-semibold cursor-pointer transition-all duration-200 ease-in-out inline-flex items-center justify-center text-center active:translate-y-px focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:ring-opacity-75";

  let typeClasses = '';
  switch (btnType) {
    case 'primary':
      typeClasses = 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover shadow-md hover:shadow-lg transform hover:-translate-y-0.5';
      break;
    case 'secondary':
      typeClasses = 'bg-accent-magenta text-text-dark-primary hover:bg-accent-magenta-hover shadow-md hover:shadow-lg transform hover:-translate-y-0.5';
      break;
    case 'hero':
      typeClasses = 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover px-8 py-3.5 text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-1';
      break;
    case 'ghost':
      typeClasses = 'bg-transparent border-2 border-accent-cyan text-accent-cyan hover:bg-accent-cyan hover:text-dark-primary';
      break;
    default:
      typeClasses = 'bg-accent-cyan text-dark-primary hover:bg-accent-cyan-hover';
  }

  return (
    <button className={`${baseClasses} ${typeClasses} ${className || ''}`} {...props}>
      {children}
    </button>
  );
};

export default EbButton;
