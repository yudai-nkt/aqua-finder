"use client";

import { Component, type ReactNode } from "react";
import { ErrorBox } from "./ErrorBox.tsx";

/** Catches render errors of one page. Keyed by location by the caller, so navigating away clears it. */
export class PageErrorBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <ErrorBox title="Something went wrong on this page." detail={String(this.state.error)}>
          <a href="/">Back to search</a>
        </ErrorBox>
      );
    }
    return this.props.children;
  }
}
