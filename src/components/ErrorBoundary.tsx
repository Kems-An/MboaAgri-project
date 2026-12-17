import React from "react";
import * as Sentry from "@sentry/react";

interface State { hasError: boolean }

/** Last-resort crash screen. Text is bilingual because i18n context may itself have failed. */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };
  static getDerivedStateFromError(): State { return { hasError: true }; }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Unhandled UI error", error, info);
    try { Sentry.captureException(error); } catch { /* sentry not configured */ }
  }
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-earth-50">
        <div className="max-w-md text-center bg-white border border-surface-200 rounded-3xl p-8 shadow-sm">
          <h1 className="font-display text-xl font-extrabold text-ink-950">Something went wrong · Une erreur est survenue</h1>
          <p className="text-sm text-ink-700 mt-2">Please reload the page. · Veuillez recharger la page.</p>
          <button onClick={() => window.location.assign("/")} className="mt-5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold px-5 py-2.5 cursor-pointer">
            Reload · Recharger
          </button>
        </div>
      </div>
    );
  }
}
