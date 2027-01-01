// Minimal views of the Express request/response objects that common code
// uses. `@types/express` is not an approved package, so only what we touch
// is declared here.

export interface HttpRequest {
  readonly path: string;
  readonly headers: Readonly<Record<string, string | string[] | undefined>>;
  header(name: string): string | undefined;
}

export interface HttpResponse {
  getHeader(name: string): unknown;
  setHeader(name: string, value: string): void;
  status(code: number): HttpResponse;
  type(contentType: string): HttpResponse;
  json(body: unknown): void;
}

export type NextHandler = () => void;
