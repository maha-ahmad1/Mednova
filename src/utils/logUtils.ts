import axios from "axios";

export interface DescribedError {
  status?: number;
  path?: string;
  message: string;
}

const toPath = (url: string | undefined): string | undefined => {
  if (!url) return undefined;
  try {
    // Drops the host and the query string; keeps only the pathname.
    return new URL(url, "http://localhost").pathname;
  } catch {
    return url.split("?")[0];
  }
};

/**
 * Reduces an error to non-personal fields that are safe to log:
 * HTTP status, endpoint path (no query string) and the error message.
 * Never includes response bodies, request payloads or headers.
 */
export const describeError = (error: unknown): DescribedError => {
  if (axios.isAxiosError(error)) {
    return {
      status: error.response?.status,
      path: toPath(error.config?.url),
      message: error.message,
    };
  }
  if (error instanceof Error) {
    return { message: error.message };
  }
  return { message: "Unknown error" };
};
