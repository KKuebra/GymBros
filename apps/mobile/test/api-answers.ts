// Answers for a mocked `apiRequest` in screen tests, keyed by "METHOD /path".
// An Error as answer rejects the request; a request without an answer rejects too.
// Usage: const mockApiRequest = jest.fn();
// jest.mock("@/shared/api", () => ({
//   ...jest.requireActual<object>("@/shared/api"),
//   apiRequest: (...args: unknown[]) => mockApiRequest(...args) as unknown }));
// mockApiRequest.mockImplementation(answerApi({ "GET /me/likes": { items: [] } }));
import type { RequestOptions } from "@/shared/api";

export type ApiAnswers = Readonly<Record<string, unknown>>;

export function answerApi(answers: ApiAnswers) {
  return (path: string, options: RequestOptions = {}): Promise<unknown> => {
    const key = `${options.method ?? "GET"} ${path}`;
    const answer =
      key in answers ? answers[key] : new Error(`No answer for ${key}.`);
    return answer instanceof Error
      ? Promise.reject(answer)
      : Promise.resolve(answer);
  };
}
