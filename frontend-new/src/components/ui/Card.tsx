// src/components/ui/Card.tsx
"use client";

import { HTMLAttributes, forwardRef } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "elevated" | "outlined" | "glass";
  padding?: "none" | "sm" | "md" | "lg" | "xl";
  hover?: boolean;
}

const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className = "", variant = "default", padding = "md", hover = true, children, ...props }, ref) => {
    // Custom props are already destructured above, props only contains valid DOM props
    const domProps = props;
    const baseClasses = "card transition-all duration-200";
    
    const variants = {
      default: "bg-white border border-gray-200 shadow-sm",
      elevated: "bg-white border-0 shadow-lg",
      outlined: "bg-white border-2 border-gray-200 shadow-none",
      glass: "glass"
    };
    
    const paddings = {
      none: "",
      sm: "p-3",
      md: "p-4",
      lg: "p-6",
      xl: "p-8"
    };
    
    const hoverEffect = hover ? "hover:shadow-md hover:border-gray-300 hover:-translate-y-1" : "";
    
    const classes = `${baseClasses} ${variants[variant]} ${paddings[padding]} ${hoverEffect} rounded-xl ${className}`.trim();
    
    return (
      <div ref={ref} className={classes} {...domProps}>
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

// Card Header Component
interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
}

const CardHeader = forwardRef<HTMLDivElement, CardHeaderProps>(
  ({ className = "", title, subtitle, action, children, ...props }, ref) => {
    // Custom props are already destructured above, props only contains valid DOM props
    const domProps = props;
    return (
        <div ref={ref} className={`flex items-start justify-between mb-4 ${className}`} {...domProps}>
        <div className="flex-1">
          {title && (
            <h3 className="text-lg font-semibold text-gray-900 mb-1">{title}</h3>
          )}
          {subtitle && (
            <p className="text-sm text-gray-500">{subtitle}</p>
          )}
          {children}
        </div>
        {action && (
          <div className="ml-4 flex-shrink-0">{action}</div>
        )}
      </div>
    );
  }
);

CardHeader.displayName = "CardHeader";

// Card Content Component
interface CardContentProps extends HTMLAttributes<HTMLDivElement> {}

const CardContent = forwardRef<HTMLDivElement, CardContentProps>(
  ({ className = "", children, ...props }, ref) => {
    return (
      <div ref={ref} className={`text-gray-700 ${className}`} {...props}>
        {children}
      </div>
    );
  }
);

CardContent.displayName = "CardContent";

// Card Footer Component
interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {
  align?: "left" | "center" | "right" | "between";
}

const CardFooter = forwardRef<HTMLDivElement, CardFooterProps>(
  ({ className = "", align = "left", children, ...props }, ref) => {
    // Custom props are already destructured above, props only contains valid DOM props
    const domProps = props;
    const alignments = {
      left: "justify-start",
      center: "justify-center",
      right: "justify-end",
      between: "justify-between"
    };
    
    return (
      <div ref={ref} className={`flex items-center ${alignments[align]} mt-4 pt-4 border-t border-gray-100 ${className}`} {...domProps}>
        {children}
      </div>
    );
  }
);

CardFooter.displayName = "CardFooter";

// Card Title Component
interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {}

const CardTitle = forwardRef<HTMLHeadingElement, CardTitleProps>(
  ({ className = "", children, ...props }, ref) => {
    return (
      <h3 ref={ref} className={`text-lg font-semibold text-gray-900 ${className}`} {...props}>
        {children}
      </h3>
    );
  }
);

CardTitle.displayName = "CardTitle";

export { Card, CardHeader, CardContent, CardFooter, CardTitle };
export default Card;