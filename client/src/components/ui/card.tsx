import React from 'react';
import { cn } from "@/lib/utils"

type GradientType = 'primary' | 'secondary' | 'success';

interface BaseCardProps {
  gradient?: GradientType;
  hover?: boolean;
  className?: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

type CardProps = BaseCardProps & React.HTMLAttributes<HTMLDivElement>;

const gradients: Record<GradientType, string> = {
  primary: 'bg-gradient-to-br from-blue-500 to-purple-600',
  secondary: 'bg-gradient-to-br from-pink-500 to-orange-600',
  success: 'bg-gradient-to-br from-green-500 to-emerald-600',
};

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ gradient, hover = false, className = '', children, style, ...props }, ref) => {
    const gradientClass = gradient ? gradients[gradient] : '';

    const cardStyle: React.CSSProperties = {
      ...style,
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
    };

    return (
      <div
        ref={ref}
        className={cn("rounded-lg p-4", hover && "transition-transform duration-200 hover:-translate-y-1", gradientClass, className)}
        style={cardStyle}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

const CardHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col space-y-1.5 p-6", className)} {...props} />
);
CardHeader.displayName = 'CardHeader';

const CardTitle = ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h3 className={cn("text-2xl font-semibold leading-none tracking-tight", className)} {...props} />
);
CardTitle.displayName = 'CardTitle';

const CardDescription = ({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn("text-sm text-muted-foreground", className)} {...props} />
);
CardDescription.displayName = 'CardDescription';

const CardContent = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("p-6 pt-0", className)} {...props} />
);
CardContent.displayName = 'CardContent';

const CardFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex items-center p-6 pt-0", className)} {...props} />
);
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
