import type { NextFunction, Request, Response } from "express";
import type {
  ApiErrorResponse,
  ContactChannelResult,
  SubmissionLifecycleStatus,
} from "@portfolio/shared-types";

export class HttpError extends Error {
  public readonly statusCode: number;
  public readonly fieldErrors?: Record<string, string>;
  public readonly id?: string;
  public readonly persisted?: "supabase" | "memory-dev";
  public readonly submissionStatus?: SubmissionLifecycleStatus;
  public readonly emailDelivery?: ContactChannelResult;

  constructor(
    statusCode: number,
    message: string,
    fieldErrors?: Record<string, string>,
    extra?: {
      id?: string;
      persisted?: "supabase" | "memory-dev";
      submissionStatus?: SubmissionLifecycleStatus;
      emailDelivery?: ContactChannelResult;
    },
  ) {
    super(message);
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
    this.id = extra?.id;
    this.persisted = extra?.persisted;
    this.submissionStatus = extra?.submissionStatus;
    this.emailDelivery = extra?.emailDelivery;
  }
}

export function notFoundHandler(_req: Request, res: Response<ApiErrorResponse>): void {
  res.status(404).json({
    ok: false,
    error: "Requested API endpoint does not exist.",
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response<ApiErrorResponse>,
  _next: NextFunction,
): void {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({
      ok: false,
      error: err.message,
      ...(err.id ? { id: err.id } : {}),
      ...(err.persisted ? { persisted: err.persisted } : {}),
      ...(err.submissionStatus ? { submissionStatus: err.submissionStatus } : {}),
      ...(err.emailDelivery ? { emailDelivery: err.emailDelivery } : {}),
      ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
    });
    return;
  }

  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({
      ok: false,
      error: "Malformed JSON request payload.",
    });
    return;
  }

  const message =
    process.env.NODE_ENV === "production"
      ? "An unexpected internal error occurred."
      : err instanceof Error
        ? err.message
        : "Unexpected server error.";

  res.status(500).json({
    ok: false,
    error: message,
  });
}
