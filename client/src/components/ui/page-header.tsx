import React from 'react';
import { motion } from 'framer-motion';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  gradient?: 'primary' | 'secondary' | 'success';
}

const gradients = {
  primary: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
  secondary: 'linear-gradient(135deg, var(--secondary) 0%, var(--accent) 100%)',
  success: 'linear-gradient(135deg, var(--success) 0%, var(--primary) 100%)',
};

export function PageHeader({ title, subtitle, actions, gradient = 'primary' }: PageHeaderProps) {
  return (
    <header 
      className="page-header"
      style={{ background: gradients[gradient] }}
    >
      <div className="container">
        <div className="flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="page-title">{title}</h1>
            {subtitle && (
              <motion.p 
                className="text-white/80 text-lg"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.5 }}
              >
                {subtitle}
              </motion.p>
            )}
          </motion.div>
          {actions && (
            <motion.div 
              className="flex items-center gap-4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
            >
              {actions}
            </motion.div>
          )}
        </div>
      </div>
      <div className="shape-circle shape-top-right" />
      <div className="shape-circle shape-bottom-left" />
    </header>
  );
} 