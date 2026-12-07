import React from "react";
import { Button } from "./Button";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Something went wrong.",
    };
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: "" });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div
          role="alert"
          className="mx-auto my-12 max-w-md rounded-md border border-l-4 border-border border-l-red-500 bg-surface-elevated p-6 text-left shadow-md"
        >
          <p className="label-mono text-red-600 dark:text-red-400">
            System Fault
          </p>
          <h2 className="mt-1 text-lg font-bold text-content">
            Unexpected error
          </h2>
          <p className="mt-2 text-sm text-content-muted">
            {this.state.message}
          </p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-5"
            onClick={this.handleReset}
          >
            Try again
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
