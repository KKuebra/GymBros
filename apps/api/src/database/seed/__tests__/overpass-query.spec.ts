import { buildOverpassQuery } from "../osm/overpass-query";

describe("buildOverpassQuery (AC-4)", () => {
  it.each(["DE", "TH"] as const)(
    "asks for the three gym selectors in %s",
    (country) => {
      const query = buildOverpassQuery(country);

      expect(query).toContain(
        `area["ISO3166-1"="${country}"]["admin_level"="2"]->.country;`,
      );
      expect(query).toContain('nwr["leisure"="fitness_centre"](area.country);');
      expect(query).toContain(
        'nwr["leisure"="sports_centre"]["sport"~"fitness|boxing|kickboxing|muay_thai|muaythai|martial_arts|mma"](area.country);',
      );
      expect(query).toContain('nwr["amenity"="dojo"](area.country);');
      expect(query).toContain("out center tags;");
    },
  );

  it("asks for the administrative areas of gyms without an address city", () => {
    const query = buildOverpassQuery("DE");

    expect(query).toContain(
      'nwr.gyms[!"addr:city"][!"addr:town"][!"addr:village"]->.missing;',
    );
    expect(query).toContain(
      'area.areas["boundary"="administrative"]["admin_level"~"^(4|6|8)$"];',
    );
  });
});
