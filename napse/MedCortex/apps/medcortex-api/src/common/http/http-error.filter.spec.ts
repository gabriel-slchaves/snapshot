import { HttpException } from "@nestjs/common";
import type { ArgumentsHost } from "@nestjs/common";
import type { Request, Response } from "express";
import type pino from "pino";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HttpError } from "../../errors.js";
import { HttpErrorFilter } from "./http-error.filter.js";

vi.mock("./request-id.middleware.js", () => ({
  getRequestId: () => "test-request-id",
}));

const SECRET_HEADER = "Bearer super-secret-token";
const SECRET_BODY = "super-secret-body-value";
const SECRET_QUERY = "super-secret-query-value";
const SECRET_DIAGNOSTIC = "internal-stack-trace-detail";
const SECRET_RAW_MESSAGE = "raw-internal-error-message";

function buildRequest(
  overrides: Partial<{
    path: string;
    url: string;
    originalUrl: string;
    method: string;
  }> = {},
): Request {
  return {
    path: "/patients",
    url: `/patients?secret=${SECRET_QUERY}`,
    originalUrl: `/patients?secret=${SECRET_QUERY}`,
    method: "GET",
    headers: { authorization: SECRET_HEADER },
    body: { sensitiveField: SECRET_BODY },
    query: { secret: SECRET_QUERY },
    ...overrides,
  } as unknown as Request;
}

function buildResponse(): {
  status: ReturnType<typeof vi.fn>;
  json: ReturnType<typeof vi.fn>;
  response: Response;
} {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  return {
    status,
    json,
    response: { status, json } as unknown as Response,
  };
}

function buildHost(request: Request, response: Response): ArgumentsHost {
  return {
    switchToHttp: () => ({
      getRequest: <T>() => request as unknown as T,
      getResponse: <T>() => response as unknown as T,
    }),
  } as unknown as ArgumentsHost;
}

function buildLogger(): pino.Logger {
  return { error: vi.fn() } as unknown as pino.Logger;
}

function getLogRecord(logger: pino.Logger): Record<string, unknown> {
  return (logger.error as ReturnType<typeof vi.fn>).mock.calls[0][0] as Record<
    string,
    unknown
  >;
}

describe("HttpErrorFilter", () => {
  let logger: pino.Logger;

  beforeEach(() => {
    logger = buildLogger();
  });

  it("logs only safe structural fields for an HttpError", () => {
    const error = new HttpError(422, SECRET_RAW_MESSAGE, {
      publicMessage: "Validation failed",
      errorCode: "validation_error",
      category: "validation",
      diagnostic: SECRET_DIAGNOSTIC,
    });
    const { response } = buildResponse();

    new HttpErrorFilter(logger).catch(
      error,
      buildHost(buildRequest(), response),
    );

    const record = getLogRecord(logger);
    expect(record).toEqual({
      requestId: "test-request-id",
      statusCode: 422,
      path: "/patients",
      method: "GET",
      errorCode: "validation_error",
      category: "validation",
      errorType: "HttpError",
    });
    const serialized = JSON.stringify(record);
    for (const secret of [
      SECRET_RAW_MESSAGE,
      SECRET_DIAGNOSTIC,
      SECRET_HEADER,
      SECRET_BODY,
      SECRET_QUERY,
    ]) {
      expect(serialized).not.toContain(secret);
    }
  });

  it("preserves public error fields but omits diagnostics", () => {
    const issues = [{ field: "email", message: "invalid" }];
    const error = new HttpError(400, SECRET_RAW_MESSAGE, {
      publicMessage: "Bad input provided",
      errorCode: "bad_input",
      category: "validation",
      issues,
      diagnostic: SECRET_DIAGNOSTIC,
    });
    const { status, json, response } = buildResponse();

    new HttpErrorFilter(logger).catch(
      error,
      buildHost(buildRequest(), response),
    );

    expect(status).toHaveBeenCalledWith(400);
    const payload = json.mock.calls[0][0] as Record<string, unknown>;
    const errorBody = payload["error"] as Record<string, unknown>;
    const details = errorBody["details"] as Record<string, unknown>;
    expect(errorBody).toMatchObject({
      code: "bad_input",
      message: "Bad input provided",
      requestId: "test-request-id",
    });
    expect(details).toMatchObject({
      publicMessage: "Bad input provided",
      errorCode: "bad_input",
      category: "validation",
      issues,
    });
    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain(SECRET_RAW_MESSAGE);
    expect(serialized).not.toContain(SECRET_DIAGNOSTIC);
    expect(serialized).not.toContain("diagnostic");
  });

  it("hides the raw message from a generic HttpException", () => {
    const error = new HttpException(SECRET_RAW_MESSAGE, 403);
    const { status, json, response } = buildResponse();

    new HttpErrorFilter(logger).catch(
      error,
      buildHost(buildRequest(), response),
    );

    expect(status).toHaveBeenCalledWith(403);
    const payload = json.mock.calls[0][0] as Record<string, unknown>;
    expect(JSON.stringify(payload)).not.toContain(SECRET_RAW_MESSAGE);
    expect(getLogRecord(logger)["errorType"]).toBe("HttpException");
  });

  it("returns a generic 500 response for an unknown Error", () => {
    const { status, json, response } = buildResponse();

    new HttpErrorFilter(logger).catch(
      new Error(SECRET_RAW_MESSAGE),
      buildHost(buildRequest(), response),
    );

    expect(status).toHaveBeenCalledWith(500);
    expect(JSON.stringify(json.mock.calls[0][0])).not.toContain(
      SECRET_RAW_MESSAGE,
    );
    expect(getLogRecord(logger)["errorType"]).toBe("Error");
  });

  it("strips query data from the logged path", () => {
    const request = buildRequest({
      path: "",
      url: `/patients?secret=${SECRET_QUERY}&token=${SECRET_HEADER}`,
    });
    const { response } = buildResponse();

    new HttpErrorFilter(logger).catch(
      new HttpError(404, "not found"),
      buildHost(request, response),
    );

    const record = getLogRecord(logger);
    expect(record["path"]).toBe("/patients");
    const serialized = JSON.stringify(record);
    expect(serialized).not.toContain(SECRET_QUERY);
    expect(serialized).not.toContain(SECRET_HEADER);
    expect(serialized).not.toContain(SECRET_BODY);
  });
});
