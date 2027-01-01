import { Logger } from "@nestjs/common";
import { extractOsmGyms } from "../osm/extract-osm-gyms";

// Invented elements; the tests never call the network.
const GERMAN_ANSWER = {
  elements: [
    {
      type: "node",
      id: 1,
      lat: 48.1,
      lon: 11.5,
      tags: { name: "Fitness First Test", "addr:city": "München" },
    },
  ],
};
const THAI_ANSWER = {
  elements: [{ type: "way", id: 2, tags: { name: "ค่ายมวยไทย" } }],
};

describe("osm:extract", () => {
  const originalEnvironment = process.env.NODE_ENV;
  const fetchAnswer = jest.fn<Promise<Response>, [string, RequestInit]>();
  const write = jest.fn<void, [string]>();
  let log: jest.SpyInstance;

  beforeEach(() => {
    fetchAnswer.mockReset();
    write.mockReset();
    log = jest.spyOn(Logger.prototype, "log").mockImplementation(() => {});
    jest.spyOn(Logger.prototype, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    process.env.NODE_ENV = originalEnvironment;
    jest.restoreAllMocks();
  });

  function sentQuery(call: number): string {
    const body = fetchAnswer.mock.calls[call]?.[1].body as URLSearchParams;
    return body.get("data") ?? "";
  }

  it("exits with 1 in production without any request (AC-6)", async () => {
    process.env.NODE_ENV = "production";

    const exitCode = await extractOsmGyms({ fetch: fetchAnswer, write });

    expect(exitCode).toBe(1);
    expect(fetchAnswer).toHaveBeenCalledTimes(0);
    expect(write).not.toHaveBeenCalled();
  });

  it("sends one request per country and writes the file once", async () => {
    fetchAnswer
      .mockResolvedValueOnce(Response.json(GERMAN_ANSWER))
      .mockResolvedValueOnce(Response.json(THAI_ANSWER));

    const exitCode = await extractOsmGyms({ fetch: fetchAnswer, write });

    expect(exitCode).toBe(0);
    expect(fetchAnswer).toHaveBeenCalledTimes(2);
    expect(sentQuery(0)).toContain('"ISO3166-1"="DE"');
    expect(sentQuery(1)).toContain('"ISO3166-1"="TH"');
    expect(write).toHaveBeenCalledTimes(1);
    expect(JSON.parse(write.mock.calls[0]?.[0] ?? "")).toMatchObject({
      rows: [
        ["node", 1, "Fitness First Test", "München", "DE"],
        ["way", 2, "ค่ายมวยไทย", null, "TH"],
      ],
    });
  });

  it("prints Fitness First elements in München for the manual match", async () => {
    fetchAnswer
      .mockResolvedValueOnce(Response.json(GERMAN_ANSWER))
      .mockResolvedValueOnce(Response.json(THAI_ANSWER));

    await extractOsmGyms({ fetch: fetchAnswer, write });

    expect(log).toHaveBeenCalledWith(
      `Curated candidate: ${JSON.stringify(GERMAN_ANSWER.elements[0])}`,
    );
  });

  it.each([
    ["a remark", () => Response.json({ ...THAI_ANSWER, remark: "timed out" })],
    ["status 429", () => new Response("busy", { status: 429 })],
    ["an empty result", () => Response.json({ elements: [] })],
    ["an unexpected answer", () => Response.json({ items: [] })],
    ["an invalid element", () => Response.json({ elements: [{ id: "x" }] })],
  ])("writes nothing when Overpass answers with %s", async (_, answer) => {
    fetchAnswer
      .mockResolvedValueOnce(Response.json(GERMAN_ANSWER))
      .mockResolvedValueOnce(answer());

    const exitCode = await extractOsmGyms({ fetch: fetchAnswer, write });

    expect(exitCode).toBe(1);
    expect(write).not.toHaveBeenCalled();
  });
});
