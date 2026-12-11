import React from 'react';

export const Toaster: React.FC = () => {
  return (
    <div aria-live="assertive" className="fixed inset-0 flex items-end px-4 py-6 pointer-events-none sm:p-6 sm:items-start">
      {/* Toast notifications will appear here */}
      <div className="w-full flex flex-col items-center space-y-4 sm:items-end">
        {/* Placeholder for toast messages */}
      </div>
    </div>
  );
};
